// @vitest-environment jsdom
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tabViews, type PaneView } from "./tabs-store";
import { paneTails } from "./session-tail-store";
import { mountPaneAgentHeader } from "./pane-agent-header";
import { registerPaneHeaderActions } from "./pane-header-actions";
import { initializeDesktopEnvironment, resetDesktopEnvironmentForTests } from "../lib/platform";
import { DEFAULT_SETTINGS } from "../settings/settings-schema";
import { settings } from "../settings/settings-store";
import { detectedAgents } from "./agent-detection-store";
import { waitUntil } from "../ui/controls/preset-test-kit";
vi.mock("../ui/controls/deck-icon", () => ({ DeckIcon: () => null }));

const pane: PaneView = {
  paneId: 1,
  agent: "claude",
  sessionId: "session-1",
  attention: "none",
  phase: "idle",
  hasRun: false,
  changedAt: 0,
};
const send = vi.fn<(data: string) => Promise<boolean>>();
const focus = vi.fn();
function publish(next: PaneView) {
  tabViews.value = [
    {
      key: 1,
      process: next.agent ?? "shell",
      name: null,
      dotColor: null,
      workspacePath: "/repo",
      agents: next.agent ? [next.agent] : [],
      agentBusy: false,
      unread: false,
      panes: [next],
    },
  ];
}
let element: HTMLDivElement;
let bar: HTMLDivElement;
let stop: () => void;
function mountHeader() {
  act(() => {
    stop = mountPaneAgentHeader(1, element, bar, { send, focus });
  });
}
beforeEach(() => {
  vi.stubGlobal("__deckHost", { invoke: vi.fn(), listen: vi.fn() });
  vi.resetAllMocks();
  send.mockResolvedValue(true);
  settings.value = DEFAULT_SETTINGS;
  publish(pane);
  paneTails.value = new Map([[1, "Checking launch behavior"]]);
  element = document.createElement("div");
  bar = document.createElement("div");
  bar.className = "pane__bar";
  element.append(bar);
  document.body.append(element);
  mountHeader();
});
afterEach(() => {
  act(() => stop());
  element.remove();
  tabViews.value = [];
  paneTails.value = new Map();
  settings.value = DEFAULT_SETTINGS;
  vi.unstubAllGlobals();
});
describe("agent pane header", () => {
  it("uses the same tail as the sidebar", () => {
    expect(element.textContent).toContain("Checking launch behavior");
    act(() => {
      paneTails.value = new Map([[1, "Running tests"]]);
    });
    expect(element.textContent).toContain("Running tests");
    act(() => publish({ ...pane, agent: null }));
    expect(element.classList.contains("pane--agent-header")).toBe(false);
  });
  it("draws the four pane actions and no Effort picker", () => {
    expect(
      [...element.querySelectorAll(".pane-agent-header__act")].map((button) =>
        button.getAttribute("aria-label"),
      ),
    ).toEqual(["Split vertically", "Split horizontally", "Focus expand", "Close pane"]);
    expect(element.textContent).not.toContain("Effort");
  });
  it("acts on its own pane, not the focused one", () => {
    const close = vi.fn();
    const dispose = registerPaneHeaderActions({ split: vi.fn(), toggleExpand: vi.fn(), close });
    const buttons = element.querySelectorAll<HTMLButtonElement>(".pane-agent-header__act");
    act(() => buttons[3].click());
    expect(close).toHaveBeenCalledWith(1);
    dispose();
  });
});
describe("shell pane header in a split tab", () => {
  const shell: PaneView = { ...pane, agent: null, sessionId: null };
  const sibling: PaneView = { ...shell, paneId: 2 };
  function publishPanes(panes: readonly PaneView[]) {
    tabViews.value = [{ ...tabViews.value[0], panes }];
  }
  beforeEach(() => {
    detectedAgents.value = [{ name: "claude", path: "/bin/claude" }];
    settings.value = { ...DEFAULT_SETTINGS, quickAgentIds: ["claude"] };
  });
  afterEach(() => {
    detectedAgents.value = [];
  });

  it("stays bare while the shell is alone in its tab", () => {
    act(() => publishPanes([shell]));
    expect(element.querySelector(".pane-quick-agents")).toBeNull();
    expect(element.classList.contains("pane--agent-header")).toBe(false);
  });

  it("offers the pinned agents once the tab holds two panes", () => {
    act(() => publishPanes([shell, sibling]));
    expect(element.classList.contains("pane--agent-header")).toBe(true);
    expect(
      [...element.querySelectorAll(".pane-quick-agents button")].map((button) =>
        button.getAttribute("aria-label"),
      ),
    ).toEqual(["Run Claude Code here"]);
  });

  it("types the agent's command into this pane's shell", async () => {
    act(() => publishPanes([shell, sibling]));
    await act(async () => {
      (element.querySelector(".pane-quick-agents button") as HTMLButtonElement).click();
    });
    expect(focus).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(expect.stringMatching(/^claude\b.*\r$/));
  });
});

