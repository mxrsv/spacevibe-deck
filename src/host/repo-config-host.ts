/**
 * Per-repo `.deck/config.json` facade (`repoConfig` switch). Flat payloads per R6.
 * Main owns validation, merging and the switch; this file only names the calls.
 */
import { invoke } from "./bridge";

export type RepoConfigKey = "setup" | "sharedFiles" | "branchPrefix";
export type RepoConfigSource = "shared" | "local";

export interface RepoConfigSnapshot {
  readonly shared: Readonly<Record<string, unknown>> | null;
  readonly local: Readonly<Record<string, unknown>> | null;
  /** Null when a file could not be read whole: nothing runs from it. */
  readonly effective: {
    readonly setup: readonly string[];
    readonly sharedFiles: readonly string[];
    readonly branchPrefix: string;
  } | null;
  readonly origin: Readonly<Partial<Record<RepoConfigKey, RepoConfigSource>>>;
  readonly errors: readonly { readonly source: RepoConfigSource; readonly message: string }[];
}

export interface RepoConfigPatch {
  readonly setup?: readonly string[];
  readonly sharedFiles?: readonly string[];
  readonly branchPrefix?: string;
}

export function readRepoConfig(repoPath: string): Promise<RepoConfigSnapshot> {
  return invoke<RepoConfigSnapshot>("repo_config_read", { repoPath });
}

export function writeRepoConfig(
  repoPath: string,
  { setup, sharedFiles, branchPrefix }: RepoConfigPatch,
): Promise<RepoConfigSnapshot> {
  return invoke<RepoConfigSnapshot>("repo_config_write", {
    repoPath,
    setup,
    sharedFiles,
    branchPrefix,
  });
}

export interface CopyReport {
  readonly copied: readonly string[];
  readonly existing: readonly string[];
  readonly refused: readonly { readonly pattern: string; readonly reason: string }[];
  readonly notIgnored: readonly string[];
}

export type RepoSetupPrepared =
  | { readonly kind: "none" | "unsupported-platform"; readonly copy: CopyReport }
  | {
      readonly kind: "invalid";
      readonly errors: RepoConfigSnapshot["errors"];
      readonly copy: CopyReport;
    }
  | {
      readonly kind: "needs-trust";
      readonly runId: string;
      readonly root: string;
      readonly commands: readonly string[];
      readonly source: "shared" | "local" | "imported";
      readonly copy: CopyReport;
    }
  | { readonly kind: "ready"; readonly runId: string; readonly copy: CopyReport };

export interface RepoSetupOutcome {
  readonly state: "running" | "ok" | "failed" | "denied";
  readonly exitCode?: number;
  readonly at: number;
}

/** Copies the shared files and answers what setup needs; runs nothing. */
export function prepareRepoSetup(args: {
  repoPath: string;
  worktreePath: string;
  copyShared: boolean;
}): Promise<RepoSetupPrepared> {
  const { repoPath, worktreePath, copyShared } = args;
  return invoke<RepoSetupPrepared>("repo_setup_prepare", { repoPath, worktreePath, copyShared });
}

/** Names a run main issued; the commands never travel back. */
export function decideRepoSetup(
  runId: string,
  allow: boolean,
): Promise<{ ok: true; persisted: boolean } | { ok: false }> {
  return invoke("repo_setup_decide", { runId, allow });
}

export function repoSetupOutcomes(): Promise<Record<string, RepoSetupOutcome>> {
  return invoke<Record<string, RepoSetupOutcome>>("repo_setup_outcomes");
}
