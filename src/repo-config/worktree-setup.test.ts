// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initializeDesktopEnvironment, resetDesktopEnvironmentForTests } from "../lib/platform";

const host = vi.hoisted(() => ({
  prepareRepoSetup: vi.fn(),
  decideRepoSetup: vi.fn(),
  repoSetupOutcomes: vi.fn(async () => ({})),
}));
vi.mock("../host/repo-config-host", () => host);

const switches = vi.hoisted(() => ({ on: true }));
vi.mock("./repo-config-enabled", () => ({ repoConfigEnabled: () => switches.on }));

import {
  applySetupFinished as emitFinished,
  resetSetupOutcomesForTests,
  setupOutcomes,
} from "./setup-outcomes-store";
import { runWorktreeSetup, type WorktreeSetupDeps } from "./worktree-setup";

const INPUT = { repoPath: "/r", worktreePath: "/wt", copyShared: true };
const COPY = { copied: [], existing: [], refused: [], notIgnored: [] };

function deps(overrides: Partial<WorktreeSetupDeps> = {}): WorktreeSetupDeps {
  return {
    materializeSetupTab: vi.fn(async () => true),
    confirmTrust: vi.fn(async () => true),
    ...overrides,
  };
}

beforeEach(() => {
  switches.on = true;
  Object.values(host).forEach((fn) => "mockReset" in fn && fn.mockReset());
  resetSetupOutcomesForTests();
  initializeDesktopEnvironment({ platform: "macos", homeDir: "/h" });
});
afterEach(() => resetDesktopEnvironmentForTests());

describe("runWorktreeSetup", () => {
  it("does nothing while the switch is off", async () => {
    switches.on = false;
    const d = deps();
    expect(await runWorktreeSetup(INPUT, d)).toEqual({ kind: "none" });
    expect(host.prepareRepoSetup).not.toHaveBeenCalled();
    expect(d.materializeSetupTab).not.toHaveBeenCalled();
  });

  it("opens no tab when the repo has no setup", async () => {
    host.prepareRepoSetup.mockResolvedValue({ kind: "none", copy: COPY });
    const d = deps();
    expect(await runWorktreeSetup(INPUT, d)).toMatchObject({ kind: "none" });
    expect(d.materializeSetupTab).not.toHaveBeenCalled();
  });

  it("runs a trusted script in a tab and reports the exit", async () => {
    host.prepareRepoSetup.mockResolvedValue({ kind: "ready", runId: "r1", copy: COPY });
    const d = deps({
      materializeSetupTab: vi.fn(async () => {
        queueMicrotask(() => emitFinished({ worktreePath: "/wt", state: "failed", exitCode: 1 }));
        return true;
      }),
    });
    expect(await runWorktreeSetup(INPUT, d)).toMatchObject({ kind: "failed" });
    expect(d.materializeSetupTab).toHaveBeenCalledWith("/wt", "r1");
    expect(d.confirmTrust).not.toHaveBeenCalled();
  });

  it("asks with exactly the commands main returned and relays Allow by run id", async () => {
    host.prepareRepoSetup.mockResolvedValue({
      kind: "needs-trust",
      runId: "r2",
      root: "/r",
      commands: ["npm ci", "echo hi"],
      source: "local",
      copy: COPY,
    });
    host.decideRepoSetup.mockResolvedValue({ ok: true, persisted: true });
    const d = deps({
      materializeSetupTab: vi.fn(async () => {
        queueMicrotask(() => emitFinished({ worktreePath: "/wt", state: "ok", exitCode: 0 }));
        return true;
      }),
    });
    expect(await runWorktreeSetup(INPUT, d)).toMatchObject({ kind: "ok" });
    expect(d.confirmTrust).toHaveBeenCalledWith({
      runId: "r2",
      root: "/r",
      commands: ["npm ci", "echo hi"],
      source: "local",
    });
    expect(host.decideRepoSetup).toHaveBeenCalledWith("r2", true);
  });

  it("Deny opens no tab, records denied, and names the run id to main", async () => {
    host.prepareRepoSetup.mockResolvedValue({
      kind: "needs-trust",
      runId: "r3",
      root: "/r",
      commands: ["x"],
      source: "shared",
      copy: COPY,
    });
    host.decideRepoSetup.mockResolvedValue({ ok: true, persisted: true });
    const d = deps({ confirmTrust: vi.fn(async () => false) });
    expect(await runWorktreeSetup(INPUT, d)).toMatchObject({ kind: "denied" });
    expect(host.decideRepoSetup).toHaveBeenCalledWith("r3", false);
    expect(d.materializeSetupTab).not.toHaveBeenCalled();
    expect(setupOutcomes.value["/wt"]?.state).toBe("denied");
  });

  it("reports a malformed config as invalid and runs nothing", async () => {
    host.prepareRepoSetup.mockResolvedValue({
      kind: "invalid",
      errors: [{ source: "shared", message: "config.json: Unexpected token" }],
      copy: COPY,
    });
    const d = deps();
    expect(await runWorktreeSetup(INPUT, d)).toEqual({
      kind: "invalid",
      message: "config.json: Unexpected token",
    });
    expect(d.materializeSetupTab).not.toHaveBeenCalled();
  });

  it("treats a tab that could not open as a failed setup", async () => {
    host.prepareRepoSetup.mockResolvedValue({ kind: "ready", runId: "r4", copy: COPY });
    const d = deps({ materializeSetupTab: vi.fn(async () => false) });
    expect(await runWorktreeSetup(INPUT, d)).toMatchObject({ kind: "failed" });
  });
});
