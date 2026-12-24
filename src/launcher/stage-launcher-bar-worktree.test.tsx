// @vitest-environment jsdom
import { useState } from "preact/hooks";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AgentOption } from "../lib/agent-catalog";
import type { LaunchCommandChoices } from "../lib/launch-command";
import type { RepositoryScan } from "../repositories/repository-client";
import { click, mount, press, settle } from "../ui/controls/preset-test-kit";
import { createStageLauncherActions } from "./stage-launcher-actions";
import { StageLauncherBar } from "./stage-launcher-bar";

// The real bar reaches the worktree host through the module facade, so the fake sits there.
const host = vi.hoisted(() => ({
  create: vi.fn(),
}));
vi.mock("../host/worktree-host", () => ({
  available: true,
  inspectWorktrees: async () => ({ ok: true, defaultBranch: "main", worktrees: [] }),
  listBranches: async () => ({ ok: true, defaultBranch: "main", branches: [] }),
  addWorktree: host.create,
  removeWorktree: async () => ({ ok: true }),
}));

const NOW = 1_000_000_000_000;
const NEW_PATH = "/w/deck-worktrees/feat-new";
const AGENTS: AgentOption[] = [{ id: "codex", label: "Codex", detail: "codex", missing: false }];
const COMMANDS: Record<string, LaunchCommandChoices> = {
  codex: { default: "codex", commands: ["codex"] },
};
const SCANS = new Map<string, RepositoryScan>([
  [
    "/w/deck",
    {
      kind: "repository",
      key: "/w/deck/.git",
      root: "/w/deck",
      worktrees: [
        {
          path: "/w/deck",
          head: null,
          branch: "main",
          bare: false,
          detached: false,
          locked: null,
          prunable: null,
        },
      ],
    },
  ],
]);

/**
 * The bar wired the way app.tsx wires it: the real stage actions, with `aim` moving the
 * resident choice and `runMany` recording the workspace each launch reads at run time.
 */
function Harness({ launches, aimOk }: { launches: string[]; aimOk: () => boolean }) {
  const [choice, setChoice] = useState("/w/deck");
  let current = choice;
  const actions = createStageLauncherActions({
    setNotice: () => {},
    hasRequest: () => false,
    residentPath: () => current,
    requestPath: () => null,
    beginRequest: () => {},
    runMany: () => {
      launches.push(current);
    },
    shownPaths: () => ["/w/deck", current],
    rememberOnRail: () => {},
    aim: (path) => {
      if (!aimOk()) return false;
      current = path;
      setChoice(path);
      return true;
    },
    addFolder: async () => null,
    recentHead: () => undefined,
    barMode: () => "resident",
    openLauncher: () => {},
    closeForm: () => {},
    focusBar: () => {},
    repoRootOf: (path) => path,
    railVisible: () => true,
    requestRailWorktreeForm: () => {},
    openStageWorktreeForm: () => {},
    focusBarForWorktree: () => {},
    armBarForWorktree: () => {},
  });
  return (
    <StageLauncherBar
      mode="resident"
      targetPath={choice}
      target={null}
      recents={[{ path: "/w/deck", lastOpenedAt: NOW - 1000, lastAgent: "codex" }]}
      livePaths={[]}
      scans={SCANS}
      tabs={[]}
      now={NOW}
      agents={AGENTS}
      commands={COMMANDS}
      pending={false}
      failure={null}
      active
      onRun={(ids) => actions.run(ids, {})}
      onPickProject={actions.pickProject}
      onOpenFolder={() => {}}
      onClone={() => {}}
      onRetry={() => {}}
      onClose={() => {}}
    />
  );
}

const filter = (): HTMLElement => document.querySelector(".command-bar__filter") as HTMLElement;

async function runOnNewBranch(): Promise<void> {
  await click(document.querySelector('.command-bar__scope[aria-label="Worktrees"]') as HTMLElement);
  const input = filter() as HTMLInputElement;
  input.value = "feat-new";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
  await press(filter(), { key: "Enter" });
  await click(document.querySelector("button.command-bar__run") as HTMLElement);
  await settle();
}

describe("StageLauncherBar running on a new worktree", () => {
  beforeEach(() => {
    host.create.mockReset();
    host.create.mockResolvedValue({ ok: true, path: NEW_PATH });
  });

  it("launches in the NEW worktree, not the project the bar started on", async () => {
    const launches: string[] = [];
    const view = await mount(<Harness launches={launches} aimOk={() => true} />);
    await runOnNewBranch();
    expect(host.create).toHaveBeenCalledOnce();
    expect(launches).toEqual([NEW_PATH]);
    await view.unmount();
  });

  it("does not launch when the bar could not be aimed, and Retry only re-aims", async () => {
    const launches: string[] = [];
    let aimable = false;
    const view = await mount(<Harness launches={launches} aimOk={() => aimable} />);
    await runOnNewBranch();
    expect(launches).toEqual([]);
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(
      "Worktree created, but the bar could not aim at it.",
    );
    aimable = true;
    await click(document.querySelector('[role="alert"] button') as HTMLElement);
    await settle();
    expect(host.create).toHaveBeenCalledOnce();
    expect(launches).toEqual([NEW_PATH]);
    await view.unmount();
  });
});
