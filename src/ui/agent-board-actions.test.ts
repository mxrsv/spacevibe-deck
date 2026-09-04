import { beforeEach, describe, expect, it, vi } from "vitest";
import { agentBoardSurfaceActive, openAgentBoard, resetAgentBoardStore } from "./agent-board-store";
import { boardPanelState, createBoardActions, type BoardActionDeps } from "./agent-board-actions";
import type { BoardCard } from "./agent-board-model";

/** The one card these cases select; every field is a placeholder but `paneId`. */
function card(paneId: number): BoardCard {
  return {
    paneId,
    tabIndex: 0,
    ordinal: paneId,
    rank: 1,
    agent: "claude",
    departed: false,
    state: "idle",
    name: "Agent 01",
    where: "deck · main",
    checkoutKey: "deck",
    checkout: "deck",
    branch: "main",
    directory: "~/deck",
    what: { kind: "none", text: "" },
    task: null,
    tail: null,
    up: "",
    changed: "1m",
    confidence: null,
    selected: true,
  };
}

/**
 * A full `BoardActionDeps` of spies — the harness the whole Board-action
 * family is written against. `App` has no render harness in this repo
 * (`app-policy.ts` says so in its own comment), so every action that reaches a
 * seam lives in the factory and is proven here. Tasks 11–14 extend this bag as
 * they add the seams their actions call.
 */
function fakeDeps(overrides: Partial<BoardActionDeps> = {}): BoardActionDeps {
  return {
    manager: null,
    openTaskLauncher: vi.fn(),
    notifySurfacesChanged: vi.fn(),
    focusActive: vi.fn(),
    setNotice: vi.fn(),
    setSending: vi.fn(),
    isSending: vi.fn(() => false),
    clearSelection: vi.fn(),
    selectedPaneId: vi.fn(() => null),
    // An absent `killForeground` is exactly what a host without the channel
    // looks like, so the default bag is the one that proves the optional call.
    pty: {},
    ...overrides,
  };
}

beforeEach(() => {
  // The store is a window-scoped singleton, so a board left open by one case
  // would decide the next one's answer.
  resetAgentBoardStore();
});

describe("createBoardActions", () => {
  it("routes New agent to the task launcher, not to a bare new tab", () => {
    const openTaskLauncher = vi.fn();
    createBoardActions(fakeDeps({ openTaskLauncher })).onNewAgent();
    expect(openTaskLauncher).toHaveBeenCalledTimes(1);
  });

  it("steps the board off the stage on Escape, tells TabManager and hands focus back", () => {
    const notifySurfacesChanged = vi.fn();
    const focusActive = vi.fn();
    openAgentBoard();

    createBoardActions(fakeDeps({ notifySurfacesChanged, focusActive })).onEscape();

    expect(agentBoardSurfaceActive.value).toBe(false);
    // A store-signal transition is invisible to `syncViews`, and the Board's
    // own root held DOM focus — leaving without either is the asymmetry the
    // chip's ✕ (`closeAgentBoardTab`) already avoids.
    expect(notifySurfacesChanged).toHaveBeenCalledTimes(1);
    expect(focusActive).toHaveBeenCalledTimes(1);
  });

  it("keeps the chip when Escape only takes the stage back", () => {
    openAgentBoard();
    createBoardActions(fakeDeps()).onEscape();
    // Escape is DL-34.9's second press, not ⌘W: the surface leaves the stage
    // and the chip stays in the strip.
    expect(agentBoardSurfaceActive.value).toBe(false);
  });
});

describe("onStop", () => {
  it("stops the agent without killing the pane", () => {
    const killForeground = vi.fn().mockResolvedValue(undefined);
    const closePaneAt = vi.fn();
    const deps = fakeDeps({
      pty: { killForeground },
      manager: {
        activateForAttention: vi.fn(),
        closePaneAt,
        injectIntoPane: vi.fn(),
      },
    });

    createBoardActions(deps).onStop(card(11));

    // Spec §5.6: the agent ends and the pane stays. A Stop that closed the pane
    // would take away the card it was pressed from.
    expect(killForeground).toHaveBeenCalledWith(11);
    expect(closePaneAt).not.toHaveBeenCalled();
  });

  it("does nothing, loudly or otherwise, on a host with no kill channel", () => {
    // The member is optional; the optional call is how "this host cannot do it"
    // is said, and it must not throw on the way past.
    expect(() => createBoardActions(fakeDeps()).onStop(card(11))).not.toThrow();
  });
});

describe("boardPanelState", () => {
  it("is not sending while no card is selected", () => {
    const deps = fakeDeps({ isSending: vi.fn(() => true) });
    expect(boardPanelState(deps, null).sending).toBe(false);
  });

  it("mirrors the in-flight flag for the selected card", () => {
    const deps = fakeDeps({ isSending: vi.fn(() => true) });
    expect(boardPanelState(deps, card(11)).sending).toBe(true);
  });
});
