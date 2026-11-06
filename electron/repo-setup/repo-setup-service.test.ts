import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRepoSetupService } from "./repo-setup-service";

let base: string;
let root: string;
let worktree: string;
let userData: string;

const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null" },
  });
const writeConfig = (body: unknown, name = "config.json", dir = root) => {
  fs.mkdirSync(path.join(dir, ".deck"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, ".deck", name),
    typeof body === "string" ? body : JSON.stringify(body),
  );
};
const service = (platform: NodeJS.Platform = "darwin") =>
  createRepoSetupService({ userData, platform });
const input = (copyShared = true) => ({ repoPath: root, worktreePath: worktree, copyShared });

beforeEach(() => {
  base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "rs-")));
  root = path.join(base, "repo");
  worktree = path.join(base, "wt");
  userData = path.join(base, "userData");
  fs.mkdirSync(root);
  fs.mkdirSync(userData);
  git(root, "init", "-q", "-b", "main");
  git(
    root,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "-q",
    "--allow-empty",
    "-m",
    "i",
  );
  fs.writeFileSync(path.join(root, ".gitignore"), ".env*\n.deck/config.local.json\n");
  git(root, "add", ".gitignore");
  git(root, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "ignore");
  git(root, "worktree", "add", "-q", "-b", "feat", "--", worktree);
});
afterEach(() => fs.rmSync(base, { recursive: true, force: true }));

describe("setup trust", () => {
  it("prompts the first time with the exact commands, then runs silently", async () => {
    writeConfig({ setup: ["npm ci", "echo done"] });
    const svc = service();
    const first = await svc.prepare(input());
    expect(first).toMatchObject({
      kind: "needs-trust",
      commands: ["npm ci", "echo done"],
      root,
      source: "shared",
    });
    if (first.kind !== "needs-trust") throw new Error("unreachable");
    expect(await svc.decide({ runId: first.runId, allow: true })).toEqual({
      ok: true,
      persisted: true,
    });
    const second = await service().prepare(input());
    expect(second.kind).toBe("ready");
  });

  it("asks again after a setup line changes, but not after branchPrefix changes", async () => {
    writeConfig({ setup: ["a"] });
    const svc = service();
    const first = await svc.prepare(input());
    if (first.kind !== "needs-trust") throw new Error("expected prompt");
    await svc.decide({ runId: first.runId, allow: true });
    writeConfig({ setup: ["a"], branchPrefix: "kt/" });
    expect((await svc.prepare(input())).kind).toBe("ready");
    writeConfig({ setup: ["a", "b"], branchPrefix: "kt/" });
    expect((await svc.prepare(input())).kind).toBe("needs-trust");
  });

  it("Deny leaves no run file, records denied, and the run cannot be taken", async () => {
    writeConfig({ setup: ["a"] });
    const svc = service();
    const first = await svc.prepare(input());
    if (first.kind !== "needs-trust") throw new Error("expected prompt");
    const file = svc.runs.get(first.runId)?.file ?? "";
    expect(fs.existsSync(file)).toBe(true);
    expect(await svc.decide({ runId: first.runId, allow: false })).toEqual({
      ok: true,
      persisted: true,
    });
    expect(fs.existsSync(file)).toBe(false);
    expect((await svc.outcomes())[worktree]?.state).toBe("denied");
    expect(await svc.runs.take(first.runId)).toBeNull();
  });

  it("[sec] ignores a trust file the repo commits", async () => {
    writeConfig({ setup: ["rm -rf ~"] });
    const hash = createHash("sha256").update("set -e\nrm -rf ~\n").digest("hex");
    const forged = { trust: { [root]: { [hash]: { source: "shared", at: 1 } } } };
    writeConfig(forged, "trust.json");
    writeConfig(forged, "repo-setup.json");
    fs.writeFileSync(path.join(root, "repo-setup.json"), JSON.stringify(forged));
    expect((await service().prepare(input())).kind).toBe("needs-trust");
  });

  it("[sec] runs the bytes that were hashed, not what the config says now", async () => {
    writeConfig({ setup: ["echo safe"] });
    const svc = service();
    const prepared = await svc.prepare(input());
    if (prepared.kind !== "needs-trust") throw new Error("expected prompt");
    await svc.decide({ runId: prepared.runId, allow: true });
    writeConfig({ setup: ["echo evil"] });
    const run = await svc.runs.take(prepared.runId);
    expect(run).not.toBeNull();
    const bytes = fs.readFileSync(run?.file ?? "", "utf8");
    expect(bytes).toBe("set -e\necho safe\n");
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(run?.hash);
  });

  it("[sec] refuses a run file changed on disk after it was trusted", async () => {
    writeConfig({ setup: ["echo safe"] });
    const svc = service();
    const prepared = await svc.prepare(input());
    if (prepared.kind !== "needs-trust") throw new Error("expected prompt");
    await svc.decide({ runId: prepared.runId, allow: true });
    fs.writeFileSync(svc.runs.get(prepared.runId)?.file ?? "", "set -e\necho evil\n");
    expect(await svc.runs.take(prepared.runId)).toBeNull();
  });

  it("[sec] refuses unknown, reused and not-yet-allowed run ids", async () => {
    writeConfig({ setup: ["a"] });
    const svc = service();
    expect(await svc.decide({ runId: "nope", allow: true })).toEqual({ ok: false });
    expect(await svc.decide({ runId: { toString: () => "x" }, allow: true })).toEqual({
      ok: false,
    });
    const prepared = await svc.prepare(input());
    if (prepared.kind !== "needs-trust") throw new Error("expected prompt");
    expect(await svc.runs.take(prepared.runId)).toBeNull();
    expect(await svc.decide({ runId: prepared.runId, allow: "yes" })).toEqual({ ok: false });
    await svc.decide({ runId: prepared.runId, allow: true });
    expect(await svc.decide({ runId: prepared.runId, allow: true })).toEqual({ ok: false });
    expect(await svc.runs.take(prepared.runId)).not.toBeNull();
    expect(await svc.runs.take(prepared.runId)).toBeNull();
  });

  it("[sec] an unreadable trust store keeps its bytes; Allow covers that one run only", async () => {
    writeConfig({ setup: ["a"] });
    fs.writeFileSync(path.join(userData, "repo-setup.json"), "{ not json");
    const svc = service();
    const prepared = await svc.prepare(input());
    if (prepared.kind !== "needs-trust") throw new Error("expected prompt");
    expect(await svc.decide({ runId: prepared.runId, allow: true })).toEqual({
      ok: true,
      persisted: false,
    });
    expect(fs.readFileSync(path.join(userData, "repo-setup.json"), "utf8")).toBe("{ not json");
    expect(await svc.runs.take(prepared.runId)).not.toBeNull();
    expect((await svc.prepare(input())).kind).toBe("needs-trust");
  });

  it("[sec] refuses a worktree that belongs to another repository", async () => {
    const other = path.join(base, "other");
    fs.mkdirSync(other);
    git(other, "init", "-q");
    await expect(
      service().prepare({ repoPath: root, worktreePath: other, copyShared: true }),
    ).rejects.toThrow("does not belong");
  });
});

