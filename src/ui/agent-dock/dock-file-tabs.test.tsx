// @vitest-environment jsdom
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
// `listen` too: the tree pane reads the shared Changes controller, which subscribes on creation.
vi.mock("../../host/bridge", () => ({
  invoke: vi.fn(async () => null),
  listen: vi.fn(async () => () => {}),
}));
vi.mock("../../host/shell-host", () => ({ writeText: vi.fn(async () => {}) }));

import type { DirEntry } from "../../files/file-tree";
import type { FileClient } from "../../files/file-client";
import {
  activeWorkspace,
  documentFor,
  pendingTreeFocus,
  resetFileSurfaces,
  surfaceFor,
  updateDocument,
} from "../../files/file-surface-store";
import { initializeDesktopEnvironment, resetDesktopEnvironmentForTests } from "../../lib/platform";
import { DEFAULT_SETTINGS } from "../../settings/settings-schema";
import { settings } from "../../settings/settings-store";
import { repositoryScans } from "../../repositories/repositories-store";
import { activeTabIndex, statusInfo, tabViews } from "../../terminal/tabs-store";
import { byRole, click, mount, settle, waitUntil } from "../controls/preset-test-kit";
import { AgentDock } from "./agent-dock";
import { dockSurface, resetAgentDockState, setDockView } from "./agent-dock-state";
import { editorWordWrap } from "../../files/editor-word-wrap";
import { DockFileBody } from "./dock-file-body";
import { DockFileTree } from "./dock-file-tree";
import { fakeFileClient, testFileBodies } from "./dock-files-test-kit";
import { resetRevealDockTabForTests } from "./use-reveal-dock-tab";

const ROOT = "/r/main";
const A = `${ROOT}/src/ui/a.ts`;
const B = `${ROOT}/src/b.ts`;
const C = `${ROOT}/c.md`;

function entry(name: string, directory = false): DirEntry {
  return { name, path: `${ROOT}/${name}`, directory, outOfRoot: false };
}

const treeClient: FileClient = {
  ...fakeFileClient,
  listDir: async (_root, directory) => (directory === ROOT ? [entry("tree-file.ts")] : []),
};

function dock(files = testFileBodies()) {
  return (
    <AgentDock
      entered
      onClose={() => {}}
      bodies={{
        changes: null,
        files,
        usage: () => <p>usage body</p>,
        history: null,
      }}
      selection={{ onFocusPane: () => {}, onSelectTab: () => {} }}
    />
  );
}

const strip = (): HTMLElement =>
  document.body.querySelector<HTMLElement>('[aria-label="Dock views"]') as HTMLElement;
const tabs = (): HTMLElement[] => [
  ...strip().querySelectorAll<HTMLElement>('[role="tablist"] [role="tab"]'),
];
const tabNames = (): string[] => tabs().map((tab) => tab.textContent ?? "");
const selected = (): string[] =>
  tabs()
    .filter((tab) => tab.getAttribute("aria-selected") === "true")
    .map((tab) => tab.textContent ?? "");
const button = (label: string): HTMLElement =>
  document.body.querySelector<HTMLElement>(`[aria-label="${label}"]`) as HTMLElement;
const bodyText = (): string => document.body.textContent ?? "";

async function rightClick(target: HTMLElement): Promise<void> {
  await act(async () => {
    target.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
  });
  await waitUntil(() => byRole("menu") !== null);
}

async function pick(label: string): Promise<void> {
  const item = [...document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (entryNode) => entryNode.textContent === label,
  );
  await click(item as HTMLElement);
}

beforeEach(() => {
  vi.stubGlobal("__deckHost", {});
  initializeDesktopEnvironment({ platform: "macos", homeDir: "/home/test", isDevelopment: true });
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440 });
  window.dispatchEvent(new Event("resize"));
  settings.value = DEFAULT_SETTINGS;
  tabViews.value = [];
  activeTabIndex.value = -1;
  activeWorkspace.value = ROOT;
  repositoryScans.value = new Map();
  statusInfo.value = { branch: null, cwd: null, agent: null, paneCount: 1, home: "/home/test" };
  resetAgentDockState();
  resetRevealDockTabForTests();
  resetFileSurfaces();
  activeWorkspace.value = ROOT;
});

