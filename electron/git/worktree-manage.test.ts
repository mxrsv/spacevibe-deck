import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { inspectWorktrees, listBranches, parseShortstat, removeWorktree } from "./worktree-manage";

// Real git against temp repos: the behaviour under test is git's own refusals.
let root: string;
let repo: string;

function git(cwd: string, ...args: string[]): string {
  return execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8" });
}

function initRepo(initialBranch: string): void {
  git(repo, "init", "-q", "-b", initialBranch);
  git(repo, "config", "user.email", "t@example.com");
  git(repo, "config", "user.name", "T");
  git(repo, "config", "commit.gpgsign", "false");
  writeFileSync(path.join(repo, "a.txt"), "a");
  git(repo, "add", "a.txt");
  git(repo, "commit", "-q", "-m", "init");
}

beforeEach(() => {
  root = realpathSync(mkdtempSync(path.join(tmpdir(), "deck-wt-manage-")));
  repo = path.join(root, "repo");
  execFileSync("mkdir", [repo]);
  initRepo("main");
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

function addWt(branch: string): string {
  const dest = path.join(root, branch);
  git(repo, "worktree", "add", "-q", dest, "-b", branch);
  return dest;
}

describe("inspectWorktrees", () => {
  it("reports a clean merged worktree and a dirty one", async () => {
    const clean = addWt("clean");
    const dirty = addWt("dirty");
    writeFileSync(path.join(dirty, "new.txt"), "x");
    writeFileSync(path.join(dirty, "a.txt"), "changed");
    const result = await inspectWorktrees(repo);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.defaultBranch).toBe("main");
    const by = Object.fromEntries(result.worktrees.map((w) => [w.branch, w]));
    expect(by.main).toMatchObject({ isMain: true, merged: false, dirtyCount: 0 });
    expect(by.clean).toMatchObject({
      path: clean,
      isMain: false,
      dirtyCount: 0,
      merged: true,
      ahead: 0,
      behind: 0,
    });
    expect(by.dirty).toMatchObject({ dirtyCount: 2, merged: true });
  });

  it("counts ahead and behind and marks unmerged work", async () => {
    const wt = addWt("feat");
    writeFileSync(path.join(wt, "f.txt"), "f");
    git(wt, "add", "f.txt");
    git(wt, "commit", "-q", "-m", "f");
    writeFileSync(path.join(repo, "m.txt"), "m");
    git(repo, "add", "m.txt");
    git(repo, "commit", "-q", "-m", "m");
    const result = await inspectWorktrees(repo);
    if (!result.ok) throw new Error(result.error);
    const feat = result.worktrees.find((w) => w.branch === "feat");
    expect(feat).toMatchObject({ merged: false, ahead: 1, behind: 1 });
  });

  // LBX-20: the worktree's own lines, committed and uncommitted, not what main gained since.
  it("counts the lines a worktree added and removed since it left the default branch", async () => {
    writeFileSync(path.join(repo, "base.txt"), "one\ntwo\nthree\n");
    git(repo, "add", "base.txt");
    git(repo, "commit", "-q", "-m", "base");
    const wt = addWt("feat");
    writeFileSync(path.join(wt, "f.txt"), "a\nb\nc\nd\n");
    git(wt, "add", "f.txt");
    git(wt, "commit", "-q", "-m", "four lines");
    // Uncommitted: one line of base.txt removed, one added.
    writeFileSync(path.join(wt, "base.txt"), "one\nthree\nfour\n");
    // Main moves on: its new lines must not count against the worktree.
    writeFileSync(path.join(repo, "m.txt"), "m1\nm2\n");
    git(repo, "add", "m.txt");
    git(repo, "commit", "-q", "-m", "main moves");
    const result = await inspectWorktrees(repo);
    if (!result.ok) throw new Error(result.error);
    const feat = result.worktrees.find((w) => w.branch === "feat");
    expect(feat).toMatchObject({ added: 5, removed: 1, ahead: 1, behind: 1 });
    expect(result.worktrees.find((w) => w.branch === "main")).toMatchObject({
      added: 0,
      removed: 0,
    });
  });

  it("reads git's shortstat line, in either number", () => {
    expect(parseShortstat(" 2 files changed, 5 insertions(+), 1 deletion(-)\n")).toEqual({
      added: 5,
      removed: 1,
    });
    expect(parseShortstat(" 1 file changed, 1 insertion(+)\n")).toEqual({ added: 1, removed: 0 });
    expect(parseShortstat("")).toEqual({ added: 0, removed: 0 });
  });

  it("keeps the other rows when one worktree directory has vanished", async () => {
    const gone = addWt("gone");
    addWt("ok");
    rmSync(gone, { recursive: true });
    const result = await inspectWorktrees(repo);
    if (!result.ok) throw new Error(result.error);
    expect(result.worktrees.map((w) => w.branch).sort()).toEqual(["gone", "main", "ok"]);
    expect(result.worktrees.find((w) => w.branch === "gone")).toMatchObject({
      dirtyCount: 0,
      merged: false,
      unknown: true,
    });
    expect(result.worktrees.find((w) => w.branch === "ok")?.unknown).toBeUndefined();
  });

  it("falls back to master when main does not exist", async () => {
    rmSync(repo, { recursive: true });
    execFileSync("mkdir", [repo]);
    initRepo("master");
    const result = await inspectWorktrees(repo);
    expect(result).toMatchObject({ ok: true, defaultBranch: "master" });
  });

  it("falls back to the main checkout's branch when neither exists", async () => {
    rmSync(repo, { recursive: true });
    execFileSync("mkdir", [repo]);
    initRepo("trunk");
    const result = await inspectWorktrees(repo);
    expect(result).toMatchObject({ ok: true, defaultBranch: "trunk" });
  });

  it("reports an error for a non-repository", async () => {
    const result = await inspectWorktrees(root);
    expect(result.ok).toBe(false);
  });
});

describe("removeWorktree", () => {
  it("refuses a dirty worktree and leaves it on disk", async () => {
    const wt = addWt("dirty");
    writeFileSync(path.join(wt, "new.txt"), "x");
    expect(await removeWorktree({ repoPath: repo, path: wt })).toEqual({
      ok: false,
      error: "dirty",
    });
    expect(existsSync(path.join(wt, "new.txt"))).toBe(true);
  });

  it("refuses the main checkout", async () => {
    expect(await removeWorktree({ repoPath: repo, path: repo })).toEqual({
      ok: false,
      error: "is-main",
    });
    expect(existsSync(path.join(repo, "a.txt"))).toBe(true);
  });

  it("removes a clean worktree and keeps its branch", async () => {
    const wt = addWt("clean");
    expect(await removeWorktree({ repoPath: repo, path: wt })).toEqual({ ok: true });
    expect(existsSync(wt)).toBe(false);
    expect(git(repo, "branch", "--list", "clean")).toContain("clean");
  });

  it("reports a locked worktree and leaves it", async () => {
    const wt = addWt("locked");
    git(repo, "worktree", "lock", wt);
    expect(await removeWorktree({ repoPath: repo, path: wt })).toEqual({
      ok: false,
      error: "locked",
    });
    expect(existsSync(wt)).toBe(true);
  });

  it("reports an unknown path as not-found", async () => {
    expect(await removeWorktree({ repoPath: repo, path: path.join(root, "nope") })).toEqual({
      ok: false,
      error: "not-found",
    });
  });
});

describe("listBranches", () => {
  it("lists local branches with hasWorktree", async () => {
    addWt("wt");
    git(repo, "branch", "plain");
    const result = await listBranches(repo);
    if (!result.ok) throw new Error(result.error);
    expect(result.defaultBranch).toBe("main");
    expect(result.branches).toEqual(
      expect.arrayContaining([
        { name: "main", hasWorktree: true },
        { name: "wt", hasWorktree: true },
        { name: "plain", hasWorktree: false },
      ]),
    );
    expect(result.branches).toHaveLength(3);
  });
});
