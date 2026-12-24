// @vitest-environment jsdom
import { act } from "preact/test-utils";
import { describe, expect, it, vi } from "vitest";
import type { AgentOption } from "../lib/agent-catalog";
import type { LaunchCommandChoices } from "../lib/launch-command";
import type { RecentWorkspace } from "../lib/workspace-recents";
import { click, mount, press } from "../ui/controls/preset-test-kit";
import { StageLauncherBar, type StageLauncherBarProps } from "./stage-launcher-bar";

const NOW = 1_000_000_000_000;
const agent = (id: string, label: string): AgentOption => ({
  id,
  label,
  detail: id,
  missing: false,
});
const AGENTS = [agent("claude", "Claude Code"), agent("codex", "Codex")];
const COMMANDS: Record<string, LaunchCommandChoices> = {
  claude: { default: "claude", commands: ["claude"] },
  codex: { default: "codex", commands: ["codex"] },
};
const recents: readonly RecentWorkspace[] = [
  { path: "/w/deck", lastOpenedAt: NOW - 1000, lastAgent: "codex" },
  { path: "/w/api", lastOpenedAt: NOW - 5 * 86_400_000 },
];

function props(over: Partial<StageLauncherBarProps> = {}): StageLauncherBarProps {
  return {
    mode: "resident",
    targetPath: "/w/deck",
    target: null,
    recents,
    livePaths: [],
    scans: new Map(),
    tabs: [],
    now: NOW,
    agents: AGENTS,
    commands: COMMANDS,
    pending: false,
    failure: null,
    active: true,
    onRun: vi.fn(),
    onPickProject: vi.fn(),
    onOpenFolder: vi.fn(),
    onNewWorktree: vi.fn(),
    onClone: vi.fn(),
    onRetry: vi.fn(),
    onClose: vi.fn(),
    ...over,
  };
}

const pressed = (): string[] =>
  [...document.querySelectorAll<HTMLElement>('.command-bar__chip[aria-pressed="true"]')].map(
    (el) => el.getAttribute("aria-label") ?? "",
  );
const destination = (): string =>
  document.querySelector(".command-bar__destination")?.textContent ?? "";