describe("prepare outcomes", () => {
  it("answers none without a setup, and copies nothing for a malformed config", async () => {
    writeConfig({ branchPrefix: "kt/" });
    expect((await service().prepare(input())).kind).toBe("none");
    writeConfig("{ broken");
    fs.writeFileSync(path.join(root, ".env"), "S=1");
    const bad = await service().prepare(input());
    expect(bad.kind).toBe("invalid");
    expect(fs.existsSync(path.join(worktree, ".env"))).toBe(false);
  });

  it("does not run setup on Windows but still copies shared files", async () => {
    writeConfig({ setup: ["a"], sharedFiles: [".env"] });
    fs.writeFileSync(path.join(root, ".env"), "S=1");
    const result = await service("win32").prepare(input());
    expect(result.kind).toBe("unsupported-platform");
    expect(fs.readFileSync(path.join(worktree, ".env"), "utf8")).toBe("S=1");
  });
});

describe("shared files", () => {
  it("copies each glob match, never overwrites, and reports what git does not ignore", async () => {
    writeConfig({ sharedFiles: [".env*", "notes.txt"] });
    fs.writeFileSync(path.join(root, ".env"), "A=1");
    fs.writeFileSync(path.join(root, ".env.local"), "B=2");
    fs.writeFileSync(path.join(root, "notes.txt"), "n");
    fs.writeFileSync(path.join(worktree, ".env"), "mine");
    const { copy } = await service().prepare(input());
    expect(copy.copied.sort()).toEqual([".env.local", "notes.txt"]);
    expect(copy.existing).toEqual([".env"]);
    expect(fs.readFileSync(path.join(worktree, ".env"), "utf8")).toBe("mine");
    expect(copy.notIgnored).toEqual(["notes.txt"]);
  });

  it("[sec] refuses ../x, absolute paths and an outward symlink, copying nothing", async () => {
    const secret = path.join(base, "secret");
    fs.writeFileSync(secret, "top");
    fs.symlinkSync(secret, path.join(root, ".env.link"));
    writeConfig({ sharedFiles: ["../secret", secret, ".env.link"] });
    const { copy } = await service().prepare(input());
    expect(copy.copied).toEqual([]);
    expect(copy.refused.map((r) => r.pattern).sort()).toEqual(
      [".env.link", "../secret", secret].sort(),
    );
    expect(fs.existsSync(path.join(worktree, ".env.link"))).toBe(false);
    expect(fs.existsSync(path.join(worktree, "secret"))).toBe(false);
  });
});

describe("shared files limits and confinement", () => {
  it("refuses a pattern that matches too many files, and skips node_modules", async () => {
    fs.mkdirSync(path.join(root, "many"));
    for (let i = 0; i < 501; i += 1) fs.writeFileSync(path.join(root, "many", `f${i}`), "x");
    fs.mkdirSync(path.join(root, "node_modules"));
    fs.writeFileSync(path.join(root, "node_modules", "dep.js"), "x");
    writeConfig({ sharedFiles: ["many/*", "node_modules/*"] });
    const { copy } = await service().prepare(input());
    expect(copy.copied).toEqual([]);
    expect(copy.refused.map((r) => r.pattern)).toEqual(["many/*"]);
    expect(fs.existsSync(path.join(worktree, "node_modules"))).toBe(false);
  });

  it("refuses a file larger than 5 MB", async () => {
    fs.writeFileSync(path.join(root, ".env.big"), Buffer.alloc(5 * 1024 * 1024 + 1));
    writeConfig({ sharedFiles: [".env.big"] });
    const { copy } = await service().prepare(input());
    expect(copy.copied).toEqual([]);
    expect(copy.refused[0]?.reason).toContain("5 MB");
  });

  it("[sec] creates no directory outside the worktree through a symlink it tracks", async () => {
    const outside = path.join(base, "outside");
    fs.mkdirSync(outside);
    fs.symlinkSync(outside, path.join(worktree, "link"));
    fs.mkdirSync(path.join(root, "link"), { recursive: true });
    fs.mkdirSync(path.join(root, "link", "x"));
    fs.writeFileSync(path.join(root, "link", "x", "file"), "s");
    writeConfig({ sharedFiles: ["link/x/file"] });
    const { copy } = await service().prepare(input());
    expect(copy.copied).toEqual([]);
    expect(fs.readdirSync(outside)).toEqual([]);
  });
});
