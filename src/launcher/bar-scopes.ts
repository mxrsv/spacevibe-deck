/** The four filter icons at the right of the launcher bar's input (L5). */
export type BarScope = "agents" | "projects" | "worktrees" | "branches";

/** Result groups follow this order (L4). */
export const BAR_SCOPE_ORDER: readonly BarScope[] = ["agents", "projects", "worktrees", "branches"];

/** A press on a filter icon: turns that scope on or off, leaving the others alone (L6). */
export function toggleScope(active: readonly BarScope[], scope: BarScope): readonly BarScope[] {
  return active.includes(scope) ? active.filter((s) => s !== scope) : [...active, scope];
}

/** The scopes a search covers: the active ones, or all four when none is on (L4/L6). */
export function effectiveScopes(active: readonly BarScope[]): readonly BarScope[] {
  return active.length === 0 ? BAR_SCOPE_ORDER : BAR_SCOPE_ORDER.filter((s) => active.includes(s));
}

/** L7: the result list is open when something is typed or any icon is on. */
export function isListOpen(query: string, active: readonly BarScope[]): boolean {
  return query.trim() !== "" || active.length > 0;
}
