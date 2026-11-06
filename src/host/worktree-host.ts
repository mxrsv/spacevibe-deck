/**
 * Create-worktree — the Electron-only capability the open board's
 * `hostCanCreateWorktrees()` seam (task 15) was left to fill (task 16).
 *
 * `available` reads `window.__deckHost` directly rather than routing through
 * `bridge.ts`'s `invoke`, because that throws when the bridge is missing —
 * exactly the case this flag exists to detect without throwing. The Electron
 * preload is the only place that ever sets the global: Tauri's own build
 * never did (the swap in 5b9305f moved every `src/host/` facade onto this
 * bridge and gave Tauri no equivalent), and neither does a browser-only
 * `npm run dev` preview. One presence check is therefore the exact three-way
 * truth table the board needs — Electron true, Tauri and browser dev false —
 * with no separate Tauri detection required.
 */
import { invoke } from "./bridge";

export const available: boolean =
  typeof globalThis !== "undefined" &&
  (globalThis as { __deckHost?: unknown }).__deckHost !== undefined;

export interface AddWorktreeArgs {
  readonly repoPath: string;
  readonly branch: string;
  readonly destPath: string;
  /** Start point for the new branch (a branch name); HEAD when unset. */
  readonly base?: string | null;
  /** Attach to the existing local `branch` instead of creating it. */
  readonly checkoutExisting?: boolean;
}

export type WorktreeAddErrorCode =
  | "not-a-repository"
  | "branch-exists"
  | "branch-in-use"
  | "branch-missing"
  | "destination-exists"
  | "git-not-found"
  | "invalid-branch"
  | "invalid-path"
  | "permission-denied"
  | "repository-unavailable"
  | "no-commits"
  | "disk-full"
  | "timed-out"
  | "incomplete-worktree"
  | "recovery-check-failed"
  | "unknown";

export type AddWorktreeResult =
  | { readonly ok: true; readonly path: string }
  | { readonly ok: false; readonly error: WorktreeAddErrorCode };

/**
 * Flat payload per R6 — the object literal (not the `args` identifier) is
 * what `scripts/electron-ipc-contract.test.ts` can see the keys of.
 */
export function addWorktree({
  repoPath,
  branch,
  destPath,
  base,
  checkoutExisting,
}: AddWorktreeArgs): Promise<AddWorktreeResult> {
  return invoke<AddWorktreeResult>("worktree_add", {
    repoPath,
    branch,
    destPath,
    base,
    checkoutExisting,
  });
}

export interface WorktreeStatus {
  readonly path: string;
  readonly branch: string | null;
  readonly isMain: boolean;
  readonly dirtyCount: number;
  readonly merged: boolean;
  readonly ahead: number;
  readonly behind: number;
  /** Lines the worktree added and removed since it left the default branch (LBX-20). */
  readonly added: number;
  readonly removed: number;
  /** True when a status probe failed or timed out; the other fields are placeholders. */
  readonly unknown?: boolean;
}

export type InspectWorktreesResult =
  | { readonly ok: true; readonly defaultBranch: string; readonly worktrees: WorktreeStatus[] }
  | { readonly ok: false; readonly error: string };

export type WorktreeRemoveErrorCode =
  "dirty" | "not-found" | "is-main" | "locked" | "git-not-found" | "timed-out" | "unknown";

export type RemoveWorktreeResult =
  { readonly ok: true } | { readonly ok: false; readonly error: WorktreeRemoveErrorCode };

export interface BranchInfo {
  readonly name: string;
  readonly hasWorktree: boolean;
}

export type ListBranchesResult =
  | { readonly ok: true; readonly defaultBranch: string; readonly branches: BranchInfo[] }
  | { readonly ok: false; readonly error: string };

export function inspectWorktrees({
  repoPath,
}: {
  repoPath: string;
}): Promise<InspectWorktreesResult> {
  return invoke<InspectWorktreesResult>("worktree_inspect", { repoPath });
}

/** Removal never forces: a dirty worktree comes back as `dirty`. */
export function removeWorktree({
  repoPath,
  path,
}: {
  repoPath: string;
  path: string;
}): Promise<RemoveWorktreeResult> {
  return invoke<RemoveWorktreeResult>("worktree_remove", { repoPath, path });
}

export function listBranches({ repoPath }: { repoPath: string }): Promise<ListBranchesResult> {
  return invoke<ListBranchesResult>("worktree_branches", { repoPath });
}
