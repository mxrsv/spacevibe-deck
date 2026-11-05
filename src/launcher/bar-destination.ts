import type { BarRow } from "./bar-results";

/** Where a run lands: an existing checkout, or a worktree the run creates first (L9). */
export type Destination =
  | { readonly kind: "existing"; readonly path: string }
  /** LW-7: a new worktree was asked for and its name is not typed yet. */
  | { readonly kind: "pending-worktree"; readonly repoPath: string }
  | {
      readonly kind: "new-worktree";
      readonly repoPath: string;
      readonly branch: string;
      /** The branch a new branch starts from; null when checking out an existing branch. */
      readonly base: string | null;
      readonly checkoutExisting: boolean;
    };

export type RunMode = "run" | "create-only";

export type RowAction =
  | { readonly type: "pick-agent"; readonly id: string }
  | { readonly type: "pick-project"; readonly path: string }
  /** The bulk clean-up row sets no destination; the bar opens its list instead. */
  | { readonly type: "noop" }
  | { readonly type: "set-destination"; readonly destination: Destination };

/** L8: Enter on a result only sets state. repoPath is the current project's repo. */
export function destinationFromRow(row: BarRow, repoPath: string): RowAction {
  switch (row.kind) {
    case "agent":
      return { type: "pick-agent", id: row.id };
    case "project":
      return { type: "pick-project", path: row.path };
    case "cleanup":
      return { type: "noop" };
    case "worktree":
      return { type: "set-destination", destination: { kind: "existing", path: row.path } };
    case "branch":
      return {
        type: "set-destination",
        destination: {
          kind: "new-worktree",
          repoPath,
          branch: row.name,
          base: null,
          checkoutExisting: true,
        },
      };
    case "create-worktree":
      return {
        type: "set-destination",
        destination: {
          kind: "new-worktree",
          repoPath,
          branch: row.name,
          base: row.base,
          checkoutExisting: false,
        },
      };
  }
}

export const PENDING_CHIP_LABEL = "New worktree…";

/** The chip's branch text; isNew renders the "· new" suffix. current is the live checkout's branch. */
export function describeDestinationChip(
  dest: Destination,
  current: { readonly branch: string | null },
): { readonly branchLabel: string; readonly isNew: boolean; readonly pending?: true } {
  if (dest.kind === "pending-worktree") {
    return { branchLabel: PENDING_CHIP_LABEL, isNew: false, pending: true };
  }
  if (dest.kind === "new-worktree") return { branchLabel: dest.branch, isNew: true };
  return { branchLabel: current.branch ?? "detached", isNew: false };
}

export interface RunPlan {
  readonly steps: readonly ("create-worktree" | "launch")[];
}

/** L9: Run creates then launches; Create only creates; create-only needs a new worktree. */
export function planRun(
  destination: Destination,
  mode: RunMode,
  pickedAgentIds: readonly string[],
): RunPlan {
  if (destination.kind === "pending-worktree") return { steps: [] };
  if (destination.kind === "existing") {
    return { steps: mode === "run" && pickedAgentIds.length > 0 ? ["launch"] : [] };
  }
  if (mode === "create-only") return { steps: ["create-worktree"] };
  return { steps: pickedAgentIds.length > 0 ? ["create-worktree", "launch"] : [] };
}
