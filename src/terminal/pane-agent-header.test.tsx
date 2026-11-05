// @vitest-environment jsdom
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tabViews, type PaneView } from "./tabs-store";
import { paneTails } from "./session-tail-store";
import { mountPaneAgentHeader, paneHeaderTitle } from "./pane-agent-header";
import { sessionEntries } from "../sessions/sessions-store";
import { initializeDesktopEnvironment, resetDesktopEnvironmentForTests } from "../lib/platform";
import { DEFAULT_SETTINGS } from "../settings/settings-schema";
import { settings } from "../settings/settings-store";
import { detectedAgents } from "./agent-detection-store";
import { waitUntil } from "../ui/controls/preset-test-kit";
import type { SessionEntry } from "../lib/session-history";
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
  it("draws no buttons: no Effort picker and no split, expand or close actions", () => {
    expect(element.querySelector("button")).toBeNull();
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
  const title = () => element.querySelector(".pane-agent-header__title")?.textContent;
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

    it("shows the logo, the name, the title and the state mark and word, in the mock's order", () => {
      expect(element.querySelector(".pane-agent-header__logo")).not.toBeNull();
      expect(name()).toBe("Claude");
      expect(mark()).toBe("idle");
      // The name stays the name; the sentence is the title beside it (MPR-4).
      expect(name()).not.toContain("Checking launch behavior");
      expect(title()).toBe("Checking launch behavior");
      expect(element.querySelector(".pane-agent-header__status")?.textContent).toBe("Ready");
      const order = [...element.querySelector(".pane-agent-header")!.children].map(
        (child) => child.className.split(" ")[0] || child.tagName,
      );
      expect(order.indexOf("pane-agent-header__identity")).toBeLessThan(
        order.indexOf("pane-agent-header__name"),
      );
      expect(order.indexOf("pane-agent-header__name")).toBeLessThan(
        order.indexOf("pane-agent-header__title"),
      );
      expect(order.indexOf("pane-agent-header__title")).toBeLessThan(
        order.indexOf("pane-agent-header__status"),
      );
      expect(order.indexOf("pane-agent-header__status")).toBeLessThan(
        order.indexOf("pane-agent-header__more"),
      );
    });

    it("hides the visible title from a screen reader, which reads the state and sentence once", () => {
      expect(element.querySelector(".pane-agent-header__title")?.getAttribute("aria-hidden")).toBe(
        "true",
      );
      expect(sentence()).toBe("No signal. Checking launch behavior");
    });

    it("prints no title when the app has none, and keeps the line's free width", () => {
      act(() => {
        paneTails.value = new Map();
      });
      expect(title()).toBe("");
      expect(element.querySelector(".pane-agent-header__title")).not.toBeNull();
    });

    it("titles the pane as the rail row does: the tab's name, else the sentence, else the first prompt", () => {
      const session: SessionEntry = {
        agent: "claude",
        sessionId: "session-1",
        cwd: "/repo",
        lastActivityMs: 0,
        title: "  Fix the flaky\nlogin test ",
        sourcePath: "/s",
      };
      act(() => {
        sessionEntries.value = [session];
        paneTails.value = new Map();
      });
      expect(title()).toBe("Fix the flaky login test");

      act(() => {
        paneTails.value = new Map([[1, "Running tests"]]);
      });
      expect(title()).toBe("Running tests");

      act(() => {
        tabViews.value = [{ ...tabViews.value[0], name: "auth" }];
      });
      expect(title()).toBe("auth");
      sessionEntries.value = [];
    });

    it("pairs a session's title only with its own agent's pane", () => {
      act(() => {
        sessionEntries.value = [
          {
            agent: "codex",
            sessionId: "session-1",
            cwd: "/repo",
            lastActivityMs: 0,
            title: "Not this agent's",
            sourcePath: "/s",
          },
        ];
        paneTails.value = new Map();
      });
      expect(title()).toBe("");
      sessionEntries.value = [];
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

    it("draws one 24 more button at the end and no split, expand or close of its own", () => {
      const buttons = [...element.querySelectorAll("button")];
      expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual(["Pane menu"]);
      expect(buttons[0].closest(".pane-agent-header")?.lastElementChild).toBe(
        buttons[0].closest(".pane-agent-header__more"),
      );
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

describe("paneHeaderTitle", () => {
  it("prefers the tab's name, then the sentence, then the first prompt, and is null otherwise", () => {
    expect(paneHeaderTitle(" auth ", "Running tests", "Fix login")).toBe("auth");
    expect(paneHeaderTitle(null, " Running tests ", "Fix login")).toBe("Running tests");
    expect(paneHeaderTitle("  ", "", "Fix login")).toBe("Fix login");
    expect(paneHeaderTitle(null, "", null)).toBeNull();
  });
});
