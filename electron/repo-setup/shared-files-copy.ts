/**
 * Copies the files a repo lists under `sharedFiles` (usually untracked `.env*`) from the
 * main checkout into a new worktree.
 *
 * The patterns are repo-controlled input. Every match is resolved through the path guard,
 * so `../x`, an absolute path, or a symlink that leaves the root is refused and reported;
 * nothing is overwritten; and a copy the worktree's git would not ignore is flagged,
 * because a copied secret that git sees as untracked is one `git add .` from a commit.
 */
import fs from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";
import { isInside, resolveInsideRoot } from "../fs/path-guard";
import { sharedIgnoreClassifier, type IgnoreClassifier } from "../git/ignore-classifier";

export interface CopyReport {
  readonly copied: readonly string[];
  /** Already present in the worktree (tracked, or copied earlier); left alone. */
  readonly existing: readonly string[];
  readonly refused: readonly { readonly pattern: string; readonly reason: string }[];
  /** Copied files the worktree's git does not ignore. */
  readonly notIgnored: readonly string[];
}

/** A repo's own list must not turn a new worktree into a copy of the disk (a match-everything glob). */
export const MAX_PATTERNS = 64;
export const MAX_MATCHES = 500;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
const SKIPPED_DIRECTORIES = new Set([".git", "node_modules"]);

/** The nearest ancestor of `directory` that exists, so confinement is checked before any mkdir. */
async function nearestExisting(directory: string): Promise<string> {
  let current = directory;
  for (;;) {
    try {
      await fs.lstat(current);
      return current;
    } catch {
      const parent = path.dirname(current);
      if (parent === current) return current;
      current = parent;
    }
  }
}

export const EMPTY_COPY_REPORT: CopyReport = {
  copied: [],
  existing: [],
  refused: [],
  notIgnored: [],
};

function patternProblem(pattern: string): string | null {
  if (pattern.trim() === "" || pattern.includes("\0")) return "empty or invalid pattern";
  if (path.isAbsolute(pattern) || /^[A-Za-z]:/.test(pattern))
    return "absolute paths are not allowed";
  const segments = pattern.split(/[\\/]/);
  if (segments.includes("..")) return "paths outside the repository are not allowed";
  if (segments[0] === ".git") return ".git is never copied";
  return null;
}

export async function copySharedFiles(input: {
  root: string;
  worktree: string;
  patterns: readonly string[];
  classifier?: IgnoreClassifier;
}): Promise<CopyReport> {
  const { root, worktree, patterns } = input;
  const copied: string[] = [];
  const existing: string[] = [];
  const refused: { pattern: string; reason: string }[] = [];

  for (const [index, pattern] of patterns.entries()) {
    if (index >= MAX_PATTERNS) {
      refused.push({ pattern, reason: `only the first ${MAX_PATTERNS} entries are used` });
      continue;
    }
    const problem = patternProblem(pattern);
    if (problem !== null) {
      refused.push({ pattern, reason: problem });
      continue;
    }
    const matches: string[] = [];
    for await (const match of fs.glob(pattern, {
      cwd: root,
      exclude: (name) => SKIPPED_DIRECTORIES.has(name),
    })) {
      matches.push(match);
      if (matches.length > MAX_MATCHES) break;
    }
    if (matches.length > MAX_MATCHES) {
      refused.push({ pattern, reason: `matches more than ${MAX_MATCHES} files` });
      continue;
    }
    for (const relative of matches.sort()) {
      const source = resolveInsideRoot(root, path.join(root, relative));
      if (source === null) {
        refused.push({ pattern: relative, reason: "resolves outside the repository" });
        continue;
      }
      let size: number;
      try {
        const info = await fs.stat(source);
        if (!info.isFile()) continue;
        size = info.size;
      } catch {
        refused.push({ pattern: relative, reason: "could not be read" });
        continue;
      }
      if (size > MAX_FILE_BYTES) {
        refused.push({ pattern: relative, reason: "is larger than 5 MB" });
        continue;
      }
      const destination = path.join(worktree, relative);
      if (!isInside(worktree, destination)) {
        refused.push({ pattern: relative, reason: "resolves outside the worktree" });
        continue;
      }
      // Checked BEFORE mkdir: a tracked symlink in the worktree must not let `mkdir -p` build
      // directories outside it.
      if (resolveInsideRoot(worktree, await nearestExisting(path.dirname(destination))) === null) {
        refused.push({ pattern: relative, reason: "resolves outside the worktree" });
        continue;
      }
      await fs.mkdir(path.dirname(destination), { recursive: true });
      if (resolveInsideRoot(worktree, path.dirname(destination)) === null) {
        refused.push({ pattern: relative, reason: "resolves outside the worktree" });
        continue;
      }
      try {
        await fs.copyFile(source, destination, constants.COPYFILE_EXCL);
        copied.push(relative);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "EEXIST") existing.push(relative);
        else refused.push({ pattern: relative, reason: "could not be copied" });
      }
    }
  }

  let notIgnored: string[] = [];
  if (copied.length > 0) {
    const answer = await (input.classifier ?? sharedIgnoreClassifier()).classify(
      worktree,
      worktree,
      copied,
    );
    // An answer git cannot give counts as "not confirmed ignored": warn rather than stay quiet.
    notIgnored =
      answer.kind === "classified"
        ? copied.filter((file) => !answer.ignored.has(file))
        : [...copied];
  }
  return { copied, existing, refused, notIgnored };
}
