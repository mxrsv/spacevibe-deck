import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { lstat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { addWorktree } from "./worktree";

vi.mock("node:child_process", () => ({ execFile: vi.fn() }));
vi.mock("node:fs/promises", () => ({ lstat: vi.fn() }));

const execFileMock = vi.mocked(execFile);

/** Queues the next `execFile` call to resolve with this error/stderr pair. */
function mockNextRun(
  error: (Error & { code?: string | number }) | null,
  stderr = "",
  stdout = "",
): void {
  execFileMock.mockImplementationOnce((...args: unknown[]) => {
    const callback = args[args.length - 1] as (
      error: (Error & { code?: string }) | null,
      stdout: string,
      stderr: string,
    ) => void;
    callback(error as Error | null, stdout, stderr);
    return {} as ReturnType<typeof execFile>;
  });
}

describe("addWorktree", () => {
  afterEach(() => {
    execFileMock.mockReset();
    vi.mocked(lstat).mockReset();
  });

  it("resolves ok with the destination path on success", async () => {
    mockNextRun(null);
    const result = await addWorktree({
      repoPath: "/repo",
      branch: "feature/x",
      destPath: "/repo-worktrees/feature-x",
    });
    expect(result).toEqual({ ok: true, path: "/repo-worktrees/feature-x" });
  });

  it("runs `git -C <repoPath> worktree add -b <branch> -- <destPath>`", async () => {
    mockNextRun(null);
    await addWorktree({
      repoPath: "/repo",
      branch: "feature/x",
      destPath: "/repo-worktrees/feature-x",
    });
    expect(execFileMock).toHaveBeenCalledWith(
      "git",
      ["-C", "/repo", "worktree", "add", "-b", "feature/x", "--", "/repo-worktrees/feature-x"],
      expect.any(Object),
      expect.any(Function),
    );
  });

  it("ends options with `--` right before the destination in every shape", async () => {
    const addArgs = (): string[] => {
      const call = execFileMock.mock.calls.find(([, args]) => (args as string[]).includes("add"));
      return ((call?.[1] ?? []) as string[]).slice(2);
    };
    const succeedAll = () =>
      execFileMock.mockImplementation(((...args: unknown[]) => {
        (args[args.length - 1] as (e: null, o: string, s: string) => void)(null, "", "");
        return {} as ReturnType<typeof execFile>;
      }) as typeof execFile);
    const dest = "/repo-worktrees/-odd";
    succeedAll();
    await addWorktree({ repoPath: "/repo", branch: "b", destPath: dest });
    expect(addArgs()).toEqual(["worktree", "add", "-b", "b", "--", dest]);
    execFileMock.mockClear();
    await addWorktree({ repoPath: "/repo", branch: "b", destPath: dest, base: "main" });
    expect(addArgs().slice(0, 6)).toEqual(["worktree", "add", "-b", "b", "--", dest]);
    execFileMock.mockClear();
    await addWorktree({ repoPath: "/repo", branch: "b", destPath: dest, checkoutExisting: true });
    expect(addArgs()).toEqual(["worktree", "add", "--", dest, "b"]);
  });

  it("classifies 'not a git repository' as not-a-repository", async () => {
    mockNextRun(
      new Error("Command failed"),
      "fatal: not a git repository (or any of the parent directories): .git\n",
    );
    const result = await addWorktree({
      repoPath: "/not-a-repo",
      branch: "x",
      destPath: "/dest",
    });
    expect(result).toEqual({ ok: false, error: "not-a-repository" });
  });

  it("classifies an existing branch as branch-exists", async () => {
    mockNextRun(new Error("Command failed"), "fatal: a branch named 'feature' already exists\n");
    const result = await addWorktree({
      repoPath: "/repo",
      branch: "feature",
      destPath: "/dest",
    });
    expect(result).toEqual({ ok: false, error: "branch-exists" });
  });

  it("classifies an existing destination as destination-exists", async () => {
    mockNextRun(new Error("Command failed"), "fatal: '/dest' already exists\n");
    const result = await addWorktree({
      repoPath: "/repo",
      branch: "x",
      destPath: "/dest",
    });
    expect(result).toEqual({ ok: false, error: "destination-exists" });
  });

  it("classifies a missing git binary as git-not-found", async () => {
    const enoent = Object.assign(new Error("spawn git ENOENT"), {
      code: "ENOENT",
    });
    mockNextRun(enoent, "");
    const result = await addWorktree({
      repoPath: "/repo",
      branch: "x",
      destPath: "/dest",
    });
    expect(result).toEqual({ ok: false, error: "git-not-found" });
  });

  it("falls back to unknown for an unrecognized failure", async () => {
    mockNextRun(new Error("Command failed"), "fatal: something else entirely\n");
    const result = await addWorktree({
      repoPath: "/repo",
      branch: "x",
      destPath: "/dest",
    });
    expect(result).toEqual({ ok: false, error: "unknown" });
  });

  it("never leaks stderr text back to the caller", async () => {
    mockNextRun(
      new Error("Command failed"),
      "fatal: not a git repository (or any of the parent directories): .git\n",
    );
    const result = await addWorktree({
      repoPath: "/not-a-repo",
      branch: "x",
      destPath: "/dest",
    });
    expect(JSON.stringify(result)).not.toContain("fatal:");
  });

  it("allows a checkout to take up to one minute", async () => {
    mockNextRun(null);
    await addWorktree({ repoPath: "/repo", branch: "x", destPath: "/dest" });
    expect(execFileMock.mock.calls[0][2]).toMatchObject({ timeout: 60_000 });
  });

  it.each([
    ["fatal: 'bad name' is not a valid branch name", "invalid-branch"],
    ["fatal: cannot mkdir '/dest': Permission denied", "permission-denied"],
    ["fatal: invalid reference: HEAD", "no-commits"],
    ["fatal: not a valid object name: 'HEAD'", "no-commits"],
    ["fatal: cannot change to '/missing': No such file or directory", "repository-unavailable"],
    ["fatal: cannot create directory: No space left on device", "disk-full"],
  ])("classifies %s", async (stderr, code) => {
    mockNextRun(new Error("Command failed"), stderr);
    expect(await addWorktree({ repoPath: "/repo", branch: "x", destPath: "/dest" })).toEqual({
      ok: false,
      error: code,
    });
  });

  it("reports a timeout only after confirming that no branch, directory or registration remains", async () => {
    mockNextRun(Object.assign(new Error("timed out"), { killed: true, signal: "SIGTERM" }));
    mockNextRun(null); // no matching branch
    mockNextRun(null, "", "worktree /repo\0HEAD abc\0branch refs/heads/main\0\0");
    vi.mocked(lstat).mockRejectedValueOnce(Object.assign(new Error("missing"), { code: "ENOENT" }));
    expect(await addWorktree({ repoPath: "/repo", branch: "x", destPath: "/dest" })).toEqual({
      ok: false,
      error: "timed-out",
    });
    expect(execFileMock).toHaveBeenCalledTimes(3);
    expect(lstat).toHaveBeenCalledWith(path.resolve("/dest"));
  });

  it.each(["branch", "directory", "registration"])(
    "reports timeout leftovers: %s",
    async (leftover) => {
      mockNextRun(Object.assign(new Error("timed out"), { killed: true }));
      mockNextRun(null, "", leftover === "branch" ? "refs/heads/x\n" : "");
      mockNextRun(
        null,
        "",
        leftover === "registration" ? "worktree /dest\0HEAD abc\0branch refs/heads/x\0\0" : "",
      );
      if (leftover === "directory") {
        vi.mocked(lstat).mockResolvedValueOnce({} as Awaited<ReturnType<typeof lstat>>);
      } else {
        vi.mocked(lstat).mockRejectedValueOnce(
          Object.assign(new Error("missing"), { code: "ENOENT" }),
        );
      }
      expect(await addWorktree({ repoPath: "/repo", branch: "x", destPath: "/dest" })).toEqual({
        ok: false,
        error: "incomplete-worktree",
      });
      expect(execFileMock).toHaveBeenCalledTimes(3); // inspection only, no cleanup or retry
    },
  );

  it("does not recommend retrying when timeout inspection fails", async () => {
    mockNextRun(Object.assign(new Error("timed out"), { killed: true }));
    mockNextRun(new Error("cannot inspect refs"));
    mockNextRun(null);
    vi.mocked(lstat).mockRejectedValueOnce(Object.assign(new Error("missing"), { code: "ENOENT" }));
    expect(await addWorktree({ repoPath: "/repo", branch: "x", destPath: "/dest" })).toEqual({
      ok: false,
      error: "recovery-check-failed",
    });
  });
});

describe("worktree input and recovery guards", () => {
  afterEach(() => {
    execFileMock.mockReset();
    vi.mocked(lstat).mockReset();
  });

  it.each(["worktree-list", "destination-access"])(
    "fails closed when %s cannot be inspected",
    async (probe) => {
      mockNextRun(Object.assign(new Error("timed out"), { killed: true }));
      mockNextRun(null);
      mockNextRun(probe === "worktree-list" ? new Error("cannot list worktrees") : null);
      vi.mocked(lstat).mockRejectedValueOnce(
        Object.assign(new Error("cannot inspect"), {
          code: probe === "destination-access" ? "EACCES" : "ENOENT",
        }),
      );
      expect(await addWorktree({ repoPath: "/repo", branch: "x", destPath: "/dest" })).toEqual({
        ok: false,
        error: "recovery-check-failed",
      });
    },
  );

  it.each([
    [{ repoPath: "relative" }, "invalid-path"],
    [{ destPath: "relative" }, "invalid-path"],
    [{ repoPath: "/repo\0" }, "invalid-path"],
    [{ destPath: "/dest\0" }, "invalid-path"],
    [{ branch: " " }, "invalid-branch"],
    [{ branch: "-B" }, "invalid-branch"],
    [{ branch: "x\0" }, "invalid-branch"],
  ])("rejects invalid inputs before running Git: %j", async (input, error) => {
    expect(
      await addWorktree({ repoPath: "/repo", branch: "x", destPath: "/dest", ...input }),
    ).toEqual({ ok: false, error });
    expect(execFileMock).not.toHaveBeenCalled();
  });
});

describe("addWorktree with real Git", () => {
  let scratch: string;
  let repoPath: string;
  const fs = () => vi.importActual<typeof import("node:fs/promises")>("node:fs/promises");
  const child = () => vi.importActual<typeof import("node:child_process")>("node:child_process");

  async function git(...args: string[]): Promise<string> {
    const { execFileSync } = await child();
    return execFileSync("git", ["-C", repoPath, ...args], { encoding: "utf8" });
  }

  beforeEach(async () => {
    const realFs = await fs();
    scratch = await realFs.mkdtemp(path.join(tmpdir(), "deck-worktree-test-"));
    repoPath = path.join(scratch, "repo");
    await realFs.mkdir(repoPath);
    await realFs.mkdir(path.join(scratch, "hooks"));
    const { execFile: realExecFile } = await child();
    execFileMock.mockImplementation(realExecFile);
    vi.mocked(lstat).mockImplementation(realFs.lstat);
    await git("init", "-q");
    await git("config", "core.hooksPath", path.join(scratch, "hooks"));
    await git(
      "-c",
      "user.name=Deck test",
      "-c",
      "user.email=deck@example.invalid",
      "-c",
      "commit.gpgsign=false",
      "commit",
      "--allow-empty",
      "-qm",
      "Initial",
    );
  });

  afterEach(async () => {
    execFileMock.mockReset();
    vi.mocked(lstat).mockReset();
    if (scratch) await (await fs()).rm(scratch, { recursive: true, force: true });
  });

  it("creates a real checkout and refuses to overwrite its branch on retry", async () => {
    const destPath = path.join(scratch, "checkout with spaces");
    const params = { repoPath, branch: "feature/task", destPath };
    expect(await addWorktree(params)).toEqual({ ok: true, path: destPath });
    const realFs = await fs();
    await realFs.writeFile(path.join(destPath, "keep.txt"), "user work");
    expect(await addWorktree(params)).toEqual({ ok: false, error: "branch-exists" });
    expect(await realFs.readFile(path.join(destPath, "keep.txt"), "utf8")).toBe("user work");
    expect(await git("branch", "--list", "feature/task")).toContain("feature/task");
  });

  it("reports a real invalid branch name", async () => {
    expect(
      await addWorktree({ repoPath, branch: "bad name", destPath: path.join(scratch, "invalid") }),
    ).toEqual({ ok: false, error: "invalid-branch" });
  });

  describe("base and checkoutExisting", () => {
    const commit = async (message: string) =>
      git(
        "-c",
        "user.name=Deck test",
        "-c",
        "user.email=deck@example.invalid",
        "-c",
        "commit.gpgsign=false",
        "commit",
        "--allow-empty",
        "-qm",
        message,
      );
    const head = async (cwd: string) =>
      (await child()).execFileSync("git", ["-C", cwd, "rev-parse", "HEAD"], { encoding: "utf8" });

    it("starts the new branch at base, not at the checked-out HEAD", async () => {
      await git("branch", "-M", "main");
      const baseCommit = (await git("rev-parse", "main")).trim();
      await git("checkout", "-q", "-b", "other");
      await commit("Second");
      const destPath = path.join(scratch, "from-base");
      expect(await addWorktree({ repoPath, branch: "feat", destPath, base: "main" })).toEqual({
        ok: true,
        path: destPath,
      });
      expect((await head(destPath)).trim()).toBe(baseCommit);
      expect((await git("rev-parse", "other")).trim()).not.toBe(baseCommit);
    });

    it("starts at the branch, not at a tag with the same name", async () => {
      await git("branch", "-M", "main");
      await git("tag", "main");
      await commit("Second");
      const branchCommit = (await git("rev-parse", "refs/heads/main")).trim();
      await git("checkout", "-q", "-b", "other");
      const destPath = path.join(scratch, "tag-clash");
      expect(await addWorktree({ repoPath, branch: "feat", destPath, base: "main" })).toEqual({
        ok: true,
        path: destPath,
      });
      expect((await head(destPath)).trim()).toBe(branchCommit);
    });

    it("falls back to origin/<base> when no local branch has that name", async () => {
      const originCommit = (await git("rev-parse", "HEAD")).trim();
      await git("update-ref", "refs/remotes/origin/trunk", "HEAD");
      await commit("Local only");
      const destPath = path.join(scratch, "from-origin");
      expect(await addWorktree({ repoPath, branch: "feat", destPath, base: "trunk" })).toEqual({
        ok: true,
        path: destPath,
      });
      expect((await head(destPath)).trim()).toBe(originCommit);
    });

    it("rejects a base that exists nowhere or looks like an option", async () => {
      for (const base of ["nope", "-x", "a\0b", " "]) {
        expect(
          await addWorktree({ repoPath, branch: "feat", destPath: path.join(scratch, "b"), base }),
        ).toEqual({ ok: false, error: "invalid-branch" });
      }
      expect(await git("branch", "--list", "feat")).toBe("");
    });

    it("attaches to an existing branch without creating or forcing it", async () => {
      await git("branch", "old-idea");
      const before = (await git("rev-parse", "old-idea")).trim();
      const destPath = path.join(scratch, "attached");
      expect(
        await addWorktree({ repoPath, branch: "old-idea", destPath, checkoutExisting: true }),
      ).toEqual({ ok: true, path: destPath });
      expect((await git("rev-parse", "old-idea")).trim()).toBe(before);
      expect(
        (await git("worktree", "list", "--porcelain")).includes("branch refs/heads/old-idea"),
      ).toBe(true);
    });

    it("reports branch-in-use when the branch is checked out in another worktree", async () => {
      await git("branch", "busy");
      const first = path.join(scratch, "busy-1");
      await addWorktree({ repoPath, branch: "busy", destPath: first, checkoutExisting: true });
      expect(
        await addWorktree({
          repoPath,
          branch: "busy",
          destPath: path.join(scratch, "busy-2"),
          checkoutExisting: true,
        }),
      ).toEqual({ ok: false, error: "branch-in-use" });
    });

    it("reports branch-missing for a branch that does not exist, and creates nothing", async () => {
      expect(
        await addWorktree({
          repoPath,
          branch: "ghost",
          destPath: path.join(scratch, "ghost"),
          checkoutExisting: true,
        }),
      ).toEqual({ ok: false, error: "branch-missing" });
      expect(await git("branch", "--list", "ghost")).toBe("");
    });

    it("rejects a base with revision syntax, globs or whitespace", async () => {
      for (const base of [
        "main~1",
        "main^",
        "HEAD@{1}",
        "a:b",
        "a\\b",
        "a?",
        "a*",
        "a[0]",
        "a b",
        "a..b",
      ]) {
        expect(
          await addWorktree({ repoPath, branch: "feat", destPath: path.join(scratch, "rb"), base }),
        ).toEqual({ ok: false, error: "invalid-branch" });
      }
      expect(await git("branch", "--list", "feat")).toBe("");
    });

    it("never takes a SHA, tag or revision as the existing branch", async () => {
      const sha = (await git("rev-parse", "HEAD")).trim();
      await git("tag", "v1");
      for (const branch of [sha, "v1", "HEAD", "HEAD~0"]) {
        const destPath = path.join(scratch, `rev-${branch.slice(0, 4)}`);
        expect(await addWorktree({ repoPath, branch, destPath, checkoutExisting: true })).toEqual({
          ok: false,
          error: "branch-missing",
        });
        expect(existsSync(destPath)).toBe(false);
      }
      expect((await git("worktree", "list", "--porcelain")).match(/^worktree /gm)).toHaveLength(1);
    });

    it('treats the string "false" as not attaching: it creates a new branch', async () => {
      const destPath = path.join(scratch, "stringly");
      expect(
        await addWorktree({
          repoPath,
          branch: "fresh",
          destPath,
          checkoutExisting: "false" as unknown as boolean,
        }),
      ).toEqual({ ok: true, path: destPath });
      expect(await git("branch", "--list", "fresh")).toContain("fresh");
    });

    it("keeps the default path: a new branch from HEAD", async () => {
      const destPath = path.join(scratch, "plain");
      const headCommit = (await git("rev-parse", "HEAD")).trim();
      expect(await addWorktree({ repoPath, branch: "plain", destPath, base: null })).toEqual({
        ok: true,
        path: destPath,
      });
      expect((await head(destPath)).trim()).toBe(headCommit);
    });
  });

  it("reports an unborn current branch when Git cannot use HEAD", async () => {
    await git("symbolic-ref", "HEAD", "refs/heads/unborn");
    expect(
      await addWorktree({
        repoPath,
        branch: "task",
        destPath: path.join(scratch, "empty-worktree"),
      }),
    ).toEqual({ ok: false, error: "no-commits" });
  });

  it.skipIf(process.platform === "win32")(
    "allows a real checkout hook to run past the old four-second timeout",
    async () => {
      await (
        await fs()
      ).writeFile(path.join(scratch, "hooks", "post-checkout"), "#!/bin/sh\nsleep 5\n", {
        mode: 0o755,
      });
      const destPath = path.join(scratch, "slow");
      expect(await addWorktree({ repoPath, branch: "slow", destPath })).toEqual({
        ok: true,
        path: destPath,
      });
    },
    15_000,
  );

  it.skipIf(process.platform === "win32")(
    "inspects a genuinely interrupted Git checkout without deleting it",
    async () => {
      const realFs = await fs();
      await realFs.writeFile(path.join(scratch, "hooks", "post-checkout"), "#!/bin/sh\nsleep 2\n", {
        mode: 0o755,
      });
      const { execFile: realExecFile } = await child();
      // Keep the production timeout test above; shorten only this real interruption.
      execFileMock.mockImplementationOnce(((file, args, options, callback) =>
        realExecFile(file, args, { ...options, timeout: 500 }, callback)) as typeof execFile);
      const destPath = path.join(scratch, "interrupted");
      expect(await addWorktree({ repoPath, branch: "interrupted", destPath })).toEqual({
        ok: false,
        error: "incomplete-worktree",
      });
      expect(await realFs.readFile(path.join(destPath, ".git"), "utf8")).toContain("gitdir:");
      expect(await git("branch", "--list", "interrupted")).toContain("interrupted");
    },
    10_000,
  );
});
