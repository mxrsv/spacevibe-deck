import { useEffect, useState } from "preact/hooks";
import {
  addWorktree,
  available,
  inspectWorktrees,
  listBranches,
  type AddWorktreeArgs,
  type AddWorktreeResult,
  type InspectWorktreesResult,
  type ListBranchesResult,
  type RemoveWorktreeResult,
  removeWorktree,
} from "../host/worktree-host";
import type { CleanupWorktree } from "./bar-cleanup";
import type { BarBranch } from "./bar-results";

/** The host calls the bar makes, injectable so tests drive the bar without IPC. */
export interface BarWorktreeHost {
  /** False in browser dev: the lists stay empty and nothing is called. */
  readonly available: boolean;
  inspect(repoPath: string): Promise<InspectWorktreesResult>;
  branches(repoPath: string): Promise<ListBranchesResult>;
  create(args: AddWorktreeArgs): Promise<AddWorktreeResult>;
  /** Never forces. Absent in a host that cannot remove: the bar then reports a failure. */
  remove?(repoPath: string, path: string): Promise<RemoveWorktreeResult>;
}

export const DEFAULT_BAR_WORKTREE_HOST: BarWorktreeHost = {
  available,
  inspect: (repoPath) => inspectWorktrees({ repoPath }),
  branches: (repoPath) => listBranches({ repoPath }),
  create: addWorktree,
  remove: (repoPath, path) => removeWorktree({ repoPath, path }),
};

export interface BarWorktrees {
  readonly worktrees: readonly CleanupWorktree[];
  readonly branches: readonly BarBranch[];
  readonly defaultBranch: string;
  /** Reads the repository again, e.g. after a worktree was created. */
  reload(): void;
}

const FALLBACK_BRANCH = "main";

/**
 * The current project's checkouts and branches. Loaded only while `enabled` (a Worktrees or
 * Branches scope is effective, or the chip's menu is open) and re-read when the repository
 * changes. Fails soft: any failure leaves the lists empty.
 */
export function useBarWorktrees(
  host: BarWorktreeHost,
  repoPath: string | null,
  enabled: boolean,
): BarWorktrees {
  const [data, setData] = useState<{
    readonly repoPath: string;
    readonly worktrees: readonly CleanupWorktree[];
    readonly branches: readonly BarBranch[];
    readonly defaultBranch: string;
  } | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!enabled || repoPath === null || !host.available) return;
    let stale = false;
    void Promise.all([
      host.inspect(repoPath).catch((): InspectWorktreesResult => ({ ok: false, error: "failed" })),
      host.branches(repoPath).catch((): ListBranchesResult => ({ ok: false, error: "failed" })),
    ]).then(([inspected, listed]) => {
      if (stale) return;
      setData({
        repoPath,
        worktrees: inspected.ok ? inspected.worktrees : [],
        branches: listed.ok ? listed.branches : [],
        defaultBranch: inspected.ok
          ? inspected.defaultBranch
          : listed.ok
            ? listed.defaultBranch
            : FALLBACK_BRANCH,
      });
    });
    return () => {
      stale = true;
    };
  }, [host, repoPath, enabled, round]);

  const fresh = data !== null && data.repoPath === repoPath ? data : null;
  return {
    worktrees: fresh?.worktrees ?? [],
    branches: fresh?.branches ?? [],
    defaultBranch: fresh?.defaultBranch ?? FALLBACK_BRANCH,
    reload: () => setRound((n) => n + 1),
  };
}
