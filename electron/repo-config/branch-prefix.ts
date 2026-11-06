/**
 * Whether a configured branch prefix is safe to put in front of a branch name.
 *
 * `git check-ref-format` takes no `--`, so the guards are: argv only (no
 * shell), a leading `-` refused here, and the stdout of `--branch` compared with
 * the input, because `--branch` expands `@{-N}` into a different name.
 */
import { execFile } from "node:child_process";

const CHECK_TIMEOUT_MS = 10_000;
const MAX_PREFIX_LENGTH = 200;
/** Stands in for the branch name; any valid name proves the prefix leaves a valid ref. */
const PROBE = "probe";

export type BranchPrefixCheck =
  { readonly ok: true } | { readonly ok: false; readonly reason: string };

/** Runs `git check-ref-format --branch <name>`; resolves its stdout, rejects on a non-zero exit. */
export type RefFormatRunner = (name: string) => Promise<string>;

const runGitRefFormat: RefFormatRunner = (name) =>
  new Promise((resolve, reject) => {
    execFile(
      "git",
      ["check-ref-format", "--branch", name],
      { timeout: CHECK_TIMEOUT_MS, windowsHide: true },
      (error, stdout) => (error ? reject(error) : resolve(stdout)),
    );
  });

export async function checkBranchPrefix(
  prefix: unknown,
  run: RefFormatRunner = runGitRefFormat,
): Promise<BranchPrefixCheck> {
  if (typeof prefix !== "string") return { ok: false, reason: "branchPrefix must be a string" };
  if (prefix === "") return { ok: true };
  if (prefix.length > MAX_PREFIX_LENGTH) return { ok: false, reason: "branchPrefix is too long" };
  if (prefix.startsWith("-")) return { ok: false, reason: "branchPrefix cannot start with -" };
  if (prefix.includes("\0") || /\s/.test(prefix)) {
    return { ok: false, reason: "branchPrefix cannot contain whitespace" };
  }
  const probe = `${prefix}${PROBE}`;
  try {
    const out = await run(probe);
    if (out.trim() !== probe) return { ok: false, reason: "branchPrefix is not a plain ref name" };
    return { ok: true };
  } catch {
    return { ok: false, reason: "branchPrefix is not a valid branch name part" };
  }
}
