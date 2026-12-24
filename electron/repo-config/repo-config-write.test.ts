import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { writeRepoConfig } from "./repo-config-write";

let root: string;
let outside: string;
const shared = () => path.join(root, ".deck", "config.json");

beforeEach(() => {
  root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "rcw-root-")));
  outside = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "rcw-out-")));
  execFileSync("git", ["init", "-q"], { cwd: root });
});
afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
  fs.rmSync(outside, { recursive: true, force: true });
});

describe("writeRepoConfig", () => {
  it("keeps an unknown key and the order of existing keys", async () => {
    fs.mkdirSync(path.join(root, ".deck"));
    fs.writeFileSync(shared(), JSON.stringify({ future: 1, setup: ["a"] }));
    await writeRepoConfig(root, { setup: ["b"], branchPrefix: "kt/" });
    const text = fs.readFileSync(shared(), "utf8");
    expect(Object.keys(JSON.parse(text))).toEqual(["future", "setup", "branchPrefix"]);
    expect(JSON.parse(text)).toEqual({ future: 1, setup: ["b"], branchPrefix: "kt/" });
  });

  it("never touches config.local.json", async () => {
    fs.mkdirSync(path.join(root, ".deck"));
    const local = path.join(root, ".deck", "config.local.json");
    fs.writeFileSync(local, '{"branchPrefix":"me/"}');
    const before = fs.statSync(local).mtimeMs;
    await writeRepoConfig(root, { setup: ["x"] });
    expect(fs.readFileSync(local, "utf8")).toBe('{"branchPrefix":"me/"}');
    expect(fs.statSync(local).mtimeMs).toBe(before);
  });

  it("[sec] refuses to overwrite a malformed config.json", async () => {
    fs.mkdirSync(path.join(root, ".deck"));
    fs.writeFileSync(shared(), "{ half an edit");
    await expect(writeRepoConfig(root, { setup: ["x"] })).rejects.toThrow(/Not saved/);
    expect(fs.readFileSync(shared(), "utf8")).toBe("{ half an edit");
  });

  it("[sec] refuses a folder that is not a git toplevel", async () => {
    const sub = path.join(root, "pkg");
    fs.mkdirSync(sub);
    await expect(writeRepoConfig(sub, { setup: ["x"] })).rejects.toThrow(/top of a git repository/);
    expect(fs.existsSync(path.join(sub, ".deck"))).toBe(false);
  });

  it("[sec] refuses when .deck is a symlink pointing outside", async () => {
    fs.symlinkSync(outside, path.join(root, ".deck"));
    await expect(writeRepoConfig(root, { setup: ["x"] })).rejects.toThrow(/outside/);
    expect(fs.readdirSync(outside)).toEqual([]);
  });

  it("[sec] refuses a bad prefix and a wrong type", async () => {
    await expect(writeRepoConfig(root, { branchPrefix: "-x" })).rejects.toThrow(/cannot start/);
    await expect(writeRepoConfig(root, { setup: "x" })).rejects.toThrow(/list of strings/);
    expect(fs.existsSync(path.join(root, ".deck"))).toBe(false);
  });

  it("adds .deck/.gitignore for the local file on first creation, and never overwrites one", async () => {
    await writeRepoConfig(root, { setup: ["x"] });
    const ignore = path.join(root, ".deck", ".gitignore");
    expect(fs.readFileSync(ignore, "utf8")).toBe("config.local.json\n");
    fs.writeFileSync(ignore, "mine\n");
    await writeRepoConfig(root, { setup: ["y"] });
    expect(fs.readFileSync(ignore, "utf8")).toBe("mine\n");
  });
});