afterEach(() => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 1024 });
  window.dispatchEvent(new Event("resize"));
  vi.unstubAllGlobals();
  resetDesktopEnvironmentForTests();
  activeWorkspace.value = null;
  resetAgentDockState();
  resetFileSurfaces();
});

describe("file tabs in the dock strip", () => {
  it("lists opened files after the divider, and pressing one swaps the body", async () => {
    const files = testFileBodies({
      document: (root) => <p>editing {surfaceFor(root).activePath}</p>,
    });
    const view = await mount(dock(files));
    await act(async () => {
      await files.controller.openFile(ROOT, A, true);
      await files.controller.openFile(ROOT, B, true);
    });
    await settle();

    expect(tabNames()).toEqual(["a.ts", "b.ts"]);
    expect(selected()).toEqual(["b.ts"]);
    expect(bodyText()).toContain(`editing ${B}`);
    // Fixed icons first, then the file tabs, parted by a gap rather than a line (RCP-12).
    expect(strip().querySelector('[data-slot="separator"]')).toBeNull();
    const usage = strip().querySelector('button[aria-label="Usage"]') as HTMLElement;
    const firstTab = tabs()[0];
    expect(usage.compareDocumentPosition(firstTab) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(strip().querySelector('button[aria-label="Usage"]')).not.toBeNull();
    // A file holds the body, so no fixed icon reads as pressed.
    expect(strip().querySelectorAll('button[aria-pressed="true"]')).toHaveLength(0);

    await click(tabs()[0]);
    expect(selected()).toEqual(["a.ts"]);
    expect(bodyText()).toContain(`editing ${A}`);
    await view.unmount();
  });

  it("keeps the file tabs when a fixed icon takes the body, and the tab brings the file back", async () => {
    const files = testFileBodies({ document: () => <p>editing</p> });
    const view = await mount(dock(files));
    await act(async () => {
      await files.controller.openFile(ROOT, A, true);
    });
    await settle();
    expect(bodyText()).toContain("editing");

    await click(button("Usage"));
    expect(bodyText()).toContain("usage body");
    expect(bodyText()).not.toContain("editing");
    expect(tabNames()).toEqual(["a.ts"]);
    expect(selected()).toEqual([]);

    await click(tabs()[0]);
    expect(bodyText()).toContain("editing");
    expect(dockSurface.value).toBe("file");
    await view.unmount();
  });

  it("replaces the preview tab on the next single click and keeps it on a double click", async () => {
    const files = testFileBodies();
    const view = await mount(dock(files));
    await act(async () => {
      await files.controller.openFile(ROOT, A, false);
      await files.controller.openFile(ROOT, B, false);
    });
    await settle();
    expect(tabNames()).toEqual(["b.ts"]);
    expect(tabs()[0].querySelector("span.italic")?.textContent).toBe("b.ts");

    await act(async () => {
      tabs()[0].dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    });
    await act(async () => {
      await files.controller.openFile(ROOT, C, false);
    });
    await settle();
    expect(tabNames()).toEqual(["b.ts", "c.md"]);
    expect(tabs()[0].querySelector("span.italic")).toBeNull();
    expect(tabs()[1].querySelector("span.italic")).not.toBeNull();
    await view.unmount();
  });

  it("asks before closing a file with unsaved work, and keeps it when refused", async () => {
    const confirmDiscard = vi.fn(async () => false);
    const files = testFileBodies({ confirmDiscard });
    const view = await mount(dock(files));
    await act(async () => {
      await files.controller.openFile(ROOT, A, true);
    });
    updateDocument(A, { dirty: true });
    await settle();
    expect(tabs()[0].getAttribute("aria-label")).toBe("a.ts, unsaved changes");

    await click(button("Close a.ts"));
    expect(confirmDiscard).toHaveBeenCalledWith([A]);
    expect(tabNames()).toEqual(["a.ts"]);

    confirmDiscard.mockResolvedValue(true);
    await click(button("Close a.ts"));
    await waitUntil(() => tabNames().length === 0);
    expect(documentFor(A)).toBeUndefined();
    // With no file left the body falls back to the selected view.
    expect(dockSurface.value).toBe("view");
    await view.unmount();
  });

  it("closes others, to the right and all from the right-click menu", async () => {
    const files = testFileBodies();
    const view = await mount(dock(files));
    await act(async () => {
      for (const path of [A, B, C]) {
        await files.controller.openFile(ROOT, path, true);
      }
    });
    await settle();

    await rightClick(tabs()[0]);
    await pick("Close to the right");
    await waitUntil(() => tabNames().length === 1);
    expect(tabNames()).toEqual(["a.ts"]);

    await act(async () => {
      await files.controller.openFile(ROOT, B, true);
      await files.controller.openFile(ROOT, C, true);
    });
    await settle();
    await rightClick(tabs()[1]);
    await pick("Close others");
    await waitUntil(() => tabNames().length === 1);
    expect(tabNames()).toEqual(["b.ts"]);

    await rightClick(tabs()[0]);
    await pick("Close all");
    await waitUntil(() => tabNames().length === 0);
    await view.unmount();
  });

  it("copies the path from the menu", async () => {
    const { writeText } = await import("../../host/shell-host");
    const files = testFileBodies();
    const view = await mount(dock(files));
    await act(async () => {
      await files.controller.openFile(ROOT, A, true);
    });
    await settle();
    await rightClick(tabs()[0]);
    await pick("Copy path");
    expect(writeText).toHaveBeenCalledWith(A);
    await view.unmount();
  });
});

describe("the Files view", () => {
  it("shows the project tree full width, and opening a file from it makes a file tab", async () => {
    const files = testFileBodies({
      client: treeClient,
      explorer: (root) => (
        <DockFileTree controller={files.controller} workspacePath={root} canCreate={false} />
      ),
    });
    const view = await mount(dock(files));
    await click(button("Files"));
    expect(button("Files").getAttribute("aria-pressed")).toBe("true");
    expect(selected()).toEqual([]);
    await waitUntil(() =>
      [...document.body.querySelectorAll('[role="treeitem"]')].some((r) =>
        (r.textContent ?? "").includes("tree-file.ts"),
      ),
    );
    const row = [...document.body.querySelectorAll<HTMLElement>('[role="treeitem"]')].find((r) =>
      (r.textContent ?? "").includes("tree-file.ts"),
    ) as HTMLElement;
    await click(row);
    await waitUntil(() => tabNames().includes("tree-file.ts"));
    expect(tabNames()).toEqual(["tree-file.ts"]);
    expect(selected()).toEqual(["tree-file.ts"]);
    expect(dockSurface.value).toBe("file");
    await view.unmount();
  });

  it("is always on the strip, takes the body from a view, and gives it back to any view icon", async () => {
    setDockView("usage");
    const view = await mount(dock());
    expect(button("Files").getAttribute("aria-pressed")).toBe("false");
    await click(button("Files"));
    expect(bodyText()).toContain("explorer body");
    expect(bodyText()).not.toContain("usage body");
    await click(button("Usage"));
    expect(bodyText()).toContain("usage body");
    expect(button("Files").getAttribute("aria-pressed")).toBe("false");
    await view.unmount();
  });

  it("leaves the open file tabs where they are, and a tab brings its file back over the tree", async () => {
    const files = testFileBodies({ document: () => <p>editing</p> });
    const view = await mount(dock(files));
    await act(async () => {
      await files.controller.openFile(ROOT, A, true);
    });
    await settle();
    await click(button("Files"));
    expect(bodyText()).toContain("explorer body");
    expect(tabNames()).toEqual(["a.ts"]);
    expect(selected()).toEqual([]);
    await click(tabs()[0]);
    expect(bodyText()).toContain("editing");
    expect(button("Files").getAttribute("aria-pressed")).toBe("false");
    await view.unmount();
  });
});

describe("the file body", () => {
  /** The ResizeObserver the body measures with, reporting `width` as soon as it is observed. */
  function observeWidth(width: number): void {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private readonly callback: (entries: unknown[]) => void) {}
        observe(): void {
          this.callback([{ contentRect: { width, height: 400 } }]);
        }
        disconnect(): void {}
      },
    );
  }

  async function mountBody() {
    const files = testFileBodies({ client: treeClient });
    const view = await mount(
      <DockFileBody controller={files.controller} workspacePath={ROOT} canCreate={false} />,
    );
    await act(async () => {
      await files.controller.openFile(ROOT, A, true);
    });
    await settle();
    return view;
  }

  const tree = (): Element | null => document.body.querySelector('[role="tree"]');

  it("hides the tree pane below 560px and the breadcrumb button toggles it", async () => {
    observeWidth(400);
    const view = await mountBody();
    expect(tree()).toBeNull();
    expect(button("Show the file tree").getAttribute("aria-pressed")).toBe("false");

    await click(button("Show the file tree"));
    expect(tree()).not.toBeNull();
    await click(button("Hide the file tree"));
    expect(tree()).toBeNull();
    await view.unmount();
  });

  it("shows the tree pane by default in a wide dock", async () => {
    observeWidth(700);
    const view = await mountBody();
    await waitUntil(() => tree() !== null);
    await view.unmount();
  });

  it("writes the path as folder buttons and a bold file, and a folder shows the pane", async () => {
    observeWidth(400);
    const view = await mountBody();
    const path = document.body.querySelector('[aria-label="File path"]') as HTMLElement;
    // The project leads, then the folders; the file is the bold last crumb.
    expect([...path.querySelectorAll("button")].map((b) => b.textContent)).toEqual([
      "main",
      "src",
      "ui",
    ]);
    expect(path.querySelector("b")?.textContent).toBe("a.ts");

    const folder = path.querySelector("button") as HTMLElement;
    await click(folder);
    expect(tree()).not.toBeNull();
    await view.unmount();
  });

  it("puts Open in, Wrap lines and the tree toggle in the 40 band, with no Save button", async () => {
    observeWidth(400);
    const view = await mountBody();
    expect(button("Save")).toBeNull();
    const band = button("Wrap lines").parentElement as HTMLElement;
    expect(band.contains(button("Show the file tree"))).toBe(true);
    expect(band.querySelector('[aria-label="File path"]')).not.toBeNull();
    await view.unmount();
  });

  it("wraps the editor's lines from the band, and the button reads pressed while it does", async () => {
    observeWidth(400);
    const view = await mountBody();
    expect(editorWordWrap.value).toBe(false);
    expect(button("Wrap lines").getAttribute("aria-pressed")).toBe("false");
    await click(button("Wrap lines"));
    expect(editorWordWrap.value).toBe(true);
    expect(button("Wrap lines").getAttribute("aria-pressed")).toBe("true");
    await click(button("Wrap lines"));
    expect(editorWordWrap.value).toBe(false);
    await view.unmount();
  });

  it("names the project first in the path, and a project press shows the tree without a row to focus", async () => {
    observeWidth(400);
    const view = await mountBody();
    const path = document.body.querySelector('[aria-label="File path"]') as HTMLElement;
    const project = path.querySelector("button") as HTMLElement;
    expect(project.textContent).toBe("main");
    await click(project);
    expect(tree()).not.toBeNull();
    expect(pendingTreeFocus.value).toBeNull();
    await view.unmount();
  });

  it("raises the external-change notice across the dock, once, and answers through the controller", async () => {
    observeWidth(400);
    const files = testFileBodies({ client: treeClient });
    const resolve = vi.spyOn(files.controller, "resolve").mockResolvedValue();
    const view = await mount(
      <DockFileBody controller={files.controller} workspacePath={ROOT} canCreate={false} />,
    );
    await act(async () => {
      await files.controller.openFile(ROOT, A, true);
    });
    updateDocument(A, { dirty: true, prompt: "prompt-changed" });
    await settle();
    const notices = [...document.body.querySelectorAll('[role="status"]')].filter((node) =>
      (node.textContent ?? "").includes("changed on disk"),
    );
    expect(notices).toHaveLength(1);
    expect(notices[0].textContent).toContain("a.ts changed on disk and you have unsaved changes.");
    // Under the band, over the editor: the notice is the band's next sibling.
    expect(button("Wrap lines").parentElement?.nextElementSibling).toBe(notices[0]);
    expect([...notices[0].querySelectorAll("button")].map((b) => b.textContent)).toEqual([
      "Reload",
      "Keep mine",
    ]);

    await click(notices[0].querySelectorAll("button")[0] as HTMLElement);
    expect(resolve).toHaveBeenLastCalledWith(A, "reload");
    await click(notices[0].querySelectorAll("button")[1] as HTMLElement);
    expect(resolve).toHaveBeenLastCalledWith(A, "keep-mine");
    await view.unmount();
  });
});
