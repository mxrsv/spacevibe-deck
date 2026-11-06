/**
 * Worktree manager host side for the launcher bar: inspect, remove, and list
 * branches. `worktree.ts` next door only creates worktrees.
 *
 * Every git call is `execFile` with an argv array, never shell text. Removal
 * never passes `--force` and never touches the branch; a timed-out command is
 * reported and left alone, because a timeout is not a rollback.
 */
import { execFile, type ExecException } from "node:child_process";
import { realpath } from "node:fs/promises";
import path from "node:path";
import { parseWorktreePorcelain, type WorktreeEntry } from "../worktrees";

const GIT_LIST_TIMEOUT_MS = 10_000;
const GIT_REMOVE_TIMEOUT_MS = 60_000;
/** One worktree's status/merge/count probes each get this long, so a slow checkout cannot stall the call. */
const GIT_PROBE_TIMEOUT_MS = 5_000;
const GIT_MAX_BUFFER = 4 * 1024 * 1024;

export interface WorktreeStatus {
  readonly path: string;
  readonly branch: string | null;
  readonly isMain: boolean;
  readonly dirtyCount: number;
  readonly merged: boolean;
  readonly ahead: number;
  readonly behind: number;
  /**
   * The worktree's own change in lines (LBX-20): its tree, committed or not, against the point
   * where it left the default branch. Untracked files are not counted; `dirtyCount` covers them.
   */
  readonly added: number;
  readonly removed: number;
  /** True when a probe failed or timed out: the other fields are placeholders, not facts. */
  readonly unknown?: boolean;
}

export type WorktreeInspectResult =
  | { readonly ok: true; readonly defaultBranch: string; readonly worktrees: WorktreeStatus[] }
  | { readonly ok: false; readonly error: string };

export type WorktreeRemoveErrorCode =
  "dirty" | "not-found" | "is-main" | "locked" | "git-not-found" | "timed-out" | "unknown";

export type WorktreeRemoveResult =
  { readonly ok: true } | { readonly ok: false; readonly error: WorktreeRemoveErrorCode };

export interface BranchInfo {
  readonly name: string;
  readonly hasWorktree: boolean;
}

export type WorktreeBranchesResult =
  | { readonly ok: true; readonly defaultBranch: string; readonly branches: BranchInfo[] }
  | { readonly ok: false; readonly error: string };

interface GitRun {
  readonly error: ExecException | null;
  readonly stdout: string;
  readonly stderr: string;
}

function git(cwd: string, args: readonly string[], timeout: number): Promise<GitRun> {
  return new Promise((resolve) => {
    execFile(
      "git",
      ["-C", cwd, ...args],
      {
        encoding: "utf8",
        timeout,
        maxBuffer: GIT_MAX_BUFFER,
        windowsHide: true,
        // Error classification must not depend on the user's Git locale.
        env: { ...process.env, LC_ALL: "C", LANG: "C", GIT_TERMINAL_PROMPT: "0" },
      },
      (error, stdout, stderr) => resolve({ error, stdout, stderr }),
    );
  });
}

function validPath(value: unknown): value is string {
  return typeof value === "string" && path.isAbsolute(value) && !value.includes("\0");
}

async function ok(cwd: string, args: readonly string[], timeout: number): Promise<boolean> {
  return !(await git(cwd, args, timeout)).error;
}

