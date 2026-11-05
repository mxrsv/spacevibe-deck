/**
 * What an open project draws under its header, in display order (spec 2026-11-05-ui-recipes-ratchet
 * MPR-3, DL-27.28): the primary checkout's rows sit directly under the header, then each linked
 * worktree is a label line with its own rows nested beneath it. Pure, so the list and the Tab stop
 * agree on the order.
 */
import type { RailWorktreeGroup } from "../agent-rail-model";
import type { RailItem } from "../rail-view-model";
import type { RememberedRowModel } from "./remembered-rows";

export type ProjectLine =
  | { readonly kind: "item"; readonly item: RailItem; readonly nested: boolean }
  | { readonly kind: "remembered"; readonly row: RememberedRowModel; readonly nested: boolean }
  | { readonly kind: "checkout"; readonly checkout: RailWorktreeGroup };

export interface ProjectLinesInput {
  /** The project's live rows as the view model sorted them: search applied, archived left out. */
  readonly items: readonly RailItem[];
  /** The remembered rows that survived the search, newest first. */
  readonly remembered: readonly RememberedRowModel[];
  /** The project's checkouts in the order the shipped rail drew them, rowless ones included. */
  readonly checkouts: readonly RailWorktreeGroup[];
  /** While a search is set the list shows matches only: no label line stands in for none. */
  readonly searching: boolean;
}

/** A repository can stand as a live cluster and a remembered twin: one line per checkout key. */
function uniqueCheckouts(checkouts: readonly RailWorktreeGroup[]): readonly RailWorktreeGroup[] {
  const byKey = new Map<string, RailWorktreeGroup>();
  for (const checkout of checkouts) {
    const seen = byKey.get(checkout.key);
    if (seen === undefined || (seen.entries.length === 0 && checkout.entries.length > 0)) {
      byKey.set(checkout.key, checkout);
    }
  }
  return [...byKey.values()];
}

/**
 * The primary checkout draws no label. A linked worktree draws one when it has a row to nest or,
 * outside a search, when it has nothing open in a project that has several checkouts: the label
 * is then the only way into it, as it was before rows nested.
 */
export function projectLines({
  items,
  remembered,
  checkouts,
  searching,
}: ProjectLinesInput): readonly ProjectLine[] {
  const all = uniqueCheckouts(checkouts);
  const linked = new Map(all.filter((c) => !c.primary).map((c) => [c.key, c]));
  // A row whose linked checkout the project does not list still gets its label line.
  for (const { checkout } of items) {
    if (!checkout.primary && !linked.has(checkout.key)) linked.set(checkout.key, checkout);
  }
  const isLinked = (key: string | null | undefined): boolean => key != null && linked.has(key);

  const lines: ProjectLine[] = [
    ...items
      .filter((item) => !isLinked(item.checkout.key))
      .map((item): ProjectLine => ({ kind: "item", item, nested: false })),
    ...remembered
      .filter((row) => !isLinked(row.checkoutKey))
      .map((row): ProjectLine => ({ kind: "remembered", row, nested: false })),
  ];
  for (const checkout of linked.values()) {
    const own = items.filter((item) => item.checkout.key === checkout.key);
    const kept = remembered.filter((row) => row.checkoutKey === checkout.key);
    const rowless = !searching && all.length >= 2 && checkout.entries.length === 0;
    if (own.length === 0 && kept.length === 0 && !rowless) continue;
    lines.push({ kind: "checkout", checkout });
    for (const item of own) lines.push({ kind: "item", item, nested: true });
    for (const row of kept) lines.push({ kind: "remembered", row, nested: true });
  }
  return lines;
}

/** The live rows of a project in the order they are drawn, for the Tab stop. */
export function displayedItems(lines: readonly ProjectLine[]): readonly RailItem[] {
  return lines.flatMap((line) => (line.kind === "item" ? [line.item] : []));
}
