// @vitest-environment jsdom
import { render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Same stub set as open-board.removal.test.tsx — the board pulls Tauri-backed
// stores and IPC in through its imports.
const missingPaths = new Set<string>();
let pickedFolder: string | null = null;
let dirsGate: Promise<void> | null = null;
vi.mock("../host/store-host", () => ({
  Store: {
    load: vi.fn(async () => ({
      get: vi.fn(async () => undefined),
      set: vi.fn(async () => {}),
      save: vi.fn(async () => {}),
    })),
  },
}));
vi.mock("../host/dialog-host", () => ({
  open: vi.fn(async () => pickedFolder),
}));
vi.mock("@tauri-apps/api/path", () => ({
  homeDir: vi.fn(async () => {
    throw new Error("OpenBoard must use the initialized desktop environment");
  }),
}));
vi.mock("../host/bridge", () => ({
  invoke: vi.fn(async (cmd: string, args?: { paths?: string[] }) => {
    if (cmd === "dirs_exist") {
      if (dirsGate !== null) {
        await dirsGate;
      }
      return (args?.paths ?? []).map((path) => !missingPaths.has(path));
    }
    return null;
  }),
}));
// `detectGate` lets a test hold the probe open past a click, which is the
// race one-click-opens introduced: a click that resolves its remembered agent
// against an empty list would quietly spawn a Shell instead.
let detected: { readonly name: string; readonly path: string }[] = [];
let detectGate: Promise<void> | null = null;
vi.mock("../terminal/pty-client", () => ({
  defaultPtyClient: {
    detectAgents: vi.fn(async () => {
      if (detectGate !== null) {
        await detectGate;
      }
      return detected;
    }),
  },
}));

import { WORKSPACES_VERSION, type RecentWorkspace } from "../lib/workspace-recents";
import { PRESETS_VERSION } from "../lib/preset-schema";
import { presetsData } from "../presets/presets-store";
import { initWorkspaces, workspacesData } from "./workspaces-store";
import { OpenBoard } from "./open-board";
import { newTaskDraft, resetLauncherStore } from "../launcher/launcher-store";
import { EMPTY_DRAFT, withWorkspace, type NewTaskDraft } from "../launcher/new-task-draft";
import type { LaunchTaskOutcome } from "../terminal/task-prompt-send";
import { initializeDesktopEnvironment, resetDesktopEnvironmentForTests } from "../lib/platform";
import { resetAgentDetectionForTests } from "../terminal/agent-detection-store";
import { settings } from "../settings/settings-store";
import { DEFAULT_SETTINGS } from "../settings/settings-schema";
import type { SessionEntry } from "../lib/session-history";
import { sessionEntries } from "../sessions/sessions-store";

const NOW = 1_800_000_000_000;

function seed(paths: readonly string[]): void {
  const recents: RecentWorkspace[] = paths.map((path, index) => ({
    path,
    lastOpenedAt: NOW - index,
  }));
  workspacesData.value = { version: WORKSPACES_VERSION, recents };
}

/**
 * Drain the open path's awaits before asserting.
 *
 * One click opens, and `openWorkspace` awaits the agent probe AND the
 * `dirs_exist` liveness pass before it reaches `onOpen`. A bare `act` returns
 * while those are still in flight, so an assertion could read the board
 * mid-click.
 */
const settle = async (): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
};

