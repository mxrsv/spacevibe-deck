// @vitest-environment jsdom
import { DOCK_ROW_HEIGHT } from "./dock-row-height";
import { signal } from "@preact/signals";
import { render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChangesController, ChangesState } from "../../files/changes/changes-controller";
import type { FileSurfaceController } from "../../files/file-surface-controller";
import {
  resetFileSurfaces,
  setListing,
  setShowIgnored,
  setIgnored,
  toggleDirectory,
  setRootExpanded,
} from "../../files/file-surface-store";
import { createEntryRequest } from "../../chrome/events";
import { FileTreeView } from "../../files/ui/file-tree-view";
import { DockFileTree } from "./dock-file-tree";

const ROOT = "/r";
const dir = (name: string, parent = ROOT) => ({
  name,
  path: `${parent}/${name}`,
  directory: true,
  outOfRoot: false,
});
const file = (name: string, parent = ROOT) => ({
  name,
  path: `${parent}/${name}`,
  directory: false,
  outOfRoot: false,
});

function snapshotWith(
  paths: string[],
  statuses: Record<string, "modified" | "added" | "deleted"> = {},
): ChangesState {
  return {
    root: ROOT,
    failure: null,
    reading: false,
    snapshot: {
      kind: "changes",
      branch: "main",
      detached: false,
      oid: null,
      initial: false,
      omitted: 0,
      totals: { added: 0, removed: 0 },
      entries: paths.map((path) => ({
        path,
        status: statuses[path] ?? ("modified" as const),
        oldPath: null,
        added: 1,
        removed: 0,
        binary: false,
        counted: true,
      })),
    },
  };
}

function fakeChanges(state: ChangesState): ChangesController {
  return { state: signal(state) } as unknown as ChangesController;
}

function fakeController(): FileSurfaceController {
  return {
    ensureListing: vi.fn(async () => {}),
    refreshTree: vi.fn(),
    toggleDirectory: vi.fn(),
    toggleRoot: vi.fn(),
    collapseAll: vi.fn(),
    openFile: vi.fn(async () => {}),
  } as unknown as FileSurfaceController;
}

let host: HTMLDivElement;

beforeEach(() => {
  resetFileSurfaces();
  host = document.createElement("div");
  document.body.appendChild(host);
  act(() => {
    setListing(ROOT, ROOT, [dir("docs"), dir("src"), file("readme.md")]);
    setListing(ROOT, `${ROOT}/src`, [
      file("main.ts", `${ROOT}/src`),
      file("util.ts", `${ROOT}/src`),
    ]);
    toggleDirectory(ROOT, `${ROOT}/src`);
  });
});

afterEach(() => {
  act(() => render(null, host));
  host.remove();
});

function mount(changes: ChangesController, controller = fakeController()): FileSurfaceController {
  act(() => {
    render(
      <DockFileTree
        controller={controller}
        workspacePath={ROOT}
        canCreate={false}
        changes={changes}
      />,
      host,
    );
  });
  return controller;
}

function names(): string[] {
  return [...host.querySelectorAll(".file-tree__row .file-tree__name")].map(
    (node) => node.textContent ?? "",
  );
}

function search(): HTMLInputElement {
  return host.querySelector('input[aria-label="Search files"]') as HTMLInputElement;
}

