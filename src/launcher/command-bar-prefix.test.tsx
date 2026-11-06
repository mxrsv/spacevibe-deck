// @vitest-environment jsdom
import { act } from "preact/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AgentOption } from "../lib/agent-catalog";
import type { LaunchCommandChoices } from "../lib/launch-command";
import { click, mount, settle } from "../ui/controls/preset-test-kit";
import { CommandBar, type CommandBarProps } from "./command-bar";
import type { BarWorktreeHost } from "./use-bar-worktrees";
import { resetRepoConfigStoreForTests, setRepoConfig } from "../repo-config/repo-config-store";

vi.mock("../repo-config/repo-config-enabled", () => ({ repoConfigEnabled: () => true }));
vi.mock("../host/repo-config-host", () => ({
  readRepoConfig: async () => ({
    shared: null,
    local: null,
    effective: { setup: [], sharedFiles: [], branchPrefix: "kt/" },
    origin: {},
    errors: [],
  }),
}));

const AGENTS: AgentOption[] = [
  { id: "claude", label: "Claude Code", detail: "claude", missing: false },
  { id: "codex", label: "Codex", detail: "codex", missing: false },
];
const COMMANDS: Record<string, LaunchCommandChoices> = {
  claude: { default: "claude", commands: ["claude"] },
  codex: { default: "codex", commands: ["codex"] },
};

function host(over: Partial<BarWorktreeHost> = {}) {
  return {
    available: true,
    inspect: vi.fn(async () => ({
      ok: true as const,
      defaultBranch: "main",
      worktrees: [
        {
          path: "/w/deck",
          branch: "main",
          isMain: true,
          dirtyCount: 0,
          merged: true,
          ahead: 0,
          behind: 0,
          added: 0,
          removed: 0,
        },
        {
          path: "/w/deck-wt/feat-a",
          branch: "feat-a",
          isMain: false,
          dirtyCount: 0,
          merged: false,
          ahead: 1,
          behind: 0,
          added: 0,
          removed: 0,
        },
      ],
    })),
    branches: vi.fn(async () => ({
      ok: true as const,
      defaultBranch: "main",
      branches: [
        { name: "main", hasWorktree: true },
        { name: "feat-a", hasWorktree: true },
        { name: "old-idea", hasWorktree: false },
      ],
    })),
    create: vi.fn(async () => ({ ok: true as const, path: "/w/deck-worktrees/feat-new" })),
    ...over,
  } satisfies BarWorktreeHost;
}

function props(over: Partial<CommandBarProps> = {}) {
  return {
    projects: [{ path: "/w/deck", name: "deck", branch: "main", age: null }],
    currentPath: "/w/deck",
    repoPath: "/w/deck",
    agents: AGENTS,
    commands: COMMANDS,
    defaultPick: ["codex"],
    worktreeHost: host(),
    onRun: vi.fn(),
    onPickProject: vi.fn(),
    onOpenFolder: vi.fn(),
    onClone: vi.fn(),
    onRetry: vi.fn(),
    ...over,
  } satisfies CommandBarProps;
}

const filter = (): HTMLInputElement =>
  document.querySelector("input.command-bar__filter") as HTMLInputElement;
const scope = (name: string): HTMLElement =>
  document.querySelector(`.command-bar__scope[aria-label="${name}"]`) as HTMLElement;

afterEach(() => resetRepoConfigStoreForTests());

describe("command bar with a repo branchPrefix", () => {
  it("proposes the prefixed name in the create row", async () => {
    setRepoConfig("/w/deck", {
      shared: null,
      local: null,
      effective: { setup: [], sharedFiles: [], branchPrefix: "kt/" },
      origin: {},
      errors: [],
    });
    const view = await mount(<CommandBar {...props()} />);
    await click(scope("Worktrees"));
    await act(async () => {
      filter().value = "login";
      filter().dispatchEvent(new Event("input", { bubbles: true }));
    });
    await settle();
    const hit = document.querySelector<HTMLElement>(
      '.command-bar__hit[data-kind="create-worktree"]',
    );
    expect(hit?.textContent).toContain("kt/login");
    await view.unmount();
  });
});
