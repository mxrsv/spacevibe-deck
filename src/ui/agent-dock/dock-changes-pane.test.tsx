// @vitest-environment jsdom
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The section's import graph reaches the host (repository scans, settings): stub it as the dock's
// own tests do, and never let a test start a real scan.
vi.mock("../../host/store-host", () => ({
  Store: {
    load: vi.fn(async () => ({
      get: vi.fn(async () => undefined),
      set: vi.fn(async () => {}),
      save: vi.fn(async () => {}),
    })),
  },
}));
vi.mock("../../host/dialog-host", () => ({ open: vi.fn(async () => null) }));
vi.mock("../../host/bridge", () => ({ invoke: vi.fn(async () => null) }));
// The file menu copies a path and hands one to an installed app: both are observed, not run.
vi.mock("../../host/shell-host", async () => {
  const actual =
    await vi.importActual<typeof import("../../host/shell-host")>("../../host/shell-host");
  return { ...actual, writeText: vi.fn(async () => {}) };
});
vi.mock("../../host/external-apps-host", async () => {
  const actual = await vi.importActual<typeof import("../../host/external-apps-host")>(
    "../../host/external-apps-host",
  );
  return { ...actual, available: true, openInApp: vi.fn(async () => {}) };
});
vi.mock("../../repositories/repositories-store", async () => {
  const actual = await vi.importActual<typeof import("../../repositories/repositories-store")>(
    "../../repositories/repositories-store",
  );
  return { ...actual, ensureRepositoriesScanned: vi.fn() };
});

import { diffFocusRequested } from "../../files/changes/diff-column-focus";
import { repositoryScans } from "../../repositories/repositories-store";
import { resetFileSurfaces } from "../../files/file-surface-store";
import { click, mount, press, waitUntil } from "../controls/preset-test-kit";
import { dockChangesList, resetAgentDockState } from "./agent-dock-state";
import { dockChangesMode } from "./dock-changes-mode";
import {
  ENTRIES,
  fakeChanges,
  files,
  flashed,
  foldButton,
  resizeTo,
  ROOT,
  row,
  rowKeys,
  section,
  snapshot,
  squash,
  text,
} from "./dock-changes-test-kit";

beforeEach(() => {
  resizeTo(1440);
  resetAgentDockState();
  dockChangesMode.value = "tree";
  // The list pane is on by default (P14); this file looks at the list.
  dockChangesList.value = true;
  repositoryScans.value = new Map();
  diffFocusRequested.value = false;
});

afterEach(() => {
  resizeTo(1024);
  vi.unstubAllGlobals();
  repositoryScans.value = new Map();
  resetAgentDockState();
  resetFileSurfaces();
});

