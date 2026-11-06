/**
 * Writes the shared `.deck/config.json` from the Projects page.
 *
 * Only the three slice-1 keys change; every other key, and the key order, stays as
 * the repo wrote it. A file that cannot be parsed is never overwritten, because
 * rewriting it would destroy whatever the owner was in the middle of editing. The
 * local file is never touched.
 */
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { resolveInsideRoot, resolveRoot } from "../fs/path-guard";
import { writeTextFile } from "../fs/write";
import { checkBranchPrefix, type RefFormatRunner } from "./branch-prefix";
import { CONFIG_DIR, SHARED_FILE, loadConfigFile } from "./repo-config-file";

const GIT_TIMEOUT_MS = 10_000;
const LOCAL_IGNORE = "config.local.json\n";

export interface RepoConfigPatch {
  readonly setup?: unknown;
  readonly sharedFiles?: unknown;
  readonly branchPrefix?: unknown;
}

export type GitToplevel = (repoPath: string) => Promise<string | null>;

const gitToplevel: GitToplevel = (repoPath) =>
  new Promise((resolve) => {
    execFile(
      "git",
      ["-C", repoPath, "rev-parse", "--show-toplevel"],
      { timeout: GIT_TIMEOUT_MS, windowsHide: true },
      (error, stdout) => resolve(error ? null : stdout.trim()),
    );
  });

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

export interface WriteDeps {
  readonly toplevel?: GitToplevel;
  readonly refFormat?: RefFormatRunner;
}

export async function writeRepoConfig(
  repoPath: string,
  patch: RepoConfigPatch,
  deps: WriteDeps = {},
): Promise<void> {
  const root = resolveRoot(repoPath);
  if (root === null) throw new Error("Not a usable repository path");
  const top = await (deps.toplevel ?? gitToplevel)(root);
  const canonicalTop = top === null ? null : resolveRoot(top);
  if (canonicalTop === null || canonicalTop !== root) {
    throw new Error("Project settings can only be saved at the top of a git repository");
  }

  const update: Record<string, unknown> = {};
  for (const key of ["setup", "sharedFiles"] as const) {
    if (patch[key] === undefined) continue;
    if (!isStringList(patch[key])) throw new Error(`${key} must be a list of strings`);
    update[key] = patch[key];
  }
  if (patch.branchPrefix !== undefined) {
    const check = await checkBranchPrefix(patch.branchPrefix, deps.refFormat);
    if (!check.ok) throw new Error(check.reason);
    update.branchPrefix = patch.branchPrefix;
  }

  const dir = path.join(root, CONFIG_DIR);
  const dirExists = await fs.lstat(dir).then(
    () => true,
    () => false,
  );
  if (dirExists && resolveInsideRoot(root, dir) === null) {
    throw new Error(".deck resolves outside the repository");
  }
  const current = await loadConfigFile(root, SHARED_FILE);
  if (current.error !== null) throw new Error(`Not saved: ${current.error}`);

  if (!dirExists) await fs.mkdir(dir);
  // Keep the machine-local file out of commits. Never overwrites a .gitignore the repo has.
  await fs.writeFile(path.join(dir, ".gitignore"), LOCAL_IGNORE, { flag: "wx" }).catch(() => {});
  const next = { ...current.data, ...update };
  await writeTextFile(
    root,
    path.join(dir, SHARED_FILE),
    `${JSON.stringify(next, null, 2)}\n`,
    "lf",
  );
}
