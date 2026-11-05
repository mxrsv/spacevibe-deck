// @vitest-environment jsdom
import { render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createFileSurfaceController,
  type FileSurfaceController,
} from "../file-surface-controller";
import type { FileClient } from "../file-client";
import type { DirEntry } from "../file-tree";
import { openFileTab, resetFileSurfaces } from "../file-surface-store";
import { FileTreeView } from "./file-tree-view";
import { TreeMetricsContext } from "./tree-metrics";

/**
 * The agent dock's Files tree draws no row for the project but the reveal still counts it as row
 * 0, so the tree puts that offset back. Over a real controller and an in-memory file system, with
 * the dock's metrics: 24 high rows 2 apart, a 220 viewport, so a row starts every 26.
 */
const WS = "/tmp/ws";
const PITCH = 26;

const entry = (parent: string, name: string, directory = false): DirEntry => ({
  name,
  path: `${parent}/${name}`,
  directory,
  outOfRoot: false,
});

const BULK = Array.from({ length: 60 }, (_, index) =>
  entry(`${WS}/src`, `f${String(index).padStart(2, "0")}.ts`),
);
const FS: Record<string, DirEntry[]> = {
  [WS]: [entry(WS, "src", true), entry(WS, "README.md")],
  [`${WS}/src`]: [...BULK, entry(`${WS}/src`, "z-deep.ts")],
};

const client: FileClient = {
  listDir: async (_root, directory) => FS[directory] ?? [],
  readFile: async () => ({ kind: "refused", reason: "test" }),
  writeFile: async (_root, path) => ({ path, mtimeMs: 0, size: 0 }),
  statFiles: async (_root, paths) =>
    paths.map((path) => ({ path, exists: true, mtimeMs: 0, size: 0 })),
  watchPaths: async () => {},
  setDirtyFiles: async () => {},
  createEntry: async (_root, parent, name) => ({ path: `${parent}/${name}` }),
  listenFileChanged: async () => () => {},
};

let host: HTMLDivElement;
let controller: FileSurfaceController;
const clientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");

beforeEach(() => {
  resetFileSurfaces();
  host = document.createElement("div");
  document.body.appendChild(host);
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, value: 220 });
  controller = createFileSurfaceController({ client });
  act(() => {
    render(
      <TreeMetricsContext.Provider value={{ rowHeight: 24, inset: 8, rowGap: 2, indent: 12 }}>
        <FileTreeView bare controller={controller} workspacePath={WS} canCreate={false} />
      </TreeMetricsContext.Provider>,
      host,
    );
  });
});

afterEach(() => {
  act(() => render(null, host));
  host.remove();
  controller.dispose();
  if (clientHeight !== undefined) {
    Object.defineProperty(HTMLElement.prototype, "clientHeight", clientHeight);
  }
});

const rows = (): HTMLElement[] => [...host.querySelectorAll<HTMLElement>(".file-tree__row")];
const nameOf = (row: HTMLElement): string =>
  row.querySelector(".file-tree__name")?.textContent ?? "";
const marked = (): string[] =>
  rows()
    .filter((row) => row.classList.contains("is-active"))
    .map(nameOf);
const container = (): HTMLElement => host.querySelector<HTMLElement>(".file-tree") as HTMLElement;
const open = (path: string): void => {
  act(() => {
    openFileTab(WS, path, { keep: false });
  });
};

describe("revealing the document in the bare tree", () => {
  it("scrolls a row below the window to just clear its bottom edge", async () => {
    await vi.waitFor(() => expect(rows().map(nameOf)).toContain("README.md"));
    open(`${WS}/src/z-deep.ts`);
    await vi.waitFor(() => expect(marked()).toEqual(["z-deep.ts"]));
    // Drawn rows: src, 61 children, README.md; z-deep.ts is the 62nd drawn row (index 61), so it
    // spans 61 * 26 to 61 * 26 + 24 in the scroller, and the window ends 2px past that.
    const bottom = 61 * PITCH + 24;
    expect(container().scrollTop).toBe(bottom + 2 - 220);
  });

  it("scrolls a row above the window flush to the top, not one row out of sight", async () => {
    await vi.waitFor(() => expect(rows().map(nameOf)).toContain("README.md"));
    open(`${WS}/src/z-deep.ts`);
    await vi.waitFor(() => expect(marked()).toEqual(["z-deep.ts"]));
    const scrolled = container().scrollTop;
    expect(scrolled).toBeGreaterThan(0);

    // Back to the top of the list: the first child is far above the window now.
    open(`${WS}/src/f00.ts`);
    await vi.waitFor(() => expect(marked()).toEqual(["f00.ts"]));
    // f00.ts is the second drawn row (index 1): its top is one pitch down, and it is in view.
    expect(container().scrollTop).toBe(1 * PITCH);
    const row = rows().find((r) => nameOf(r) === "f00.ts") as HTMLElement;
    expect(row.style.top).toBe(`${2 * PITCH}px`);
  });
});
