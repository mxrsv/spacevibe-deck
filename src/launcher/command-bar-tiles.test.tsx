// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AgentOption } from "../lib/agent-catalog";
import type { LaunchCommandChoices } from "../lib/launch-command";
import { initializeDesktopEnvironment, resetDesktopEnvironmentForTests } from "../lib/platform";
import { DEFAULT_SETTINGS } from "../settings/settings-schema";
import { settings } from "../settings/settings-store";
import { agentsProbed, detectedAgents } from "../terminal/agent-detection-store";
import type { AgentLaunchResult } from "../terminal/agent-launch-target";
import { click, mount, press } from "../ui/controls/preset-test-kit";
import {
  registerAgentInstallHost,
  resetAgentInstallForTests,
  type AgentInstallHost,
} from "./agent-install-store";
import { CommandBar, type CommandBarProps } from "./command-bar";

// Track B's real commands are not the subject here: `amp` has one, every other agent has none.
vi.mock("../lib/agent-catalog", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/agent-catalog")>();
  const none = { macos: null, windows: null };
  const amp = {
    macos: { command: "curl -fsSL https://example.test/amp | bash", source: "", checked: "" },
    windows: null,
  };
  return {
    ...actual,
    BUILTIN_AGENTS: actual.BUILTIN_AGENTS.map((agent) => ({
      ...agent,
      install: agent.id === "amp" ? amp : none,
    })),
  };
});

const shell = vi.hoisted(() => ({ openUrl: vi.fn<(url: string) => Promise<void>>() }));
vi.mock("../host/shell-host", () => ({ openUrl: shell.openUrl }));

const SPAWNED: AgentLaunchResult = {
  kind: "spawned",
  receipt: { tabKey: 1, paneId: 2, canFocus: () => false },
};

const agent = (id: string, label: string, missing = false): AgentOption => ({
  id,
  label,
  detail: id,
  missing,
});
// `amp` is missing with a verified command; `kimi` is missing with none (a page only).
const AGENTS = [
  agent("claude", "Claude Code"),
  agent("codex", "Codex"),
  agent("amp", "Amp", true),
  agent("kimi", "Kimi Code", true),
];
const COMMANDS: Record<string, LaunchCommandChoices> = {
  claude: { default: "claude", commands: ["claude"] },
  codex: { default: "codex", commands: ["codex"] },
};

function props(over: Partial<CommandBarProps> = {}) {
  return {
    projects: [{ path: "/w/deck", name: "deck", branch: "main", age: null }],
    currentPath: "/w/deck",
    agents: AGENTS,
    commands: COMMANDS,
    defaultPick: ["codex"],
    onRun: vi.fn(),
    onPickProject: vi.fn(),
    onOpenFolder: vi.fn(),
    onNewWorktree: vi.fn(),
    onClone: vi.fn(),
    onRetry: vi.fn(),
    ...over,
  } satisfies CommandBarProps;
}

const tile = (label: string): HTMLButtonElement =>
  document.querySelector(`.command-bar__chip[aria-label="${label}"]`) as HTMLButtonElement;
const pressed = (): string[] =>
  [...document.querySelectorAll<HTMLElement>('.command-bar__chip[aria-pressed="true"]')].map(
    (el) => el.getAttribute("aria-label") ?? "",
  );

let fake: { open: ReturnType<typeof vi.fn<AgentInstallHost["open"]>>; focus: () => void };

beforeEach(() => {
  initializeDesktopEnvironment({ platform: "macos", homeDir: "/Users/dev" });
  settings.value = DEFAULT_SETTINGS;
  detectedAgents.value = [];
  agentsProbed.value = true;
  fake = { open: vi.fn(async () => SPAWNED), focus: vi.fn() };
  registerAgentInstallHost(fake);
  shell.openUrl.mockReset();
  shell.openUrl.mockResolvedValue(undefined);
});
afterEach(() => {
  resetAgentInstallForTests();
  resetDesktopEnvironmentForTests();
  settings.value = DEFAULT_SETTINGS;
  detectedAgents.value = [];
  agentsProbed.value = false;
});