function type(text: string): void {
  act(() => {
    search().value = text;
    search().dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("the dock's tree pane", () => {
  it("filters rows by name, keeps the folders above a match, and Esc restores them", () => {
    mount(fakeChanges(snapshotWith([])));
    expect(names()).toEqual(["docs", "src", "main.ts", "util.ts", "readme.md"]);

    type("util");
    expect(names()).toEqual(["src", "util.ts"]);

    act(() => {
      search().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(search().value).toBe("");
    expect(names()).toEqual(["docs", "src", "main.ts", "util.ts", "readme.md"]);
  });

  it("says when nothing matches", () => {
    mount(fakeChanges(snapshotWith([])));
    type("zzz");
    expect(names()).toEqual([]);
    expect(host.textContent).toContain("No matches");
  });

  it("re-lists the tree from the Refresh button", () => {
    const controller = mount(fakeChanges(snapshotWith([])));
    act(() => (host.querySelector('[aria-label="Refresh files"]') as HTMLElement).click());
    expect(controller.refreshTree).toHaveBeenCalledWith(ROOT);
  });

  it("dots a folder that holds a changed file and not an unrelated one", () => {
    mount(fakeChanges(snapshotWith(["src/main.ts"])));
    const dotted = [...host.querySelectorAll(".file-tree__row")]
      .filter((row) => row.querySelector('[aria-label="Contains changes"]') !== null)
      .map((row) => row.querySelector(".file-tree__name")?.textContent);
    expect(dotted).toEqual(["src"]);
  });

  it("dots a collapsed folder too, from a nested change", () => {
    mount(fakeChanges(snapshotWith(["docs/guide/a.md"])));
    const dotted = [...host.querySelectorAll(".file-tree__row")]
      .filter((row) => row.querySelector('[aria-label="Contains changes"]') !== null)
      .map((row) => row.querySelector(".file-tree__name")?.textContent);
    expect(dotted).toEqual(["docs"]);
  });

  it("marks ignored rows as dimmed", () => {
    act(() => {
      setIgnored(ROOT, ROOT, new Set(["docs"]));
      setShowIgnored(ROOT, true);
    });
    mount(fakeChanges(snapshotWith([])));
    const docs = [...host.querySelectorAll(".file-tree__row")].find(
      (row) => row.querySelector(".file-tree__name")?.textContent === "docs",
    );
    expect(docs?.classList.contains("is-ignored")).toBe(true);
  });

  it("gives the rows the dock's one row height, the same the Changes rows take", () => {
    mount(fakeChanges(snapshotWith([])));
    const row = host.querySelector<HTMLElement>(".file-tree__row");
    expect(row?.style.height).toBe(`${DOCK_ROW_HEIGHT}px`);
  });
});

describe("the Files view", () => {
  const rowOf = (name: string): Element | undefined =>
    [...host.querySelectorAll(".file-tree__row")].find(
      (row) => row.querySelector(".file-tree__name")?.textContent === name,
    );

  it("draws no row for the project and none of the root's action cluster", () => {
    mount(fakeChanges(snapshotWith([])));
    expect(host.querySelector(".file-tree__row.is-root")).toBeNull();
    expect(host.querySelector(".file-tree__actions")).toBeNull();
    // The first drawn row is the tab stop, so the keyboard enters the tree.
    expect(host.querySelector('.file-tree__row[tabindex="0"] .file-tree__name')?.textContent).toBe(
      "docs",
    );
  });

  it("leads each row with one glyph: a caret for a folder, the type glyph for a file", () => {
    mount(fakeChanges(snapshotWith([])));
    expect(rowOf("src")?.querySelectorAll(".file-tree__lead")).toHaveLength(1);
    expect(rowOf("main.ts")?.querySelectorAll(".file-tree__lead")).toHaveLength(1);
    expect(host.querySelector(".file-tree__chevron, .file-tree__icon")).toBeNull();
  });

  it("insets and spaces the rows by the dock's metrics: 24 high, 2 apart, 12 a level", () => {
    mount(fakeChanges(snapshotWith([])));
    const top = (name: string) => (rowOf(name) as HTMLElement).style.top;
    // Row 0 is the hidden root, so the first drawn row sits one pitch down; the rows' container
    // lifts by that pitch so it still starts at the top.
    expect(top("docs")).toBe("26px");
    expect(top("src")).toBe("52px");
    expect((host.querySelector(".file-tree__rows") as HTMLElement).style.marginTop).toBe("-26px");
    expect((rowOf("docs") as HTMLElement).style.paddingLeft).toBe("8px");
    expect((rowOf("main.ts") as HTMLElement).style.paddingLeft).toBe("20px");
  });

  it("ends a changed file in its status mark, named for assistive technology, and writes no letter", () => {
    mount(
      fakeChanges(
        snapshotWith(["src/main.ts", "src/util.ts", "readme.md"], {
          "src/util.ts": "added",
          "readme.md": "deleted",
        }),
      ),
    );
    const mark = (name: string) => rowOf(name)?.querySelector("[data-change-status]");
    expect(mark("main.ts")?.getAttribute("aria-label")).toBe("Modified");
    expect(mark("util.ts")?.getAttribute("aria-label")).toBe("Added");
    expect(mark("readme.md")?.getAttribute("aria-label")).toBe("Deleted");
    // A deleted file's name is struck through by its row.
    expect(rowOf("readme.md")?.classList.contains("is-deleted")).toBe(true);
    // A file with no change has no mark, a folder has its dot and not a mark.
    expect(rowOf("docs")?.querySelector("[data-change-status]")).toBeNull();
    expect(rowOf("src")?.querySelector("[data-change-status]")).toBeNull();
    expect(rowOf("src")?.querySelector('[aria-label="Contains changes"]')).not.toBeNull();
    expect(host.textContent).not.toMatch(/\b[MAD]\b/);
  });

  it("heads the tree with a 40 band of search, Refresh and, where the host can create, New file", () => {
    mount(fakeChanges(snapshotWith([])));
    expect(host.querySelector('input[aria-label="Search files"]')).not.toBeNull();
    expect(host.querySelector('[aria-label="Refresh files"]')).not.toBeNull();
    expect(host.querySelector('[aria-label="New file"]')).toBeNull();
    act(() => render(null, host));
    act(() => {
      render(
        <DockFileTree
          controller={fakeController()}
          workspacePath={ROOT}
          canCreate
          changes={fakeChanges(snapshotWith([]))}
        />,
        host,
      );
    });
    act(() => (host.querySelector('[aria-label="New file"]') as HTMLElement).click());
    expect(createEntryRequest.value).toEqual({ workspacePath: ROOT, parent: ROOT, kind: "file" });
    createEntryRequest.value = null;
  });

  it("leaves the band out for the pane beside a file", () => {
    act(() => {
      render(
        <DockFileTree
          band={false}
          controller={fakeController()}
          workspacePath={ROOT}
          canCreate
          changes={fakeChanges(snapshotWith([]))}
        />,
        host,
      );
    });
    expect(host.querySelector('input[aria-label="Search files"]')).toBeNull();
    expect(host.querySelector('[aria-label="Refresh files"]')).toBeNull();
    expect(names()).toEqual(["docs", "src", "main.ts", "util.ts", "readme.md"]);
  });

  it("says there is no folder to show, under the band with its controls off", () => {
    act(() => {
      render(
        <DockFileTree
          controller={fakeController()}
          workspacePath={null}
          canCreate
          changes={fakeChanges(snapshotWith([]))}
        />,
        host,
      );
    });
    expect(host.textContent).toContain("No folder to show.");
    expect(host.querySelector(".file-tree__row")).toBeNull();
    expect((host.querySelector('[aria-label="Refresh files"]') as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect(search().disabled).toBe(true);
  });

  it("opens a root a legacy Explorer left collapsed, since the tree has no row to open it with", () => {
    const controller = fakeController();
    act(() => setRootExpanded(ROOT, false));
    mount(fakeChanges(snapshotWith([])), controller);
    expect(controller.toggleRoot).toHaveBeenCalledWith(ROOT);
  });

  it("shows loading rows while the first listing is out", () => {
    act(() => resetFileSurfaces());
    mount(fakeChanges(snapshotWith([])));
    expect(host.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(host.textContent).not.toContain("Loading…");
  });
});

describe("FileTreeView without the dock's props", () => {
  it("shows every row, 22px tall, with no dots", () => {
    act(() => {
      render(
        <FileTreeView controller={fakeController()} workspacePath={ROOT} canCreate={false} />,
        host,
      );
    });
    expect(names()).toEqual(["r", "docs", "src", "main.ts", "util.ts", "readme.md"]);
    expect(host.querySelector<HTMLElement>(".file-tree__row")?.style.height).toBe("22px");
    expect(host.querySelector(".file-tree__dot")).toBeNull();
  });
});