describe("agent pane header on the flush stage (LAY-5, shellStage switch)", () => {
  const name = () => element.querySelector(".pane-agent-header__name")?.textContent;
  const sentence = () => element.querySelector(".pane-agent-header__message")?.textContent;
  const mark = () => element.querySelector("[data-state]")?.getAttribute("data-state");
  const republish = (next: PaneView = pane) => act(() => publish({ ...next }));

  afterEach(() => resetDesktopEnvironmentForTests());

  it("keeps the shipped header while the switch is off: logo and sentence, no name or mark", () => {
    expect(element.querySelector(".pane-agent-header__logo")).not.toBeNull();
    expect(name()).toBeUndefined();
    expect(mark()).toBeUndefined();
    act(() => {
      paneTails.value = new Map();
    });
    expect(sentence()).toBe("Claude");
  });

  describe("with the switch on", () => {
    beforeEach(() => {
      initializeDesktopEnvironment({
        platform: "macos",
        homeDir: "/home/test",
        isDevelopment: true,
      });
      republish();
    });

    it("shows the logo, the name and the state mark, and no sentence on the line", () => {
      expect(element.querySelector(".pane-agent-header__logo")).not.toBeNull();
      expect(name()).toBe("Claude");
      expect(mark()).toBe("idle");
      expect(element.querySelector(".pane-agent-header__name")?.textContent).not.toContain(
        "Checking launch behavior",
      );
    });

    // Owner, 2026-11-07: the mark alone, no state word printed beside it.
    it("prints no state word beside the mark", () => {
      const status = element.querySelector(".pane-agent-header__status");
      expect(status?.querySelector("[data-state]")).not.toBeNull();
      expect(status?.textContent?.trim()).toBe("");
    });

    it("keeps the state and the latest sentence as text a screen reader reads", () => {
      expect(sentence()).toBe("No signal. Checking launch behavior");
    });

    it("says only the state when the agent has not spoken, instead of printing its name twice", () => {
      act(() => {
        paneTails.value = new Map();
      });
      expect(name()).toBe("Claude");
      expect(sentence()).toBe("No signal");
    });

    const tip = () => document.body.querySelector('[data-slot="tooltip-content"]');
    async function hoverName() {
      await act(async () => {
        const target = element.querySelector(".pane-agent-header__name")!;
        for (const type of [
          "pointerover",
          "pointerenter",
          "pointermove",
          "mouseover",
          "mouseenter",
          "mousemove",
        ]) {
          target.dispatchEvent(new MouseEvent(type, { bubbles: true }));
        }
      });
      await waitUntil(() => tip() !== null, 2500);
    }

    it("shows the latest sentence in a tooltip on the name", async () => {
      await hoverName();
      expect(tip()?.textContent).toBe("Checking launch behavior");
    });

    it("shows the state word there when the agent has not spoken", async () => {
      act(() => {
        paneTails.value = new Map();
      });
      await hoverName();
      expect(tip()?.textContent).toBe("No signal");
    });

    it.each([
      ["working", { phase: "working" as const }],
      ["needs-input", { attention: "requested" as const }],
      ["unread", { attention: "completed" as const }],
      ["failed", { attention: "error" as const }],
    ])("marks a %s agent", (state, change) => {
      republish({ ...pane, ...change });
      expect(mark()).toBe(state);
    });

    it("sizes the mark through the pane header's token, and shows it at full ink even when Deck inferred the state", () => {
      republish({ ...pane, attention: "requested", confidence: "inferred" });
      const drawn = element.querySelector("[data-state]");
      expect(drawn?.getAttribute("data-surface")).toBe("pane");
      expect(drawn?.getAttribute("data-confidence")).toBe("explicit");
    });

    it("draws the four pane actions on an agent pane", () => {
      expect(element.querySelectorAll(".pane-agent-header__act")).toHaveLength(4);
    });

    it("leaves a shell pane's quick agents as they are", () => {
      const shell: PaneView = { ...pane, agent: null, sessionId: null };
      detectedAgents.value = [{ name: "claude", path: "/bin/claude" }];
      settings.value = { ...DEFAULT_SETTINGS, quickAgentIds: ["claude"] };
      act(() => {
        tabViews.value = [{ ...tabViews.value[0], panes: [shell, { ...shell, paneId: 2 }] }];
      });
      expect(element.querySelectorAll(".pane-quick-agents button")).toHaveLength(1);
      expect(name()).toBeUndefined();
      detectedAgents.value = [];
    });
  });
});
