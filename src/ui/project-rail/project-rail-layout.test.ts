import { describe, expect, it } from "vitest";
import type { RailWorktreeGroup } from "../agent-rail-model";
import type { RailItem } from "../rail-view-model";
import { displayedItems, projectLines, type ProjectLine } from "./project-rail-layout";
import type { RememberedRowModel } from "./remembered-rows";

function checkout(key: string, primary: boolean, openRows = 0): RailWorktreeGroup {
  return {
    key,
    primary,
    entries: Array.from({ length: openRows }),
  } as unknown as RailWorktreeGroup;
}

function item(id: string, owner: RailWorktreeGroup): RailItem {
  return { id, checkout: owner } as unknown as RailItem;
}

function remembered(id: string, checkoutKey: string | null): RememberedRowModel {
  return { pane: { id }, title: id, branch: null, checkoutKey } as unknown as RememberedRowModel;
}

/** A line as a short string: `item:a`, `item:a>` when nested, `label:side`, `kept:r`. */
function read(lines: readonly ProjectLine[]): string[] {
  return lines.map((line) => {
    if (line.kind === "checkout") return `label:${line.checkout.key}`;
    const nest = line.nested ? ">" : "";
    return line.kind === "item" ? `item:${line.item.id}${nest}` : `kept:${line.row.pane.id}${nest}`;
  });
}

const MAIN = checkout("main", true, 2);
const SIDE = checkout("side", false, 1);

describe("projectLines", () => {
  it("draws the primary checkout's rows under the header, then each linked worktree's label with its rows nested", () => {
    const lines = projectLines({
      // The view model sorts across checkouts; the layout regroups them.
      items: [item("s1", SIDE), item("m1", MAIN), item("m2", MAIN)],
      remembered: [],
      checkouts: [MAIN, SIDE],
      searching: false,
    });
    expect(read(lines)).toEqual(["item:m1", "item:m2", "label:side", "item:s1>"]);
  });

  it("puts remembered rows after the live rows of their own checkout", () => {
    const lines = projectLines({
      items: [item("m1", MAIN), item("s1", SIDE)],
      remembered: [remembered("rs", "side"), remembered("rm", "main"), remembered("root", null)],
      checkouts: [MAIN, SIDE],
      searching: false,
    });
    expect(read(lines)).toEqual([
      "item:m1",
      "kept:rm",
      "kept:root",
      "label:side",
      "item:s1>",
      "kept:rs>",
    ]);
  });

  it("keeps a linked worktree with nothing open as a label, only outside a search and beside other checkouts", () => {
    const idle = checkout("idle", false, 0);
    const input = { items: [item("m1", MAIN)], remembered: [], checkouts: [MAIN, idle] };
    expect(read(projectLines({ ...input, searching: false }))).toEqual(["item:m1", "label:idle"]);
    expect(read(projectLines({ ...input, searching: true }))).toEqual(["item:m1"]);
    // A lone checkout is the project itself: the header's "+" is the way in.
    expect(
      read(projectLines({ items: [], remembered: [], checkouts: [idle], searching: false })),
    ).toEqual([]);
  });

  it("draws nothing for a project whose primary checkout has nothing open", () => {
    const empty = checkout("main", true, 0);
    const side = checkout("side", false, 0);
    expect(
      read(projectLines({ items: [], remembered: [], checkouts: [empty, side], searching: false })),
    ).toEqual(["label:side"]);
    expect(
      read(projectLines({ items: [], remembered: [], checkouts: [empty], searching: false })),
    ).toEqual([]);
  });

  it("hides the label of a worktree whose rows the search filtered out", () => {
    const lines = projectLines({
      items: [item("m1", MAIN)],
      remembered: [],
      checkouts: [MAIN, SIDE],
      searching: true,
    });
    expect(read(lines)).toEqual(["item:m1"]);
  });

  it("lists a checkout once when a live cluster and its remembered twin both carry it", () => {
    const twin = checkout("side", false, 0);
    const lines = projectLines({
      items: [item("s1", SIDE)],
      remembered: [],
      checkouts: [MAIN, twin, SIDE],
      searching: false,
    });
    expect(read(lines)).toEqual(["label:side", "item:s1>"]);
  });

  it("gives a row whose linked checkout the project does not list its label too", () => {
    const stray = checkout("stray", false, 1);
    const lines = projectLines({
      items: [item("x1", stray)],
      remembered: [],
      checkouts: [MAIN],
      searching: false,
    });
    expect(read(lines)).toEqual(["label:stray", "item:x1>"]);
  });
});

describe("displayedItems", () => {
  it("is the live rows in the order they are drawn", () => {
    const lines = projectLines({
      items: [item("s1", SIDE), item("m1", MAIN)],
      remembered: [remembered("rm", "main")],
      checkouts: [MAIN, SIDE],
      searching: false,
    });
    expect(displayedItems(lines).map((entry) => entry.id)).toEqual(["m1", "s1"]);
  });
});