describe("the list pane", () => {
  /** The body's ResizeObserver; `widen` reports a new width, as a dock resize does. */
  let widen: (width: number) => Promise<void> = async () => {};
  function observeWidth(width: number): void {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private readonly callback: (entries: unknown[]) => void) {
          widen = async (next) => {
            await act(async () => this.callback([{ contentRect: { width: next, height: 400 } }]));
          };
        }
        observe(): void {
          this.callback([{ contentRect: { width, height: 400 } }]);
        }
        disconnect(): void {}
      },
    );
  }
  const toggle = (): HTMLElement | null =>
    document.body.querySelector<HTMLElement>('[aria-label$="file navigation"]');

  it("can be switched off: the stack fills the body and no list shows until it is switched on", async () => {
    dockChangesList.value = false;
    const { controller, diff } = fakeChanges();
    const view = await mount(section(controller, diff));
    expect(rowKeys()).toEqual([]);
    expect(document.body.querySelectorAll("[data-card-path]")).toHaveLength(ENTRIES.length);
    expect(toggle()?.getAttribute("aria-label")).toBe("Show file navigation");
    await click(toggle() as HTMLElement);
    expect(rowKeys()).toContain("file:src/ui/a.ts");
    expect(toggle()?.getAttribute("aria-label")).toBe("Hide file navigation");
    await view.unmount();
  });

  it("has no toggle and no list in a body narrower than the widened dock's (559), and the choice returns when the dock widens", async () => {
    observeWidth(558);
    const { controller, diff } = fakeChanges();
    const view = await mount(section(controller, diff));
    expect(toggle()).toBeNull();
    expect(rowKeys()).toEqual([]);
    expect(document.body.querySelectorAll("[data-card-path]")).toHaveLength(ENTRIES.length);
    expect(dockChangesList.value).toBe(true);

    await widen(559);
    expect(toggle()?.getAttribute("aria-label")).toBe("Hide file navigation");
    expect(rowKeys()).toContain("file:src/ui/a.ts");
    await view.unmount();
  });

  it("unfolds, scrolls to and flashes a pressed file's card, then leaves no mark and opens nothing", async () => {
    const scrolled: (string | undefined)[] = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push((this as HTMLElement).dataset.cardPath);
    };
    const openFile = vi.spyOn(files, "openFile");
    const { controller, diff } = fakeChanges();
    const view = await mount(section(controller, diff));
    await click(foldButton("src/lib/c.ts"));
    expect(foldButton("src/lib/c.ts").getAttribute("aria-expanded")).toBe("false");
    const before = [...document.body.querySelectorAll("[data-card-path]")];

    await click(row("file:src/lib/c.ts"));
    expect(foldButton("src/lib/c.ts").getAttribute("aria-expanded")).toBe("true");
    expect(scrolled).toEqual(["src/lib/c.ts"]);
    expect(flashed()).toEqual(["src/lib/c.ts"]);
    // The press re-mounts no card: the stack keeps its nodes, and with them its scroll.
    const after = [...document.body.querySelectorAll("[data-card-path]")];
    expect(after.every((card, index) => card === before[index])).toBe(true);
    expect(row("file:src/lib/c.ts").hasAttribute("aria-current")).toBe(false);
    expect(openFile).not.toHaveBeenCalled();
    expect(diff.selection.value).toBeNull();
    expect(diffFocusRequested.value).toBe(false);

    await waitUntil(() => flashed().length === 0, 2500);
    Element.prototype.scrollIntoView = original;
    openFile.mockRestore();
    await view.unmount();
  });

  it("moves the flash to the newest press", async () => {
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = vi.fn();
    const { controller, diff } = fakeChanges();
    const view = await mount(section(controller, diff));
    await click(row("file:src/lib/c.ts"));
    await click(row("file:old.txt"));
    expect(flashed()).toEqual(["old.txt"]);
    Element.prototype.scrollIntoView = original;
    await view.unmount();
  });

  it("forgets a fold when a refresh drops the file, so the file comes back unfolded", async () => {
    const { controller, state, diff } = fakeChanges();
    const view = await mount(section(controller, diff));
    await click(foldButton("src/lib/c.ts"));
    await click(foldButton("src/ui/a.ts"));
    const without = ENTRIES.filter((item) => item.path !== "src/lib/c.ts");
    await act(async () => {
      state.value = { ...state.value, snapshot: snapshot(without) };
    });
    await act(async () => {
      state.value = { ...state.value, snapshot: snapshot(ENTRIES) };
    });
    expect(foldButton("src/lib/c.ts").getAttribute("aria-expanded")).toBe("true");
    // A file every read kept keeps its fold.
    expect(foldButton("src/ui/a.ts").getAttribute("aria-expanded")).toBe("false");
    await view.unmount();
  });
});