describe("StageLauncherBar", () => {
  it("starts on the agent the target project last ran, and runs it", async () => {
    const onRun = vi.fn();
    const view = await mount(<StageLauncherBar {...props({ onRun })} />);
    expect(pressed()).toEqual(["Codex"]);
    expect(document.querySelector(".command-bar__project-name")?.textContent).toBe("deck");
    await click(document.querySelector("button.command-bar__run") as HTMLElement);
    expect(onRun).toHaveBeenCalledWith(["codex"], "target");
    await view.unmount();
  });

  it("falls back to the first quick agent for a project that ran none", async () => {
    const view = await mount(<StageLauncherBar {...props({ targetPath: "/w/api" })} />);
    expect(pressed()).toEqual(["Claude Code"]);
    await view.unmount();
  });

  it("reads New space in the project over an empty stage and Beside the agent for a split", async () => {
    const view = await mount(<StageLauncherBar {...props()} />);
    expect(destination()).toBe("New space in deck");
    await view.unmount();

    const split = { kind: "split", workspacePath: "/w/deck", tabKey: 2, paneId: 7 } as const;
    const beside = await mount(
      <StageLauncherBar
        {...props({
          mode: "floating",
          target: split,
          tabs: [{ key: 2, panes: [{ paneId: 7, agent: "claude" }] }],
        })}
      />,
    );
    // LBX-6: a split target offers both placements, Beside shown.
    expect(destination()).toBe("Beside Claude CodeNew space");
    const shown = document.querySelector('.command-bar__placement-item[aria-pressed="true"]');
    expect(shown?.textContent).toBe("Beside Claude Code");
    await beside.unmount();
  });

  it("starts at New space when the tab strip's + opened the request", async () => {
    const onRun = vi.fn();
    const split = { kind: "split", workspacePath: "/w/deck", tabKey: 2, paneId: 7 } as const;
    const view = await mount(
      <StageLauncherBar
        {...props({
          mode: "floating",
          target: split,
          startNewSpace: true,
          tabs: [{ key: 2, panes: [{ paneId: 7, agent: "claude" }] }],
          onRun,
        })}
      />,
    );
    await click(document.querySelector("button.command-bar__run") as HTMLElement);
    expect(onRun).toHaveBeenCalledWith(["codex"], "new-space");
    await view.unmount();
  });

  it("floats over a live space and sits flat on an empty stage", async () => {
    const flat = await mount(<StageLauncherBar {...props()} />);
    expect(document.querySelector(".stage-launcher--floating")).toBeNull();
    expect(document.querySelector(".command-bar--floating")).toBeNull();
    await flat.unmount();
    const over = await mount(<StageLauncherBar {...props({ mode: "floating" })} />);
    expect(document.querySelector(".stage-launcher--floating")).not.toBeNull();
    expect(document.querySelector(".command-bar--floating")).not.toBeNull();
    await over.unmount();
  });

  // LBX-22: a press on the dimmed stage around a floating bar closes it; nothing else does.
  it("closes a floating bar on a press outside it, never a resident one", async () => {
    const pointerDown = async (target: Element): Promise<void> => {
      await act(async () => {
        target.dispatchEvent(new Event("pointerdown", { bubbles: true }));
      });
    };
    const onClose = vi.fn();
    const over = await mount(<StageLauncherBar {...props({ mode: "floating", onClose })} />);
    await pointerDown(document.querySelector(".command-bar__filter") as HTMLElement);
    await pointerDown(document.querySelector(".command-bar__chips") as HTMLElement);
    expect(onClose).not.toHaveBeenCalled();
    await pointerDown(document.querySelector(".stage-launcher") as HTMLElement);
    expect(onClose).toHaveBeenCalledOnce();
    await over.unmount();

    const onCloseResident = vi.fn();
    const flat = await mount(<StageLauncherBar {...props({ onClose: onCloseResident })} />);
    await pointerDown(document.querySelector(".stage-launcher") as HTMLElement);
    expect(onCloseResident).not.toHaveBeenCalled();
    await flat.unmount();
  });

  it("closes on Escape, and offers the ⇧ hint on the chip row", async () => {
    const onClose = vi.fn();
    const view = await mount(<StageLauncherBar {...props({ onClose })} />);
    expect(document.querySelector(".command-bar__chips .command-bar__hint")?.textContent).toContain(
      "adds",
    );
    await press(document.querySelector(".command-bar__filter") as HTMLElement, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
    await view.unmount();
  });

  it("shows Open folder and Clone with no project at all", async () => {
    const view = await mount(<StageLauncherBar {...props({ recents: [], targetPath: null })} />);
    expect(document.body.textContent).toContain("Open folder");
    expect(document.body.textContent).toContain("Clone");
    await view.unmount();
  });

  it("lists the whole 23-project history in its menu, which the shown lists cut to eight", async () => {
    const history: RecentWorkspace[] = Array.from({ length: 23 }, (_, i) => ({
      path: `/w/project-${i}`,
      lastOpenedAt: NOW - i * 1000,
    }));
    const view = await mount(
      <StageLauncherBar {...props({ recents: history, targetPath: "/w/project-0" })} />,
    );

    await click(document.querySelector(".command-bar__project") as HTMLElement);

    expect(document.querySelectorAll('.command-bar-menu__list [role="option"]')).toHaveLength(23);
    await view.unmount();
  });

  it("shows no chips and makes Open folder the primary action on a first run (LBX-12)", async () => {
    const view = await mount(<StageLauncherBar {...props({ recents: [], targetPath: null })} />);

    expect(document.querySelectorAll(".command-bar__chip").length).toBe(0);
    expect(document.querySelector(".command-bar__open")).not.toBeNull();
    expect(document.querySelector(".command-bar__project")).toBeNull();
    await view.unmount();
  });
});
