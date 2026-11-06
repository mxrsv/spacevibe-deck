import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildSetupLaunch, resolveSetupPane } from "./setup-pane";
import { createRepoSetupService, type RepoSetupService } from "./repo-setup-service";

let base: string;
let service: RepoSetupService;

async function allowedRun(worktreePath = "/repo-wt/feat x") {
  const run = await service.runs.register({
    root: "/repo",
    worktreePath,
    commands: ["echo hi"],
    source: "shared",
    allowed: true,
  });
  return run;
}

beforeEach(() => {
  base = fs.mkdtempSync(path.join(os.tmpdir(), "sp-"));
  service = createRepoSetupService({ userData: base });
});
afterEach(() => fs.rmSync(base, { recursive: true, force: true }));

describe("buildSetupLaunch", () => {
  it("[sec] passes the run file as $0 and keeps every path out of the -c text", () => {
    const launch = buildSetupLaunch(
      { file: "/ud/runs/a b;$(x).sh", root: "/r o'ot", worktreePath: "/wt/feat x" },
      "/bin/zsh",
    );
    expect(launch.executable).toBe("/bin/zsh");
    expect(launch.args).toEqual(["-ilc", 'exec /bin/sh "$0"', "/ud/runs/a b;$(x).sh"]);
    expect(launch.args[1]).not.toContain("runs");
    expect(launch.cwd).toBe("/wt/feat x");
    expect(launch.env).toEqual({
      DECK_ROOT_PATH: "/r o'ot",
      DECK_WORKTREE_NAME: "feat x",
      DECK_WORKTREE_PATH: "/wt/feat x",
    });
  });

  it("falls back to /bin/sh -lc when the user's shell is fish", () => {
    const launch = buildSetupLaunch(
      { file: "/f.sh", root: "/r", worktreePath: "/w" },
      "/opt/homebrew/bin/fish",
    );
    expect(launch.executable).toBe("/bin/sh");
    expect(launch.args).toEqual(["-lc", 'exec /bin/sh "$0"', "/f.sh"]);
  });
});

describe("resolveSetupPane", () => {
  it("spawns for an allowed token once, and the exit code becomes the outcome", async () => {
    const run = await allowedRun();
    const announce = vi.fn();
    const pane = await resolveSetupPane(run.id, {
      service,
      announce,
      shell: "/bin/zsh",
      now: () => 7,
    });
    expect(pane.launch.args[2]).toBe(run.file);
    expect((await service.outcomes())[run.worktreePath]?.state).toBe("running");
    pane.onExit(1);
    expect(announce).toHaveBeenCalledWith({
      worktreePath: run.worktreePath,
      state: "failed",
      exitCode: 1,
    });
    expect((await service.outcomes())[run.worktreePath]).toEqual({
      state: "failed",
      exitCode: 1,
      at: 7,
    });
    await expect(resolveSetupPane(run.id, { service, announce })).rejects.toThrow("not available");
  });

  it("reports exit 0 as ok", async () => {
    const run = await allowedRun();
    const announce = vi.fn();
    const pane = await resolveSetupPane(run.id, { service, announce, shell: "/bin/zsh" });
    pane.onExit(0);
    expect(announce).toHaveBeenCalledWith({
      worktreePath: run.worktreePath,
      state: "ok",
      exitCode: 0,
    });
  });

  it("[sec] refuses unknown tokens and runs still waiting for an answer", async () => {
    const announce = vi.fn();
    await expect(resolveSetupPane("nope", { service, announce })).rejects.toThrow("not available");
    const pending = await service.runs.register({
      root: "/r",
      worktreePath: "/w",
      commands: ["x"],
      source: "shared",
      allowed: false,
    });
    await expect(resolveSetupPane(pending.id, { service, announce })).rejects.toThrow(
      "not available",
    );
  });

  it("does not run on Windows", async () => {
    const run = await allowedRun();
    await expect(
      resolveSetupPane(run.id, { service, announce: vi.fn(), platform: "win32" }),
    ).rejects.toThrow("Windows");
  });
});
