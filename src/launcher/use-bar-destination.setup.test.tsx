// @vitest-environment jsdom
import { useState } from "preact/hooks";
import { describe, expect, it, vi } from "vitest";
import { act } from "preact/test-utils";
import type { WorktreeSetupResult } from "../repo-config/worktree-setup";
import { mount, settle } from "../ui/controls/preset-test-kit";
import { useBarDestination, type BarDestination } from "./use-bar-destination";

const REPO = "/w/deck";
const NEW_PATH = "/w/deck-worktrees/feat-x";

interface Probe {
  bar: BarDestination | null;
  setAim: (path: string) => void;
}

function Harness({
  probe,
  setup,
  onRun,
  followAim,
}: {
  probe: Probe;
  setup: () => Promise<WorktreeSetupResult>;
  onRun: (ids: readonly string[]) => void;
  followAim: boolean;
}) {
  const [aim, setAim] = useState(REPO);
  probe.setAim = setAim;
  const bar = useBarDestination({
    host: {
      available: true,
      inspect: async () => ({ ok: true, defaultBranch: "main", worktrees: [] }),
      branches: async () => ({ ok: true, defaultBranch: "main", branches: [] }),
      create: async () => ({ ok: true, path: NEW_PATH }),
    },
    currentPath: aim,
    currentBranch: "main",
    worktrees: [],
    // The real pick aims the bar at the new checkout.
    onPickProject: (path) => {
      if (followAim) setAim(path);
      return true;
    },
    onRun,
    reload: () => {},
    setup,
  });
  probe.bar = bar;
  return null;
}

async function runNew(probe: Probe): Promise<void> {
  await act(async () => {
    probe.bar?.setDestination({
      kind: "new-worktree",
      repoPath: REPO,
      branch: "feat-x",
      base: "main",
      checkoutExisting: false,
    });
  });
  await act(async () => {
    await probe.bar?.execute("run", ["codex"]);
  });
  await settle();
}

async function setupHarness(setup: () => Promise<WorktreeSetupResult>, followAim = true) {
  const probe: Probe = { bar: null, setAim: () => {} };
  const onRun = vi.fn();
  const view = await mount(
    <Harness probe={probe} setup={setup} onRun={onRun} followAim={followAim} />,
  );
  return { probe, onRun, view };
}

describe("launcher bar: repo setup before the agent", () => {
  it("never starts the agent when setup fails, keeps the worktree, and says so", async () => {
    const { probe, onRun, view } = await setupHarness(async () => ({ kind: "failed" }));
    await runNew(probe);
    expect(onRun).not.toHaveBeenCalled();
    expect(probe.bar?.createError).toBe("Setup failed. See the setup tab.");
    expect(probe.bar?.destination).toEqual({ kind: "existing", path: NEW_PATH });
    await view.unmount();
  });

  it("starts the agent only after setup finished, never before", async () => {
    let finish: (result: WorktreeSetupResult) => void = () => {};
    const { probe, onRun, view } = await setupHarness(
      () => new Promise<WorktreeSetupResult>((resolve) => (finish = resolve)),
    );
    const running = runNew(probe);
    await settle();
    expect(onRun).not.toHaveBeenCalled();
    await act(async () => finish({ kind: "ok" }));
    await running;
    expect(onRun).toHaveBeenCalledWith(["codex"]);
    await view.unmount();
  });

  it("still runs the agent when the aim followed the setup tab onto the new worktree", async () => {
    const { probe, onRun, view } = await setupHarness(async () => ({ kind: "ok" }), true);
    await runNew(probe);
    expect(onRun).toHaveBeenCalledOnce();
    await view.unmount();
  });

  it("does not start the agent when the owner moved elsewhere during setup", async () => {
    let finish: (result: WorktreeSetupResult) => void = () => {};
    const { probe, onRun, view } = await setupHarness(
      () => new Promise<WorktreeSetupResult>((resolve) => (finish = resolve)),
    );
    const running = runNew(probe);
    await settle();
    await act(async () => probe.setAim("/w/other"));
    await act(async () => finish({ kind: "ok" }));
    await running;
    expect(onRun).not.toHaveBeenCalled();
    expect(probe.bar?.createError).toBe("Setup finished; the agent was not started.");
    await view.unmount();
  });

  it("runs the agent straight away when the repo has no setup", async () => {
    const { probe, onRun, view } = await setupHarness(async () => ({ kind: "none" }), false);
    await runNew(probe);
    expect(onRun).toHaveBeenCalledOnce();
    await view.unmount();
  });

  it("does not start the agent after Deny, and points at Re-run", async () => {
    const { probe, onRun, view } = await setupHarness(async () => ({ kind: "denied" }));
    await runNew(probe);
    expect(onRun).not.toHaveBeenCalled();
    expect(probe.bar?.createError).toContain("re-run setup");
    await view.unmount();
  });
});