/** origin/HEAD, else main, else master, else the main checkout's current branch. */
async function resolveDefaultBranch(repoPath: string, mainBranch: string | null): Promise<string> {
  const head = await git(
    repoPath,
    ["symbolic-ref", "--short", "refs/remotes/origin/HEAD"],
    GIT_LIST_TIMEOUT_MS,
  );
  const fromOrigin = head.error ? "" : head.stdout.trim().replace(/^origin\//, "");
  if (fromOrigin) return fromOrigin;
  for (const name of ["main", "master"]) {
    if (
      await ok(
        repoPath,
        ["show-ref", "--verify", "--quiet", `refs/heads/${name}`],
        GIT_LIST_TIMEOUT_MS,
      )
    ) {
      return name;
    }
  }
  return mainBranch ?? "main";
}

/** The ref to compare against: the local default branch, else its origin copy. */
async function resolveCompareRef(repoPath: string, defaultBranch: string): Promise<string> {
  for (const ref of [`refs/heads/${defaultBranch}`, `refs/remotes/origin/${defaultBranch}`]) {
    if (await ok(repoPath, ["show-ref", "--verify", "--quiet", ref], GIT_LIST_TIMEOUT_MS))
      return ref;
  }
  return defaultBranch;
}

async function listWorktrees(
  repoPath: string,
): Promise<{ entries: readonly WorktreeEntry[] } | { error: string }> {
  const run = await git(repoPath, ["worktree", "list", "--porcelain"], GIT_LIST_TIMEOUT_MS);
  if (run.error) return { error: run.stderr.trim() || run.error.message };
  return { entries: parseWorktreePorcelain(run.stdout) };
}

async function inspectOne(
  entry: WorktreeEntry,
  isMain: boolean,
  compareRef: string,
): Promise<WorktreeStatus> {
  // A failing probe marks the row `unknown` instead of failing the call: a vanished directory
  // must not hide the others, and must never read as clean either.
  const status = await git(entry.path, ["status", "--porcelain"], GIT_PROBE_TIMEOUT_MS);
  const dirtyCount = status.error ? 0 : status.stdout.split("\n").filter((l) => l !== "").length;
  // `--is-ancestor` exits 1 for "not an ancestor"; any other failure is a failed probe.
  const ancestry = isMain
    ? null
    : await git(
        entry.path,
        ["merge-base", "--is-ancestor", "HEAD", compareRef],
        GIT_PROBE_TIMEOUT_MS,
      );
  const mergeProbeFailed =
    ancestry !== null &&
    ancestry.error !== null &&
    (ancestry.error.killed || ancestry.error.code !== 1);
  const merged = ancestry !== null && ancestry.error === null;
  const [counts, diff] = await Promise.all([
    git(
      entry.path,
      ["rev-list", "--left-right", "--count", `${compareRef}...HEAD`],
      GIT_PROBE_TIMEOUT_MS,
    ),
    // `--merge-base` (git 2.30+) diffs the working tree against where HEAD left the default
    // branch, so the count is this worktree's own work, not what the default branch gained since.
    git(entry.path, ["diff", "--shortstat", "--merge-base", compareRef], GIT_PROBE_TIMEOUT_MS),
  ]);
  const [behind, ahead] = counts.error
    ? [0, 0]
    : counts.stdout
        .trim()
        .split(/\s+/)
        .map((n) => Number.parseInt(n, 10) || 0);
  // The line count is extra detail: a failed diff shows no count rather than marking the row.
  const lines = diff.error ? { added: 0, removed: 0 } : parseShortstat(diff.stdout);
  const base = {
    path: entry.path,
    branch: entry.branch,
    isMain,
    ahead: ahead ?? 0,
    behind: behind ?? 0,
    ...lines,
  };
  if (status.error || mergeProbeFailed) {
    return {
      ...base,
      dirtyCount: 0,
      merged: false,
      ahead: 0,
      behind: 0,
      added: 0,
      removed: 0,
      unknown: true,
    };
  }
  return { ...base, dirtyCount, merged };
}

/** `git diff --shortstat` under `LC_ALL=C`: "N files changed, X insertions(+), Y deletions(-)". */
export function parseShortstat(text: string): { added: number; removed: number } {
  const added = /(\d+) insertions?\(\+\)/.exec(text);
  const removed = /(\d+) deletions?\(-\)/.exec(text);
  return {
    added: added === null ? 0 : Number.parseInt(added[1], 10),
    removed: removed === null ? 0 : Number.parseInt(removed[1], 10),
  };
}

export async function inspectWorktrees(repoPath: string): Promise<WorktreeInspectResult> {
  if (!validPath(repoPath)) return { ok: false, error: "invalid-path" };
  try {
    const listed = await listWorktrees(repoPath);
    if ("error" in listed) return { ok: false, error: listed.error };
    const defaultBranch = await resolveDefaultBranch(repoPath, listed.entries[0]?.branch ?? null);
    const compareRef = await resolveCompareRef(repoPath, defaultBranch);
    const worktrees = await Promise.all(
      listed.entries.map((entry, index) => inspectOne(entry, index === 0, compareRef)),
    );
    return { ok: true, defaultBranch, worktrees };
  } catch (error) {
    console.error("worktree_inspect: unexpected failure", error);
    return { ok: false, error: "unknown" };
  }
}

export async function listBranches(repoPath: string): Promise<WorktreeBranchesResult> {
  if (!validPath(repoPath)) return { ok: false, error: "invalid-path" };
  try {
    const listed = await listWorktrees(repoPath);
    if ("error" in listed) return { ok: false, error: listed.error };
    const refs = await git(
      repoPath,
      ["for-each-ref", "--format=%(refname:short)", "refs/heads"],
      GIT_LIST_TIMEOUT_MS,
    );
    if (refs.error) return { ok: false, error: refs.stderr.trim() || refs.error.message };
    const checkedOut = new Set(listed.entries.map((e) => e.branch).filter((b) => b !== null));
    const defaultBranch = await resolveDefaultBranch(repoPath, listed.entries[0]?.branch ?? null);
    const branches = refs.stdout
      .split("\n")
      .filter((name) => name !== "")
      .map((name) => ({ name, hasWorktree: checkedOut.has(name) }));
    return { ok: true, defaultBranch, branches };
  } catch (error) {
    console.error("worktree_branches: unexpected failure", error);
    return { ok: false, error: "unknown" };
  }
}

async function canonical(p: string): Promise<string> {
  try {
    return await realpath(p);
  } catch {
    return path.resolve(p);
  }
}

function classifyRemove(error: ExecException, stderr: string): WorktreeRemoveErrorCode {
  if (error.code === "ENOENT") return "git-not-found";
  if (error.killed) return "timed-out";
  if (/contains modified or untracked files/i.test(stderr)) return "dirty";
  if (/locked/i.test(stderr)) return "locked";
  if (/is not a working tree|is not a registered|no such file or directory/i.test(stderr)) {
    return "not-found";
  }
  return "unknown";
}

/** Never `--force`, never deletes the branch, never retries or cleans up after a timeout. */
export async function removeWorktree(params: {
  readonly repoPath: string;
  readonly path: string;
}): Promise<WorktreeRemoveResult> {
  const { repoPath, path: target } = params;
  if (!validPath(repoPath) || !validPath(target)) return { ok: false, error: "not-found" };
  try {
    const listed = await listWorktrees(repoPath);
    if ("error" in listed) return { ok: false, error: "unknown" };
    const wanted = await canonical(target);
    const resolved = await Promise.all(listed.entries.map((e) => canonical(e.path)));
    const index = resolved.indexOf(wanted);
    if (index === -1) return { ok: false, error: "not-found" };
    if (index === 0) return { ok: false, error: "is-main" };
    const run = await git(
      repoPath,
      ["worktree", "remove", listed.entries[index]!.path],
      GIT_REMOVE_TIMEOUT_MS,
    );
    if (!run.error) return { ok: true };
    console.error("worktree_remove failed:", run.stderr || run.error.message);
    return { ok: false, error: classifyRemove(run.error, run.stderr) };
  } catch (error) {
    console.error("worktree_remove: unexpected failure", error);
    return { ok: false, error: "unknown" };
  }
}
