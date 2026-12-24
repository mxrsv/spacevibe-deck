// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryPtyClient } from "./pty-client";
import { settings } from "../settings/settings-store";
import { DEFAULT_SETTINGS } from "../settings/settings-schema";
import { activeTabIndex, tabViews } from "./tabs-store";
import { initializeDesktopEnvironment, resetDesktopEnvironmentForTests } from "../lib/platform";
import { freshWindowFocusController, wire, processInfo } from "./tab-manager.fixtures";

vi.mock("../lib/native-notification", () => ({
  sendAgentNotification: vi.fn(),
}));

vi.mock("../telemetry/usage-counters", () => ({
  countAgentLaunch: vi.fn(),
}));

let windowFocus = freshWindowFocusController();

vi.mock("../host/window-host", () => ({
  getCurrentWebview: () => ({ onDragDropEvent: async () => () => {} }),
  getCurrentWindow: () => ({
    scaleFactor: async () => 1,
    close: async () => {},
    isFocused: async () => windowFocus.initialFocused,
    onFocusChanged: async (handler: (event: { payload: boolean }) => void) => {
      windowFocus.emitFocusChanged = (focused) => handler({ payload: focused });
      return windowFocus.unlistenFocus;
    },
  }),
}));

import { detectedAgents } from "./agent-detection-store";
import { countAgentLaunch } from "../telemetry/usage-counters";

function shellPty(...ids: number[]) {
  return createMemoryPtyClient({
    nextId: 1,
    infos: new Map(ids.map((id) => [id, processInfo(id, "/wt", "zsh", "idle-shell", null)])),
  });
}

describe("repo setup tab", () => {
  beforeEach(() => {
    windowFocus = freshWindowFocusController();
    settings.value = DEFAULT_SETTINGS;
    initializeDesktopEnvironment({ platform: "macos", homeDir: "/Users/dev" });
    tabViews.value = [];
    activeTabIndex.value = -1;
    detectedAgents.value = [];
    vi.mocked(countAgentLaunch).mockClear();
  });
  afterEach(() => {
    resetDesktopEnvironmentForTests();
  });

  it("spawns the token's pane in its own tab, off the journal and the launch count", async () => {
    const pty = shellPty(1, 2);
    const { tm } = wire(pty);
    await tm.openQuickAgent(null, "/repo");
    const ok = await tm.materialize({
      layout: null,
      cwds: ["/wt"],
      workspacePath: "/wt",
      setupRun: "run-1",
    });
    expect(ok).toBe(true);
    expect(pty.sessions.get(2)).toMatchObject({ cwd: "/wt", setupRun: "run-1" });
    expect(pty.sessions.get(1)).not.toHaveProperty("setupRun");
    expect(tabViews.value).toHaveLength(2);
    expect(tm.captureSession()).toHaveLength(1);
    expect(tm.captureSession()[0]?.workspacePath).toBe("/repo");
    expect(countAgentLaunch).not.toHaveBeenCalled();
    expect(pty.writes).toEqual([]);
    tm.dispose();
  });
});
