import { useRef, useState } from "preact/hooks";
import type { WorktreeRemoveErrorCode } from "../host/worktree-host";
import { removalConfirm, type CleanupWorktree } from "./bar-cleanup";
import type { BarWorktreeHost } from "./use-bar-worktrees";

/** One short line per host error code; the row shows it and stays (LW-6). */
export function removeErrorMessage(code: WorktreeRemoveErrorCode): string {
  switch (code) {
    case "dirty":
      return "Git refused: it still has uncommitted files";
    case "not-found":
      return "Already gone: the list was out of date";
    case "is-main":
      return "The main checkout cannot be removed";
    case "locked":
      return "It is locked: unlock it with git first";
    case "git-not-found":
      return "Git was not found on this computer";
    case "timed-out":
      return "Git took too long. The worktree may be half removed: check it before anything else";
    default:
      return "Could not remove it";
  }
}

/** Why removal cannot start on this row, or null when it can. */
export function removalBlockReason(row: CleanupWorktree, activePath: string | null): string | null {
  if (row.isMain) return "The main checkout cannot be removed";
  if (row.path === activePath) return "The bar is aimed here: aim it elsewhere first";
  return null;
}

/**
 * What a strong confirm names. Git never removes a dirty checkout, so a dirty row says that git
 * will refuse; an unmerged but clean row is removed (its commits stay on the branch).
 */
export function confirmDetail(row: CleanupWorktree, defaultBranch: string): string | null {
  if (row.unknown === true) return "Status could not be read.";
  const parts: string[] = [];
  if (row.dirtyCount > 0) {
    parts.push(
      `Git will refuse while ${row.dirtyCount} ${row.dirtyCount === 1 ? "file is" : "files are"} uncommitted.`,
    );
  }
  if (!row.merged) parts.push(`Not merged into ${defaultBranch}`);
  return parts.length === 0 ? null : parts.join(" ");
}

export interface BulkOutcome {
  readonly removed: readonly string[];
  /** The first failure, where the run stopped; null when everything went. */
  readonly failed: { readonly path: string; readonly error: WorktreeRemoveErrorCode } | null;
}

type RemoveCall = (
  path: string,
) => Promise<{ ok: true } | { ok: false; error: WorktreeRemoveErrorCode }>;

/** Removes paths one at a time, in order, and stops at the first failure. Never parallel. */
export async function removeSequentially(
  paths: readonly string[],
  remove: RemoveCall,
): Promise<BulkOutcome> {
  const removed: string[] = [];
  for (const path of paths) {
    const result = await remove(path).catch(() => ({ ok: false, error: "unknown" }) as const);
    if (!result.ok) return { removed, failed: { path, error: result.error } };
    removed.push(path);
  }
  return { removed, failed: null };
}

const nameOf = (path: string, rows: readonly CleanupWorktree[]): string =>
  rows.find((row) => row.path === path)?.branch ?? path.split("/").filter(Boolean).pop() ?? path;

/** The line the bulk run leaves behind: how many went, and which one failed. */
export function bulkReport(
  outcome: BulkOutcome,
  total: number,
  rows: readonly CleanupWorktree[],
): string {
  const count = `Removed ${outcome.removed.length} of ${total}`;
  if (outcome.failed === null) return count;
  return `${count}. Stopped at ${nameOf(outcome.failed.path, rows)}: ${removeErrorMessage(outcome.failed.error)}`;
}

export interface BarWorktreeRemoval {
  /** The path whose inline confirm is open. */
  readonly confirming: string | null;
  /** The path being removed right now (or "bulk"). */
  readonly busy: string | null;
  /** A refusal or block shown on its row. */
  readonly messages: Readonly<Record<string, string>>;
  /** Paths git may have half removed: nothing is offered on them again. */
  readonly frozen: ReadonlySet<string>;
  readonly bulkOpen: boolean;
  readonly bulkNote: string | null;
  start(path: string): void;
  cancel(): void;
  confirm(): void;
  openBulk(): void;
  confirmBulk(): void;
  /** Closes whatever is open; true when something was. */
  dismiss(): boolean;
}

export interface BarWorktreeRemovalArgs {
  readonly host: BarWorktreeHost;
  readonly repoPath: string | null;
  readonly rows: readonly CleanupWorktree[];
  readonly activePath: string | null;
  /** Candidates of the bulk list, recomputed by the caller from the same rows. */
  readonly bulkPaths: readonly string[];
  /** Re-reads the bar's lists. */
  readonly reload: () => void;
  /** Told after a removal succeeded, so the rail can rescan. */
  readonly onRemoved?: () => void;
}

/** LW-6: the inline confirm, the refusal messages and the sequential bulk run. */
export function useBarWorktreeRemoval(args: BarWorktreeRemovalArgs): BarWorktreeRemoval {
  const { host, repoPath, rows, activePath } = args;
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [messages, setMessages] = useState<Readonly<Record<string, string>>>({});
  const [frozen, setFrozen] = useState<ReadonlySet<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkNote, setBulkNote] = useState<string | null>(null);
  const flying = useRef(false);

  const say = (path: string, text: string | null): void =>
    setMessages((now) => {
      const next = { ...now };
      if (text === null) delete next[path];
      else next[path] = text;
      return next;
    });

  const call: RemoveCall = async (path) => {
    if (repoPath === null || host.remove === undefined) return { ok: false, error: "unknown" };
    return host.remove(repoPath, path);
  };

  function start(path: string): void {
    if (flying.current) return;
    const row = rows.find((entry) => entry.path === path);
    if (row === undefined) return;
    if (frozen.has(path)) return;
    const block = removalBlockReason(row, activePath);
    if (block !== null) {
      say(path, block);
      return;
    }
    if (removalConfirm(row) === null) return;
    say(path, null);
    setBulkOpen(false);
    setConfirming(path);
  }

  function confirm(): void {
    const path = confirming;
    if (path === null || flying.current) return;
    flying.current = true;
    setBusy(path);
    void call(path)
      .catch((): { ok: false; error: WorktreeRemoveErrorCode } => ({ ok: false, error: "unknown" }))
      .then((result) => {
        flying.current = false;
        setBusy(null);
        setConfirming(null);
        if (result.ok) {
          args.reload();
          args.onRemoved?.();
          return;
        }
        say(path, removeErrorMessage(result.error));
        if (result.error === "timed-out") setFrozen((now) => new Set(now).add(path));
        if (result.error === "timed-out" || result.error === "not-found") args.reload();
      });
  }

  function confirmBulk(): void {
    if (!bulkOpen || flying.current || args.bulkPaths.length === 0) return;
    const paths = args.bulkPaths;
    flying.current = true;
    setBusy("bulk");
    void removeSequentially(paths, call).then((outcome) => {
      flying.current = false;
      setBusy(null);
      setBulkOpen(false);
      setBulkNote(bulkReport(outcome, paths.length, rows));
      if (outcome.failed?.error === "timed-out") {
        const stuck = outcome.failed.path;
        setFrozen((now) => new Set(now).add(stuck));
      }
      if (outcome.removed.length > 0) args.onRemoved?.();
      args.reload();
    });
  }

  return {
    confirming,
    busy,
    messages,
    frozen,
    bulkOpen,
    bulkNote,
    start,
    cancel: () => setConfirming(null),
    confirm,
    openBulk: () => {
      if (flying.current) return;
      setConfirming(null);
      setBulkNote(null);
      setBulkOpen(true);
    },
    confirmBulk,
    dismiss: () => {
      if (flying.current) return true;
      const open = confirming !== null || bulkOpen;
      setConfirming(null);
      setBulkOpen(false);
      return open;
    },
  };
}
