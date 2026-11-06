/** One checkout as the host reports it (structurally the host's WorktreeStatus). */
export interface CleanupWorktree {
  readonly path: string;
  readonly branch: string | null;
  readonly isMain: boolean;
  readonly dirtyCount: number;
  readonly merged: boolean;
  readonly ahead: number;
  readonly behind: number;
  /** Lines added and removed since the worktree left the default branch (LBX-20). */
  readonly added: number;
  readonly removed: number;
  /** True when the host could not read this row's status: never treat it as clean. */
  readonly unknown?: boolean;
}

export type WorktreeClass = "protected" | "unknown" | "clean-merged" | "dirty" | "unmerged";

/** L10: the main checkout is protected; clean+merged is safe; dirty beats unmerged. */
export function classifyWorktree(row: CleanupWorktree): WorktreeClass {
  if (row.isMain) return "protected";
  if (row.unknown === true) return "unknown";
  if (row.dirtyCount > 0) return "dirty";
  return row.merged ? "clean-merged" : "unmerged";
}

export interface RemovalConfirm {
  /** simple: one inline confirm. strong: names the uncommitted files. Never a force. */
  readonly severity: "simple" | "strong";
  readonly dirtyCount: number;
  /**
   * The button reads `Try remove` instead of `Remove`: git decides, and may refuse (a dirty
   * checkout, or one whose status could not be read). Never a force.
   */
  readonly attempt: boolean;
}

/** The confirm a removal needs, or null for a protected row, which can never be removed. */
export function removalConfirm(row: CleanupWorktree): RemovalConfirm | null {
  const kind = classifyWorktree(row);
  if (kind === "protected") return null;
  return {
    severity: kind === "clean-merged" ? "simple" : "strong",
    dirtyCount: row.dirtyCount,
    attempt: kind === "dirty" || kind === "unknown",
  };
}

/**
 * Bulk clean-up covers only clean, merged, non-main rows, never the active checkout, never a
 * row whose status is unknown, and never one at the default branch's own commit: a
 * just-created worktree reads as merged.
 */
export function bulkCleanupCandidates(
  rows: readonly CleanupWorktree[],
  activePath?: string | null,
): readonly CleanupWorktree[] {
  return rows.filter(
    (row) =>
      classifyWorktree(row) === "clean-merged" &&
      row.path !== activePath &&
      !(row.ahead === 0 && row.behind === 0),
  );
}