describe("the panel footer and the list mode", () => {
  const footer = (): HTMLElement | null =>
    document.body.querySelector<HTMLElement>('[role="group"][aria-label="Totals"]');
  const modeButton = (label: string): HTMLElement | null =>
    document.body.querySelector<HTMLElement>(`button[aria-label="${label}"]`);

  it("totals the changes in a strip at the foot, with the list/tree toggle", async () => {
    const { controller, diff } = fakeChanges();
    const view = await mount(section(controller, diff));
    expect(squash(footer()?.textContent)).toBe("6 files +25 −12");
    expect(modeButton("Show as a tree")?.getAttribute("aria-pressed")).toBe("true");
    expect(modeButton("Show as a list")?.getAttribute("aria-pressed")).toBe("false");
    // The totals are the band's too; the footer is last in the view.
    expect(footer()?.parentElement?.lastElementChild).toBe(footer());
    await view.unmount();
  });

  it("keeps the toggle with the pane off, applies its mode when the pane shows, and shows no footer without changes", async () => {
    dockChangesList.value = false;
    const { controller, state, diff } = fakeChanges();
    const view = await mount(section(controller, diff));
    expect(squash(footer()?.textContent)).toBe("6 files +25 −12");
    expect(rowKeys()).toEqual([]);
    // The mode is picked with no pane on screen, and the pane opens in it.
    await click(modeButton("Show as a list") as HTMLElement);
    expect(dockChangesMode.value).toBe("list");
    expect(modeButton("Show as a list")?.getAttribute("aria-pressed")).toBe("true");
    await click(document.body.querySelector('[aria-label="Show file navigation"]') as HTMLElement);
    expect(rowKeys().some((key) => key?.startsWith("folder:"))).toBe(false);
    expect(rowKeys()).toContain("file:src/ui/deep/b.ts");

    await act(async () => {
      state.value = { ...state.value, snapshot: snapshot([]) };
    });
    expect(footer()).toBeNull();
    await view.unmount();
  });

  it("lists the paths flat in list mode, each ending in its mark, and returns to folders in tree mode", async () => {
    const { controller, diff } = fakeChanges();
    const view = await mount(section(controller, diff));
    expect(rowKeys().some((key) => key?.startsWith("folder:"))).toBe(true);

    await click(modeButton("Show as a list") as HTMLElement);
    expect(dockChangesMode.value).toBe("list");
    expect(rowKeys().some((key) => key?.startsWith("folder:"))).toBe(false);
    expect(rowKeys()).toEqual([
      "file:img.png",
      "file:old.txt",
      "file:scratch.txt",
      "file:src/lib/c.ts",
      "file:src/ui/a.ts",
      "file:src/ui/deep/b.ts",
    ]);
    expect(squash(row("file:src/ui/deep/b.ts").textContent)).toBe("src/ui/deep/b.ts");
    expect(row("file:src/ui/deep/b.ts").querySelector('[role="img"]')).not.toBeNull();

    await click(modeButton("Show as a tree") as HTMLElement);
    expect(rowKeys()).toContain("folder:src/ui");
    await view.unmount();
  });

  it("walks the flat list with the arrow keys as it walks the tree", async () => {
    dockChangesMode.value = "list";
    const { controller, diff } = fakeChanges();
    const view = await mount(section(controller, diff));
    row("file:img.png").focus();
    await press(row("file:img.png"), { key: "ArrowDown" });
    expect(document.activeElement).toBe(row("file:old.txt"));
    await view.unmount();
  });
});

describe("the view's band", () => {
  it("heads the view in every state, the empty and the not-a-repository ones included", async () => {
    const { controller, state, diff } = fakeChanges({ snapshot: snapshot([]) });
    const view = await mount(section(controller, diff));
    expect(text()).toContain("Uncommitted");
    expect(text()).toContain("No changes against HEAD.");
    expect(document.body.querySelector('[role="status"] svg')).not.toBeNull();
    expect(document.body.querySelector('button[aria-label="Refresh changes"]')).not.toBeNull();

    await act(async () => {
      state.value = { ...state.value, snapshot: null, reading: true };
    });
    expect(text()).toContain("Uncommitted");
    expect(document.body.querySelector('[aria-busy="true"]')).not.toBeNull();
    await view.unmount();

    repositoryScans.value = new Map([[ROOT, { kind: "plain", reason: "not a git repository" }]]);
    const plain = await mount(section(controller, diff));
    expect(text()).toContain("Uncommitted");
    expect(text()).toContain("Not a git repository.");
    expect(document.body.querySelector('[role="status"] svg')).not.toBeNull();
    await plain.unmount();

    const none = await mount(section(controller, diff, null));
    expect(text()).toContain("Uncommitted");
    expect(text()).toContain("This tab has no workspace to show.");
    await none.unmount();
  });
});
