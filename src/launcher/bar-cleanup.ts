/** One checkout as the host reports it (structurally the host's WorktreeStatus). */
export interface CleanupWorktree {
  readonly path: string;
  readonly branch: string | null;
  readonly isMain: boolean;
  readonly dirtyCount: number;
  readonly merged: boolean;
  readonly ahead: number;
  readonly behind: number;
}

export type WorktreeClass = "protected" | "clean-merged" | "dirty" | "unmerged";

/** L10: the main checkout is protected; clean+merged is safe; dirty beats unmerged. */
export function classifyWorktree(row: CleanupWorktree): WorktreeClass {
  if (row.isMain) return "protected";
  if (row.dirtyCount > 0) return "dirty";
  return row.merged ? "clean-merged" : "unmerged";
}

export interface RemovalConfirm {
  /** simple: one inline confirm. strong: names the uncommitted files. Never a force. */
  readonly severity: "simple" | "strong";
  readonly dirtyCount: number;
}

/** The confirm a removal needs, or null for a protected row, which can never be removed. */
export function removalConfirm(row: CleanupWorktree): RemovalConfirm | null {
  const kind = classifyWorktree(row);
  if (kind === "protected") return null;
  return { severity: kind === "clean-merged" ? "simple" : "strong", dirtyCount: row.dirtyCount };
}

/** Bulk clean-up covers only clean, merged, non-main rows, and never the active checkout. */
export function bulkCleanupCandidates(
  rows: readonly CleanupWorktree[],
  activePath?: string | null,
): readonly CleanupWorktree[] {
  return rows.filter((row) => classifyWorktree(row) === "clean-merged" && row.path !== activePath);
}
