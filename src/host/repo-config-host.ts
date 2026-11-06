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
