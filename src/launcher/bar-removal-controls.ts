import { bulkCleanupCandidates, type CleanupWorktree } from "./bar-cleanup";
import type { BarRow } from "./bar-results";
import { refreshRepositoryScans } from "../repositories/repositories-store";
import { useBarWorktreeRemoval, type BarWorktreeRemoval } from "./bar-worktree-removal";
import type { BarResultsRemoval } from "./command-bar-results";
import type { BarWorktreeHost } from "./use-bar-worktrees";

const checkoutName = (w: CleanupWorktree): string =>
  w.branch ?? w.path.split("/").filter(Boolean).pop() ?? w.path;

/** The removal state plus the view the results list and the chip menu share (LW-6). */
export function useBarRemovalView(args: {
  readonly host: BarWorktreeHost;
  readonly repoPath: string | null;
  readonly worktrees: readonly CleanupWorktree[];
  readonly defaultBranch: string;
  readonly activePath: string | null;
  readonly reload: () => void;
}): BarResultsRemoval {
  const state = useBarWorktreeRemoval({
    host: args.host,
    repoPath: args.repoPath,
    rows: args.worktrees,
    activePath: args.activePath,
    bulkPaths: bulkCleanupCandidates(args.worktrees, args.activePath).map((w) => w.path),
    reload: args.reload,
    // The rail rescans its repositories on its own when the window regains focus; ask now.
    onRemoved: refreshRepositoryScans,
  });
  return {
    state,
    defaultBranch: args.defaultBranch,
    activePath: args.activePath,
    names: Object.fromEntries(args.worktrees.map((w) => [w.path, checkoutName(w)])),
  };
}

/**
 * Keys the removal flow owns, before the bar's own. True when it consumed the event.
 * `onFocusField` returns the keyboard to the filter after a cancel.
 */
export function removalKey(
  event: KeyboardEvent,
  removal: BarWorktreeRemoval,
  ctx: {
    readonly rows: readonly BarRow[];
    readonly shown: number | null;
    readonly query: string;
    readonly onField: boolean;
    readonly onButton: boolean;
    readonly onFocusField: () => void;
  },
): boolean {
  const open = removal.confirming !== null || removal.bulkOpen;
  if (open) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      removal.dismiss();
      ctx.onFocusField();
      return true;
    }
    // Enter on the confirm's own button is that button's press; from the field it confirms.
    if (event.key === "Enter" && !ctx.onButton) {
      event.preventDefault();
      if (removal.confirming !== null) removal.confirm();
      else removal.confirmBulk();
      return true;
    }
    return false;
  }
  if ((event.key === "Backspace" || event.key === "Delete") && ctx.onField && ctx.query === "") {
    const row = ctx.shown === null ? undefined : ctx.rows[ctx.shown];
    if (row?.kind !== "worktree") return false;
    event.preventDefault();
    removal.start(row.path);
    return true;
  }
  return false;
}