describe("a missing agent's tile (P2)", () => {
  it("stays in the one row as a tile with a download mark, and no Install button joins it", async () => {
    const view = await mount(<CommandBar {...props()} />);
    const row = document.querySelector(".command-bar__chips") as HTMLElement;
    const names = [...row.querySelectorAll(".command-bar__chip")].map((el) =>
      el.getAttribute("aria-label"),
    );
    expect(names).toEqual(["Claude Code", "Codex", "Install Amp", "Get Kimi Code"]);
    for (const label of ["Install Amp", "Get Kimi Code"]) {
      expect(tile(label).querySelector(".command-bar__download")).not.toBeNull();
      expect(tile(label).disabled).toBe(false);
    }
    // The old framed button and its wrapper are gone: a tile is the only thing a missing agent adds.
    expect(row.querySelector(".agent-install, .command-bar__missing")).toBeNull();
    expect([...row.querySelectorAll("button")].map((b) => b.textContent)).not.toContain("Install");
    await view.unmount();
  });

  it("installs when pressed, and never joins the pick", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await click(tile("Install Amp"));
    expect(fake.open).toHaveBeenCalledExactlyOnceWith(
      "amp",
      "curl -fsSL https://example.test/amp | bash",
    );
    expect(pressed()).toEqual(["Codex"]);
    expect(p.onRun).not.toHaveBeenCalled();
    await view.unmount();
  });

  it("is disabled while its install pane opens", async () => {
    let finish: (result: AgentLaunchResult) => void = () => {};
    fake.open.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    const view = await mount(<CommandBar {...props()} />);
    await click(tile("Install Amp"));
    expect(tile("Install Amp").disabled).toBe(true);
    await click(tile("Install Amp"));
    expect(fake.open).toHaveBeenCalledTimes(1);
    finish(SPAWNED);
    await view.update(<CommandBar {...props()} />);
    expect(tile("Install Amp").disabled).toBe(false);
    await view.unmount();
  });

  it("opens the agent's page when Deck has no verified command", async () => {
    const view = await mount(<CommandBar {...props()} />);
    await click(tile("Get Kimi Code"));
    expect(shell.openUrl).toHaveBeenCalledTimes(1);
    expect(fake.open).not.toHaveBeenCalled();
    await view.unmount();
  });

  it("says a failed install in the bar's alert, with no Retry of its own", async () => {
    fake.open.mockResolvedValue({ kind: "failed", message: "Couldn't open a terminal." });
    const view = await mount(<CommandBar {...props()} />);
    await click(tile("Install Amp"));
    const alert = document.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toContain("Couldn't open a terminal.");
    expect(alert.querySelector("button")).toBeNull();
    await view.unmount();
  });

  it("says a page that cannot be opened in the same alert", async () => {
    shell.openUrl.mockRejectedValue(new Error("blocked"));
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const view = await mount(<CommandBar {...props()} />);
    await click(tile("Get Kimi Code"));
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(
      "Couldn't open the link",
    );
    logged.mockRestore();
    await view.unmount();
  });

  it("keeps a launch failure's Retry and adds the install alert after it", async () => {
    fake.open.mockResolvedValue({ kind: "failed", message: "Couldn't open a terminal." });
    const p = props({ failure: "The shell never became ready" });
    const view = await mount(<CommandBar {...p} />);
    await click(tile("Install Amp"));
    const alerts = [...document.querySelectorAll<HTMLElement>('[role="alert"]')];
    expect(alerts.map((el) => el.textContent)).toEqual([
      expect.stringContaining("The shell never became ready"),
      expect.stringContaining("Couldn't open a terminal."),
    ]);
    await click(alerts[0].querySelector("button") as HTMLElement);
    expect(p.onRetry).toHaveBeenCalledTimes(1);
    await view.unmount();
  });

  it("is a disabled tile with no mark when there is nothing to offer", async () => {
    resetAgentInstallForTests();
    const view = await mount(<CommandBar {...props()} />);
    for (const label of ["Amp is not installed", "Kimi Code is not installed"]) {
      expect(tile(label).disabled).toBe(true);
      expect(tile(label).querySelector(".command-bar__download")).toBeNull();
    }
    await view.unmount();
  });

  it("is not run by Enter in the filter, even when its name is the only match", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    const field = document.querySelector(
      'input[aria-label="Filter agents or projects"]',
    ) as HTMLInputElement;
    await press(field, { key: "Enter" });
    expect(p.onRun).toHaveBeenCalledWith(["codex"], {});
    await view.unmount();
  });
});
