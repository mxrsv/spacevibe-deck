// @vitest-environment jsdom
import { signal } from "@preact/signals";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createEntryRequest } from "../../chrome/events";
import type { ChangesController, ChangesState } from "../../files/changes/changes-controller";
import type { FileSurfaceController } from "../../files/file-surface-controller";
import { resetFileSurfaces, setListing, surfaceFor } from "../../files/file-surface-store";
import { byRole, click, mount, press, waitUntil } from "../controls/preset-test-kit";
import { DockFileTree } from "./dock-file-tree";

/** The root row's other actions have no row to hang from in the Files view: a right-click has them. */
const ROOT = "/r";

const noChanges = {
  state: signal<ChangesState>({ root: ROOT, failure: null, reading: false, snapshot: null }),
} as unknown as ChangesController;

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

let controller: FileSurfaceController;

beforeEach(() => {
  resetFileSurfaces();
  createEntryRequest.value = null;
  controller = fakeController();
  act(() => {
    setListing(ROOT, ROOT, [
      { name: "src", path: `${ROOT}/src`, directory: true, outOfRoot: false },
      { name: "a.ts", path: `${ROOT}/a.ts`, directory: false, outOfRoot: false },
    ]);
  });
});

afterEach(() => {
  createEntryRequest.value = null;
});

async function mountTree(canCreate = true, workspacePath: string | null = ROOT) {
  return mount(
    <DockFileTree
      controller={controller}
      workspacePath={workspacePath}
      canCreate={canCreate}
      changes={noChanges}
    />,
  );
}

const tree = (): HTMLElement => document.body.querySelector('[role="tree"]') as HTMLElement;
const items = (): string[] =>
  [...document.body.querySelectorAll('[role^="menuitem"]')].map((node) => node.textContent ?? "");
const item = (label: string): HTMLElement =>
  [...document.body.querySelectorAll<HTMLElement>('[role^="menuitem"]')].find(
    (node) => node.textContent === label,
  ) as HTMLElement;

async function rightClick(target: Element): Promise<void> {
  await act(async () => {
    target.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
  });
}

describe("the Files view's right-click menu", () => {
  it("holds the root row's other actions, and opens from a right-click on the tree", async () => {
    const view = await mountTree();
    expect(byRole("menu")).toBeNull();
    await rightClick(tree());
    await waitUntil(() => byRole("menu") !== null);
    expect(items()).toEqual([
      "New folder",
      "Show hidden files",
      "Show ignored files",
      "Collapse all",
    ]);
    await view.unmount();
  });

  it("also opens from the band, and from the Menu key on the tree", async () => {
    const view = await mountTree();
    await rightClick(document.body.querySelector('[aria-label="Refresh files"]') as Element);
    await waitUntil(() => byRole("menu") !== null);
    await press(document.body, { key: "Escape" });
    await waitUntil(() => byRole("menu") === null);

    await press(tree(), { key: "ContextMenu" });
    await waitUntil(() => byRole("menu") !== null);
    await view.unmount();
  });

  it("leaves a field its own native menu", async () => {
    const view = await mountTree();
    await rightClick(document.body.querySelector('input[aria-label="Search files"]') as Element);
    expect(byRole("menu")).toBeNull();
    await view.unmount();
  });

  it("asks for a new folder in the project root", async () => {
    const view = await mountTree();
    await rightClick(tree());
    await waitUntil(() => byRole("menu") !== null);
    await click(item("New folder"));
    expect(createEntryRequest.value).toEqual({
      workspacePath: ROOT,
      parent: ROOT,
      kind: "directory",
    });
    await view.unmount();
  });

  it("leaves New folder out where the host cannot create", async () => {
    const view = await mountTree(false);
    await rightClick(tree());
    await waitUntil(() => byRole("menu") !== null);
    expect(items()).toEqual(["Show hidden files", "Show ignored files", "Collapse all"]);
    await view.unmount();
  });

  it("flips the two filters and re-lists, each shown checked while on", async () => {
    const view = await mountTree();
    await rightClick(tree());
    await waitUntil(() => byRole("menu") !== null);
    expect(item("Show hidden files").getAttribute("aria-checked")).toBe("false");

    await click(item("Show hidden files"));
    expect(surfaceFor(ROOT).showHidden).toBe(true);
    expect(controller.refreshTree).toHaveBeenLastCalledWith(ROOT);

    await rightClick(tree());
    await waitUntil(() => byRole("menu") !== null);
    expect(item("Show hidden files").getAttribute("aria-checked")).toBe("true");
    await click(item("Show ignored files"));
    expect(surfaceFor(ROOT).showIgnored).toBe(true);
    await view.unmount();
  });

  it("collapses every folder", async () => {
    const view = await mountTree();
    await rightClick(tree());
    await waitUntil(() => byRole("menu") !== null);
    await click(item("Collapse all"));
    expect(controller.collapseAll).toHaveBeenCalledWith(ROOT);
    await view.unmount();
  });

  it("is not offered when there is no folder", async () => {
    const view = await mountTree(true, null);
    await rightClick(document.body.querySelector(".dock-tree") as Element);
    expect(byRole("menu")).toBeNull();
    await view.unmount();
  });
});