describe("OpenBoard home view", () => {
  let host: HTMLDivElement;

  beforeEach(() => {
    // The probe is cached in a module store now, so a list one test detected
    // would otherwise answer for the next one.
    resetAgentDetectionForTests();
    resetDesktopEnvironmentForTests();
    initializeDesktopEnvironment({
      platform: "macos",
      homeDir: "/Users/dev",
    });
    document.body.innerHTML = "";
    host = document.createElement("div");
    document.body.appendChild(host);
    resetLauncherStore();
    missingPaths.clear();
    pickedFolder = null;
    detected = [];
    detectGate = null;
    dirsGate = null;
    settings.value = DEFAULT_SETTINGS;
  });

  afterEach(() => {
    act(() => {
      render(null, host);
    });
    workspacesData.value = { version: WORKSPACES_VERSION, recents: [] };
    presetsData.value = { version: PRESETS_VERSION, presets: [] };
    sessionEntries.value = [];
    resetDesktopEnvironmentForTests();
    vi.unstubAllGlobals();
  });

  const mount = async (
    onStartTask: (draft: NewTaskDraft) => Promise<LaunchTaskOutcome> = async () => "sent",
    props: {
      promptStaging?: boolean;
      onOpenAgent?: (draft: NewTaskDraft) => Promise<LaunchTaskOutcome>;
      canCancel?: boolean;
      canBrowseSessions?: boolean;
      openWorkspacePaths?: ReadonlySet<string>;
      contextWorkspacePath?: string | null;
      canRetryDelivery?: boolean;
      canFocusOpenedAgent?: boolean;
      onRetryDelivery?: () => Promise<LaunchTaskOutcome>;
      onFocusOpenedAgent?: () => void;
      onClearDraft?: () => void;
      hasUserDraftContent?: boolean;
      externalPending?: "sending-prompt" | "opening-agent" | "retrying-prompt" | null;
      onPendingChange?: (pending: boolean) => void;
      onResumeSession?: (entry: SessionEntry) => Promise<boolean>;
    } = {},
  ): Promise<void> => {
    await act(async () => {
      render(
        <OpenBoard
          // Production hides the prompt behind `TASK_PROMPT_STAGING_ENABLED`;
          // these views keep it wired so the staged path stays covered.
          promptStaging={props.promptStaging ?? true}
          contextWorkspacePath={props.contextWorkspacePath ?? null}
          canCancel={props.canCancel ?? false}
          canBrowseSessions={props.canBrowseSessions ?? false}
          openWorkspacePaths={props.openWorkspacePaths ?? new Set()}
          onCancel={() => {}}
          onStartTask={onStartTask}
          onOpenAgent={props.onOpenAgent ?? onStartTask}
          canRetryDelivery={props.canRetryDelivery ?? false}
          canFocusOpenedAgent={props.canFocusOpenedAgent ?? false}
          hasUserDraftContent={props.hasUserDraftContent ?? false}
          externalPending={props.externalPending ?? null}
          onPendingChange={props.onPendingChange}
          onRetryDelivery={props.onRetryDelivery ?? (async () => "prompt-not-sent")}
          onFocusOpenedAgent={props.onFocusOpenedAgent ?? (() => {})}
          onClearDraft={props.onClearDraft ?? (() => {})}
          onManageAgents={() => {}}
          onResumeSession={props.onResumeSession ?? (async () => true)}
        />,
        host,
      );
    });
  };

  const keydown = async (init: KeyboardEventInit): Promise<void> => {
    const board = host.querySelector<HTMLDivElement>(".open-board");
    await act(async () => {
      board?.dispatchEvent(new KeyboardEvent("keydown", { ...init, bubbles: true }));
    });
  };

  it("home view leads with the composer and groups recents — Create worktree stays hidden while its capability gate resolves false", async () => {
    seed(["/w/alpha", "/w/ghost"]);
    missingPaths.add("/w/ghost");
    await mount();

    expect(host.querySelector(".nt-board")).not.toBeNull();
    // The logo hero went with the old home view: the composer is the focal
    // artifact now (design §4.1), and its header is what names the surface.
    expect(host.querySelector("img[alt='SpaceVibe Deck']")).toBeNull();
    expect(host.querySelector(".nt-board__head h2")?.textContent).toContain("Start something new");
    expect(host.querySelector("textarea")).not.toBeNull();
    expect(host.querySelector(".nt-board__shortcuts button")?.textContent).toContain("Open folder");
    expect(
      [...host.querySelectorAll(".nt-board__shortcuts button")].some((el) =>
        el.textContent?.includes("Create worktree"),
      ),
    ).toBe(false);
    expect([...host.querySelectorAll(".row .row__name")].map((el) => el.textContent)).toEqual([
      "alpha",
    ]);
    expect(host.querySelector(".gsep")).not.toBeNull();
    // The retired config view (2026-08-16) has no mount left anywhere.
    expect(host.querySelector(".board-config")).toBeNull();
    expect(host.querySelector(".achip")).toBeNull();
    expect(host.querySelector(".lgrid")).toBeNull();
  });

  it("empty recents renders no list — composer and shortcuts only", async () => {
    await mount();

    expect(host.querySelector(".nt-board")).not.toBeNull();
    expect(host.querySelector(".nt-board__shortcuts button")).not.toBeNull();
    expect(host.querySelectorAll(".row")).toHaveLength(0);
    expect(host.querySelector(".board-home__recents")).toBeNull();
  });

  it("one click opens the recent with its remembered preset and agent", async () => {
    // Non-empty detection matters here: against an EMPTY list a dropped
    // `null` would fall back to `null` too, and the assertion below would
    // pass without proving the remembered Shell was carried at all.
    detected = [{ name: "claude", path: "/usr/local/bin/claude" }];
    presetsData.value = {
      version: PRESETS_VERSION,
      presets: [{ id: "p-grid", name: "Grid", layout: { type: "leaf" } }],
    };
    workspacesData.value = {
      version: WORKSPACES_VERSION,
      recents: [
        {
          path: "/w/beta",
          lastOpenedAt: NOW,
          lastPresetId: "p-grid",
          lastAgent: null,
        },
      ],
    };
    const onStartTask = vi.fn(async () => "sent" as LaunchTaskOutcome);
    await mount(onStartTask);

    const row = host.querySelector<HTMLButtonElement>(".row__open");
    await act(async () => {
      row?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    // The seed resolution is two awaits deep (liveness, then the agent probe),
    // which is what `settle` exists for.
    await settle();

    // Reversed on purpose (design §4.1): the row fills the Workspace field and
    // nothing else. A remembered Shell-only open no longer starts anything,
    // because selecting a workspace is not a launch any more.
    expect(onStartTask).not.toHaveBeenCalled();
    expect(newTaskDraft.value.workspacePath).toBe("/w/beta");
  });

  it("seeds the remembered agent once the probe answers", async () => {
    let release!: () => void;
    detectGate = new Promise<void>((resolve) => {
      release = resolve;
    });
    detected = [{ name: "claude", path: "/usr/local/bin/claude" }];
    workspacesData.value = {
      version: WORKSPACES_VERSION,
      recents: [{ path: "/w/beta", lastOpenedAt: NOW, lastAgent: "claude" }],
    };
    await mount();

    const row = host.querySelector<HTMLButtonElement>(".row__open");
    await act(async () => {
      row?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    // The probe still gates the answer, for the same reason it always did: an
    // empty agent list would resolve the seed to nothing.
    expect(newTaskDraft.value.agentId).toBeNull();

    await act(async () => {
      release();
      await detectGate;
    });
    await settle();

    expect(newTaskDraft.value.agentId).toBe("claude");
    expect(newTaskDraft.value.workspacePath).toBe("/w/beta");
  });

  it("keeps the old draft unlaunchable until a new workspace selection resolves", async () => {
    let releaseDirs!: () => void;
    dirsGate = new Promise<void>((resolve) => {
      releaseDirs = resolve;
    });
    detected = [{ name: "claude", path: "/usr/local/bin/claude" }];
    seed(["/w/new"]);
    newTaskDraft.value = {
      ...EMPTY_DRAFT,
      workspacePath: "/w/old",
      agentId: "claude",
      prompt: "ship the old workspace",
    };
    const onStartTask = vi.fn(async () => "sent" as LaunchTaskOutcome);
    await mount(onStartTask);
    await act(async () => {
      await Promise.resolve();
    });

    host.querySelector<HTMLButtonElement>(".row__open")?.click();
    await act(async () => {
      await Promise.resolve();
    });

    const primary = host.querySelector<HTMLButtonElement>(".nt-primary-action");
    expect(primary?.disabled).toBe(true);
    primary?.click();
    expect(onStartTask).not.toHaveBeenCalled();

    await act(async () => {
      releaseDirs();
      await dirsGate;
    });
    await settle();
    expect(newTaskDraft.value.workspacePath).toBe("/w/new");
  });

  it("does not let a selection that outlives the board retarget the shared draft", async () => {
    let releaseDirs!: () => void;
    dirsGate = new Promise<void>((resolve) => {
      releaseDirs = resolve;
    });
    detected = [{ name: "claude", path: "/usr/local/bin/claude" }];
    seed(["/w/stale"]);
    await mount();
    await act(async () => {
      await Promise.resolve();
    });

    host.querySelector<HTMLButtonElement>(".row__open")?.click();
    await act(async () => {
      await Promise.resolve();
      render(null, host);
    });
    newTaskDraft.value = {
      ...EMPTY_DRAFT,
      workspacePath: "/w/quick-launch",
      agentId: "claude",
      prompt: "keep this task",
    };

    await act(async () => {
      releaseDirs();
      await dirsGate;
    });
    await settle();

    expect(newTaskDraft.value.workspacePath).toBe("/w/quick-launch");
    expect(newTaskDraft.value.prompt).toBe("keep this task");
  });

  it("puts the caret in the prompt, not on the board shell", async () => {
    // Quick Launch has always focused its textarea, and the two surfaces share
    // one draft: a board that asks "describe the outcome" and then drops every
    // keystroke was the odd one out (DL-32.1).
    seed(["/w/alpha"]);
    await mount();

    expect(document.activeElement?.tagName).toBe("TEXTAREA");
  });

  it("opens on the newest live workspace with its agent already chosen", async () => {
    // Spec §5 and §7. Before this the board opened with every field empty and
    // a red "Pick a folder to work in" over an untouched composer, while the
    // answer was sitting in the first row of its own recents list.
    detected = [{ name: "claude", path: "/usr/local/bin/claude" }];
    workspacesData.value = {
      version: WORKSPACES_VERSION,
      recents: [
        { path: "/w/beta", lastOpenedAt: NOW, lastAgent: "claude" },
        { path: "/w/alpha", lastOpenedAt: NOW - 1 },
      ],
    };
    await mount();
    await settle();

    expect(newTaskDraft.value.workspacePath).toBe("/w/beta");
    expect(newTaskDraft.value.agentId).toBe("claude");
    // Filling a field is not an event: the board says nothing about it.
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.querySelector('[role="status"]')).toBeNull();
  });

  it("does not seed a starred agent that is not on PATH", async () => {
    // Star an agent, uninstall it, open the board: seeding it anyway would
    // paint "That agent is not on your PATH" over an untouched composer —
    // the resting alarm this whole change exists to remove. Spec §7 falls to
    // the first runnable agent instead.
    detected = [{ name: "codex", path: "/usr/local/bin/codex" }];
    settings.value = { ...DEFAULT_SETTINGS, defaultAgent: "claude" };
    seed(["/w/alpha"]);
    await mount();
    await settle();

    expect(newTaskDraft.value.agentId).toBe("codex");
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });

  it("passes over a workspace that is gone, and says nothing about it", async () => {
    detected = [{ name: "claude", path: "/usr/local/bin/claude" }];
    seed(["/w/ghost", "/w/alpha"]);
    missingPaths.add("/w/ghost");
    await mount();
    await settle();

    expect(newTaskDraft.value.workspacePath).toBe("/w/alpha");
    // The missing-folder notice belongs to a folder the user PRESSED.
    expect(host.querySelector('[role="status"]')).toBeNull();
  });

  it("prefers the active tab's workspace over the newest recent", async () => {
    detected = [{ name: "claude", path: "/usr/local/bin/claude" }];
    seed(["/w/alpha"]);
    await mount(undefined, { contextWorkspacePath: "/w/live" });
    await settle();

    expect(newTaskDraft.value.workspacePath).toBe("/w/live");
  });

  it("never overwrites a workspace the draft already names", async () => {
    detected = [{ name: "claude", path: "/usr/local/bin/claude" }];
    seed(["/w/alpha"]);
    // A draft carried in from Quick Launch, or left from an abandoned attempt.
    newTaskDraft.value = withWorkspace(EMPTY_DRAFT, "/w/kept");
    await mount();
    await settle();

    expect(newTaskDraft.value.workspacePath).toBe("/w/kept");
  });

  it("a missing folder says so instead of selecting it", async () => {
    seed(["/w/ghost"]);
    missingPaths.add("/w/ghost");
    await mount();

    const disclosure = host.querySelector<HTMLButtonElement>(".board-home__missing-toggle");
    act(() => disclosure?.click());
    const row = host.querySelector<HTMLButtonElement>(".row__open");
    await act(async () => {
      row?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(newTaskDraft.value.workspacePath).toBeNull();
    expect(host.querySelector('[role="status"]')?.textContent).toContain("ghost is missing");
  });

  it("a failed launch is said on the composer — its only place to say it", async () => {
    seed(["/w/alpha"]);
    // A launch needs a runnable agent, or the primary action is correctly
    // disabled and there is nothing to fail.
    detected = [{ name: "claude", path: "/usr/local/bin/claude" }];
    const onStartTask = vi.fn(async () => "spawn-failed" as LaunchTaskOutcome);
    await mount(onStartTask);

    await act(async () => {
      host
        .querySelector<HTMLButtonElement>(".row__open")
        ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await settle();
    // `Open agent first` ignores the prompt, so this exercises the launch
    // path without also having to fill the composer.
    await act(async () => {
      host.querySelector<HTMLButtonElement>(".nt-secondary-action")?.click();
    });
    await settle();

    const notice = host.querySelector('[role="status"]');
    expect(notice?.textContent).toContain("Couldn't start a session here");
  });

  it("blocks a second launch while the other launcher surface owns the operation", async () => {
    detected = [{ name: "claude", path: "/usr/local/bin/claude" }];
    newTaskDraft.value = {
      ...EMPTY_DRAFT,
      workspacePath: "/w/alpha",
      agentId: "claude",
      prompt: "ship it",
    };
    const onStartTask = vi.fn(async () => "sent" as LaunchTaskOutcome);
    await mount(onStartTask, { externalPending: "sending-prompt" });
    await settle();

    const primary = host.querySelector<HTMLButtonElement>(".nt-primary-action");
    expect(primary?.disabled).toBe(true);
    expect(primary?.textContent).toContain("Starting agent and staging task");
    await act(async () => primary?.click());
    expect(onStartTask).not.toHaveBeenCalled();
  });

  it("consumes the folder shortcut without changing the draft while another launcher is busy", async () => {
    pickedFolder = "/w/other";
    await mount(undefined, { externalPending: "sending-prompt" });

    const event = new KeyboardEvent("keydown", {
      key: "o",
      metaKey: true,
      bubbles: true,
      cancelable: true,
    });
    await act(async () => {
      host.querySelector<HTMLDivElement>(".open-board")?.dispatchEvent(event);
    });
    await settle();

    expect(event.defaultPrevented).toBe(true);
    expect(newTaskDraft.value.workspacePath).toBeNull();
  });

  it("keeps a staged task on the board and points to the opened agent", async () => {
    detected = [{ name: "claude", path: "/usr/local/bin/claude" }];
    seed(["/w/alpha"]);
    const onStartTask = vi.fn(async () => "prompt-pending" as LaunchTaskOutcome);
    const onFocusOpenedAgent = vi.fn();
    await mount(onStartTask, { canFocusOpenedAgent: true, onFocusOpenedAgent });
    await settle();

    const textarea = host.querySelector<HTMLTextAreaElement>("textarea");
    if (textarea === null) throw new Error("no task prompt");
    await act(async () => {
      textarea.value = "ship it";
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => host.querySelector<HTMLButtonElement>(".nt-primary-action")?.click());
    await settle();

    expect(host.querySelector(".open-board")).not.toBeNull();
    expect(host.textContent).toContain("focus that pane and press Enter to send it");
    expect(host.textContent).not.toContain("Retry delivery");
    const focus = Array.from(host.querySelectorAll<HTMLButtonElement>("button")).find(
      (button) => button.textContent === "Focus opened agent",
    );
    focus?.click();
    expect(onFocusOpenedAgent).toHaveBeenCalledTimes(1);
  });

  it("retries the original delivery callback instead of launching again", async () => {
    detected = [{ name: "claude", path: "/usr/local/bin/claude" }];
    seed(["/w/alpha"]);
    const onStartTask = vi.fn(async () => "prompt-failed" as LaunchTaskOutcome);
    const onRetryDelivery = vi.fn(async () => "prompt-pending" as LaunchTaskOutcome);
    await mount(onStartTask, { canRetryDelivery: true, onRetryDelivery });
    await settle();

    const textarea = host.querySelector<HTMLTextAreaElement>("textarea");
    if (textarea === null) throw new Error("no task prompt");
    await act(async () => {
      textarea.value = "ship it";
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => host.querySelector<HTMLButtonElement>(".nt-primary-action")?.click());
    await settle();
    const retry = Array.from(host.querySelectorAll<HTMLButtonElement>("button")).find(
      (button) => button.textContent === "Retry delivery",
    );
    await act(async () => retry?.click());
    await settle();

    expect(onStartTask).toHaveBeenCalledTimes(1);
    expect(onRetryDelivery).toHaveBeenCalledTimes(1);
  });

  it("withdraws retry guidance when editing invalidates the original attempt", async () => {
    detected = [{ name: "claude", path: "/usr/local/bin/claude" }];
    seed(["/w/alpha"]);
    const onStartTask = vi.fn(async () => "prompt-failed" as LaunchTaskOutcome);
    await mount(onStartTask, { canRetryDelivery: true, canFocusOpenedAgent: true });
    await settle();

    const textarea = host.querySelector<HTMLTextAreaElement>("textarea");
    if (textarea === null) throw new Error("no task prompt");
    await act(async () => {
      textarea.value = "ship it";
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await settle();
    await act(async () => host.querySelector<HTMLButtonElement>(".nt-primary-action")?.click());
    await settle();
    expect(host.textContent).toContain("retry delivery");

    await mount(onStartTask, { canRetryDelivery: false, canFocusOpenedAgent: false });
    await settle();

    expect(host.textContent).not.toContain("retry delivery");
  });

  it("opens session history as a dedicated subview and Escape returns Home", async () => {
    await mount(undefined, { canBrowseSessions: true });

    act(() => {
      host.querySelector<HTMLButtonElement>(".nt-board__shortcuts button:last-child")?.click();
    });
    expect(host.querySelector(".board-sessions")).not.toBeNull();
    expect(host.querySelector(".nt-board")).toBeNull();

    await keydown({ key: "Escape" });
    expect(host.querySelector(".board-sessions")).toBeNull();
    expect(host.querySelector(".nt-board")).not.toBeNull();
  });

  it("Escape cancels the board from home", async () => {
    seed(["/w/alpha"]);
    const onCancel = vi.fn();
    await act(async () => {
      render(
        <OpenBoard
          // Production hides the prompt behind `TASK_PROMPT_STAGING_ENABLED`;
          // these views keep it wired so the staged path stays covered.
          promptStaging
          contextWorkspacePath={null}
          canCancel={true}
          canBrowseSessions={false}
          openWorkspacePaths={new Set()}
          onCancel={onCancel}
          onStartTask={async () => "sent"}
          onOpenAgent={async () => "started"}
          canRetryDelivery={false}
          canFocusOpenedAgent={false}
          hasUserDraftContent={false}
          onRetryDelivery={async () => "prompt-not-sent"}
          onFocusOpenedAgent={() => {}}
          onClearDraft={() => {}}
          onManageAgents={() => {}}
          onResumeSession={async () => true}
        />,
        host,
      );
    });

    await keydown({ key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
  it("runs the clicked card in the selected folder using that agent's defaults", async () => {
    seed(["/w/alpha"]);
    detected = [
      { name: "claude", path: "/usr/bin/claude" },
      { name: "codex", path: "/usr/bin/codex" },
    ];
    settings.value = {
      ...DEFAULT_SETTINGS,
      agentRuntimeDefaults: { codex: { model: "chosen-model", effort: "high" } },
    };
    newTaskDraft.value = {
      ...EMPTY_DRAFT,
      workspacePath: "/w/alpha",
      agentId: "claude",
      modelId: "opus",
      reasoningEffort: "low",
    };
    const launch = vi.fn(async (): Promise<LaunchTaskOutcome> => "started");
    const start = vi.fn(async (): Promise<LaunchTaskOutcome> => "sent");
    await mount(start, { promptStaging: false, onOpenAgent: launch });
    await act(async () => {
      host.querySelector<HTMLButtonElement>('[aria-label="Run Codex"]')!.click();
    });
    expect(launch).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
    expect(launch.mock.calls[0]).toEqual([
      expect.objectContaining({
        workspacePath: "/w/alpha",
        agentId: "codex",
        modelId: "chosen-model",
        reasoningEffort: null,
      }),
    ]);
  });

  it("opens a shell from the Terminal card without needing an agent or touching the draft", async () => {
    seed(["/w/alpha"]);
    detected = [];
    newTaskDraft.value = { ...EMPTY_DRAFT, workspacePath: "/w/alpha", agentId: "claude" };
    const launch = vi.fn(async (): Promise<LaunchTaskOutcome> => "started");
    const start = vi.fn(async (): Promise<LaunchTaskOutcome> => "sent");
    await mount(start, { promptStaging: false, onOpenAgent: launch });
    await act(async () => {
      host.querySelector<HTMLButtonElement>('[aria-label="Run Terminal"]')!.click();
    });
    expect(launch).toHaveBeenCalledTimes(1);
    expect(launch.mock.calls[0]).toEqual([
      expect.objectContaining({ workspacePath: "/w/alpha", agentId: "deck:terminal" }),
    ]);
    expect(newTaskDraft.value.agentId).toBe("claude");
  });

  it("double-clicking a recent selects it, then opens it with its agent", async () => {
    seed(["/w/alpha"]);
    detected = [{ name: "claude", path: "/usr/bin/claude" }];
    newTaskDraft.value = { ...EMPTY_DRAFT };
    const launch = vi.fn(async (): Promise<LaunchTaskOutcome> => "started");
    const start = vi.fn(async (): Promise<LaunchTaskOutcome> => "sent");
    await mount(start, { promptStaging: false, onOpenAgent: launch });
    const row = host.querySelector<HTMLButtonElement>(".row__open")!;
    await act(async () => {
      row.click();
      row.click();
      row.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    });
    await vi.waitFor(() => expect(launch).toHaveBeenCalledTimes(1));
    expect(launch.mock.calls[0]).toEqual([
      expect.objectContaining({ workspacePath: "/w/alpha", agentId: "claude" }),
    ]);
  });

  it("selects a dropped folder without launching, then runs in that folder", async () => {
    seed([]);
    detected = [{ name: "claude", path: "/usr/bin/claude" }];
    vi.stubGlobal("__deckHost", {
      getPathForFile: () => "/w/dropped folder",
      grantDroppedWorkspace: vi.fn().mockResolvedValue("/w/dropped folder"),
    });
    const launch = vi.fn(async (): Promise<LaunchTaskOutcome> => "started");
    await mount(launch, { promptStaging: false });
    const event = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "dataTransfer", {
      value: { types: ["Files"], files: [new File([], "folder")] },
    });
    await act(async () => {
      host.querySelector(".open-board")!.dispatchEvent(event);
    });
    await settle();
    expect(newTaskDraft.value.workspacePath).toBe("/w/dropped folder");
    expect(workspacesData.value.recents.map((entry) => entry.path)).toEqual(["/w/dropped folder"]);
    expect(launch).not.toHaveBeenCalled();
    await act(async () => {
      host.querySelector<HTMLButtonElement>('[aria-label="Run Claude Code"]')!.click();
    });
    expect(launch.mock.calls[0]).toEqual([
      expect.objectContaining({ workspacePath: "/w/dropped folder", agentId: "claude" }),
    ]);
    vi.unstubAllGlobals();
  });

  it("saves a mixed batch once per root and preserves the prompt and explicit agent", async () => {
    await initWorkspaces();
    seed(["/w/alpha"]);
    detected = [{ name: "claude", path: "/usr/bin/claude" }];
    newTaskDraft.value = {
      ...EMPTY_DRAFT,
      workspacePath: "/w/alpha",
      prompt: "Keep this task",
      agentId: "claude",
    };
    vi.stubGlobal("__deckHost", {
      getPathForFile: (file: File) => file.name,
      grantDroppedWorkspace: vi.fn(async (file: File) =>
        file.name === "new.txt" ? "/w/new" : "/w/alpha",
      ),
    });
    const launch = vi.fn(async (): Promise<LaunchTaskOutcome> => "started");
    await mount(launch);
    await settle();
    const performDrop = async () => {
      const event = new Event("drop", { bubbles: true, cancelable: true });
      Object.defineProperty(event, "dataTransfer", {
        value: {
          types: ["Files"],
          files: ["new.txt", "alpha", "alpha.txt"].map((name) => new File([], name)),
        },
      });
      await act(async () => {
        host.querySelector(".open-board")!.dispatchEvent(event);
      });
      await settle();
    };
    await performDrop();
    await performDrop();
    expect(workspacesData.value.recents.map((entry) => entry.path)).toEqual(["/w/new", "/w/alpha"]);
    expect(newTaskDraft.value).toMatchObject({
      workspacePath: "/w/new",
      prompt: "Keep this task",
      agentId: "claude",
    });
    expect(launch).not.toHaveBeenCalled();
  });

  it("keeps a rejected launch retryable and prevents duplicate activation", async () => {
    seed(["/w/alpha"]);
    detected = [{ name: "claude", path: "/usr/bin/claude" }];
    let reject!: (reason: Error) => void;
    const launch = vi.fn(
      () =>
        new Promise<LaunchTaskOutcome>((_, fail) => {
          reject = fail;
        }),
    );
    await mount(launch, { promptStaging: false });
    await settle();
    const run = host.querySelector<HTMLButtonElement>('[aria-label="Run Claude Code"]')!;
    act(() => {
      run.click();
      run.click();
    });
    expect(launch).toHaveBeenCalledTimes(1);
    await act(async () => {
      reject(new Error("launch failed"));
    });
    expect(host.querySelector('[role="alert"]')?.textContent).toContain("Couldn't start the agent");
    expect(run.disabled).toBe(false);
  });
  it("blocks launching the previous folder until a dropped folder finishes validation", async () => {
    seed(["/w/previous"]);
    detected = [{ name: "claude", path: "/usr/bin/claude" }];
    newTaskDraft.value = {
      ...EMPTY_DRAFT,
      workspacePath: "/w/previous",
      agentId: "claude",
      prompt: "Do not send this old draft",
    };
    const start = vi.fn(async (): Promise<LaunchTaskOutcome> => "sent");
    const launch = vi.fn(async (): Promise<LaunchTaskOutcome> => "started");
    const pendingChanged = vi.fn();
    await mount(start, {
      promptStaging: false,
      onOpenAgent: launch,
      onPendingChange: pendingChanged,
    });
    await settle();
    let finish!: () => void;
    dirsGate = new Promise((resolve) => {
      finish = resolve;
    });
    vi.stubGlobal("__deckHost", {
      getPathForFile: () => "/w/new folder",
      grantDroppedWorkspace: vi.fn(async () => {
        await dirsGate;
        return "/w/new folder";
      }),
    });
    const event = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "dataTransfer", {
      value: { types: ["Files"], files: [new File([], "folder")] },
    });
    act(() => {
      host.querySelector(".open-board")!.dispatchEvent(event);
    });
    const run = host.querySelector<HTMLButtonElement>('[aria-label="Run Claude Code"]')!;
    expect(run.disabled).toBe(true);
    expect(pendingChanged).toHaveBeenLastCalledWith(true);
    act(() => run.click());
    expect(launch).not.toHaveBeenCalled();
    expect(newTaskDraft.value.workspacePath).toBe("/w/previous");
    await act(async () => {
      finish();
    });
    await settle();
    expect(run.disabled).toBe(false);
    expect(pendingChanged).toHaveBeenLastCalledWith(false);
    await act(async () => run.click());
    expect(launch.mock.calls).toEqual([
      [expect.objectContaining({ workspacePath: "/w/new folder", agentId: "claude" })],
    ]);
    expect(start).not.toHaveBeenCalled();
  });

  it("recovers and shows a notice when retrying delivery rejects", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      detected = [{ name: "claude", path: "/usr/bin/claude" }];
      seed(["/w/alpha"]);
      let rejectFirst!: (reason: Error) => void;
      const onRetryDelivery = vi
        .fn<() => Promise<LaunchTaskOutcome>>()
        .mockImplementationOnce(
          () =>
            new Promise<LaunchTaskOutcome>((_, fail) => {
              rejectFirst = fail;
            }),
        )
        .mockResolvedValueOnce("prompt-pending");
      const pendingChanged = vi.fn();
      await mount(undefined, {
        canRetryDelivery: true,
        onRetryDelivery,
        onPendingChange: pendingChanged,
      });
      await settle();

      const retry = Array.from(host.querySelectorAll<HTMLButtonElement>("button")).find(
        (button) => button.textContent === "Retry delivery",
      )!;
      act(() => {
        retry.click();
        retry.click();
      });
      expect(onRetryDelivery).toHaveBeenCalledTimes(1);
      expect(retry.disabled).toBe(true);
      expect(pendingChanged).toHaveBeenLastCalledWith(true);

      await act(async () => {
        rejectFirst(new Error("ipc disconnected"));
      });
      await settle();

      expect(retry.disabled).toBe(false);
      expect(pendingChanged).toHaveBeenLastCalledWith(false);
      expect(host.querySelector('[role="status"]')?.textContent).toContain(
        "Couldn't hand the task to the agent",
      );

      await act(async () => {
        retry.click();
      });
      await settle();

      expect(onRetryDelivery).toHaveBeenCalledTimes(2);
      expect(retry.disabled).toBe(false);
    } finally {
      warn.mockRestore();
    }
  });

  it("recovers and shows a notice when resuming a past session rejects", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const entry: SessionEntry = {
        agent: "claude",
        sessionId: "sess-1",
        cwd: "/w/alpha",
        lastActivityMs: NOW,
        title: "Fix retry flow",
        sourcePath: "/Users/dev/.claude/projects/alpha/sess-1.jsonl",
      };
      sessionEntries.value = [entry];

      let rejectFirst!: (reason: Error) => void;
      const onResumeSession = vi
        .fn<(session: SessionEntry) => Promise<boolean>>()
        .mockImplementationOnce(
          () =>
            new Promise<boolean>((_, fail) => {
              rejectFirst = fail;
            }),
        )
        .mockResolvedValueOnce(true);
      const pendingChanged = vi.fn();

      await mount(undefined, {
        canBrowseSessions: true,
        onResumeSession,
        onPendingChange: pendingChanged,
      });
      await settle();

      act(() => {
        host.querySelector<HTMLButtonElement>(".nt-board__shortcuts button:last-child")?.click();
      });
      const resume = host.querySelector<HTMLButtonElement>(".session-row__resume")!;
      act(() => {
        resume.click();
        resume.click();
      });
      expect(onResumeSession).toHaveBeenCalledTimes(1);
      expect(pendingChanged).toHaveBeenLastCalledWith(true);

      await act(async () => {
        rejectFirst(new Error("resume exploded"));
      });
      await settle();

      expect(pendingChanged).toHaveBeenLastCalledWith(false);
      expect(host.querySelector('[role="status"]')?.textContent).toContain(
        "Couldn't resume that session",
      );

      await act(async () => {
        resume.click();
      });
      await settle();

      expect(onResumeSession).toHaveBeenCalledTimes(2);
      expect(pendingChanged).toHaveBeenLastCalledWith(false);
    } finally {
      warn.mockRestore();
    }
  });
});
