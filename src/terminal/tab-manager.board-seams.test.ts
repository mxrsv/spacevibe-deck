// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PaneProcessInfo } from "../lib/process-info";
import type { Pane } from "./pane";
import type { CreatePaneFn } from "./pane-lifecycle";
import { activeTabIndex, tabViews, type PaneView } from "./tabs-store";
import { settings } from "../settings/settings-store";
import { DEFAULT_SETTINGS } from "../settings/settings-schema";
import { sendAgentNotification } from "../lib/native-notification";
import { initializeDesktopEnvironment, resetDesktopEnvironmentForTests } from "../lib/platform";
import {
  fakePane,
  flush,
  freshWindowFocusController,
  processInfo,
  setup,
} from "./tab-manager.fixtures";

// Task 23: the production-default notifier sends through this adapter. Mock
// it at the module boundary so NO test can ever reach the real Tauri
// `@tauri-apps/plugin-notification` API, regardless of the
// `agentNotifications` setting's value at the time.
vi.mock("../lib/native-notification", () => ({
  sendAgentNotification: vi.fn(),
}));

// init() installs the file-drop listener, which reaches into the Tauri window
// and webview. Stub them so init() can register the pty output listener the
// unread tracking hangs off of. Local to this file, not imported from
// tab-manager.fixtures.ts: `beforeEach` below reassigns `windowFocus`, and an
// ES import is a read-only live binding — reassigning it from outside its
// declaring module isn't legal.
let windowFocus = freshWindowFocusController();

vi.mock("../host/window-host", () => ({
  // `getCurrentWindow` and `getCurrentWebview` were separate Tauri modules and
  // are now one facade, so a single factory must supply both — two vi.mock
  // calls for the same path would silently keep only the last.
  getCurrentWebview: () => ({ onDragDropEvent: async () => () => {} }),
  getCurrentWindow: () => ({
    scaleFactor: async () => 1,
    close: async () => {},
    isFocused: async () => {
      if (windowFocus.isFocusedError) {
        throw windowFocus.isFocusedError;
      }
      return windowFocus.initialFocused;
    },
    onFocusChanged: async (handler: (event: { payload: boolean }) => void) => {
      if (windowFocus.onFocusChangedError) {
        throw windowFocus.onFocusChangedError;
      }
      windowFocus.emitFocusChanged = (focused) => handler({ payload: focused });
      return windowFocus.unlistenFocus;
    },
  }),
}));

beforeEach(() => {
  resetDesktopEnvironmentForTests();
  initializeDesktopEnvironment({ platform: "macos", homeDir: "/Users/dev" });
  document.body.innerHTML = "";
  // `tabViews`/`activeTabIndex` are window-scoped module globals, so a case
  // that forgot to reset them would read the previous case's tabs.
  tabViews.value = [];
  activeTabIndex.value = 0;
  windowFocus = freshWindowFocusController();
  settings.value = DEFAULT_SETTINGS;
  vi.mocked(sendAgentNotification).mockClear();
});

/**
 * The pane view at `[tab][pane]`. `TabView.panes` is optional — a view built
 * by a seed fixture predates the field — so every read needs a guard, and a
 * throw here names the missing pane instead of failing on `undefined`.
 */
function paneAt(tabIndex: number, paneIndex: number): PaneView {
  const pane = tabViews.value[tabIndex]?.panes?.[paneIndex];
  if (pane === undefined) {
    throw new Error(`no pane ${paneIndex} in tab ${tabIndex}`);
  }
  return pane;
}

/** One recognized `claude` pane, which is what opens the tracker's process gate. */
function agentInfos(...ids: readonly number[]): Map<number, PaneProcessInfo> {
  return new Map(ids.map((id) => [id, processInfo(id, "/repo", "claude", "agent", "claude")]));
}

/**
 * A pane factory that records what the manager did to each pane, over the
 * fixture's own `fakePane`.
 *
 * The `writes` map is what the cases below assert on, which is why the
 * override stays even though the fixture's own pane now accumulates a real
 * buffer: the buffer answers `serializeScrollback`, it does not report per-id
 * what was written.
 */
function recordingPanes(): {
  createPane: CreatePaneFn;
  writes: Map<number, string>;
  disposed: Set<number>;
} {
  const writes = new Map<number, string>();
  const disposed = new Set<number>();
  const createPane: CreatePaneFn = (id, _settings, events) => {
    const base = fakePane(id, events);
    const pane: Pane = {
      ...base,
      write(data) {
        writes.set(id, (writes.get(id) ?? "") + data);
      },
      // Kept in step with `write` above, so a pane built here answers its own
      // recorded output rather than the base fake's separate buffer.
      serializeScrollback() {
        return writes.get(id) ?? "";
      },
      dispose() {
        disposed.add(id);
        base.dispose();
      },
    };
    return pane;
  };
  return { createPane, writes, disposed };
}

/**
 * Spec §5.4/§5.5: selecting a Board card moves neither the tab nor the
 * manager's active pane, so the panel reads and writes a pane whose tab is
 * NOT on the stage. An earlier draft of the wiring plan added a
 * `selectPaneUnderSurface` seam on the theory that the panel's snapshot needs
 * the pane mounted — these cases are the experiment that decides it. If they
 * fail, the spec's selection model needs an amendment.
 */
describe("a pane in a tab that is not on the stage", () => {
  it("stays alive behind display:none and keeps taking output", async () => {
    const { createPane, writes, disposed } = recordingPanes();
    const { tm, pty } = setup({ infos: agentInfos(1, 2), deps: { createPane } });
    await tm.materialize({ layout: null, cwds: ["/repo"] });
    const hidden = tm.activePaneId() as number;
    await tm.materialize({ layout: null, cwds: ["/repo"] }); // tab 2 takes the stage
    await tm.init();
    await flush();

    // `TerminalManager.hide()` is `container.style.display = "none"` and
    // nothing else — the tab's xterm instances are never torn down.
    const stages = [...document.querySelectorAll<HTMLElement>(".tab-stage")];
    expect(stages.length).toBe(2);
    expect(stages[0].style.display).toBe("none");
    expect(stages[1].style.display).not.toBe("none");
    expect(disposed.has(hidden)).toBe(false);

    // Output that arrives while the tab is off the stage still reaches the
    // pane, so its buffer is current when the panel reads it.
    pty.emitOutput(hidden, "from the hidden tab\r\n");
    expect(writes.get(hidden)).toContain("from the hidden tab");
    // And the panel can READ it from there, which is the other half of the
    // experiment: no selection seam is needed because the snapshot resolves by
    // pane id, not through whichever tab holds the stage.
    expect(tm.serializePane(hidden, 20)).toContain("from the hidden tab");

    tm.dispose();
  });

  it("still accepts an injected reply", async () => {
    const { createPane } = recordingPanes();
    const { tm, pty } = setup({ infos: agentInfos(1, 2), deps: { createPane } });
    await tm.materialize({ layout: null, cwds: ["/repo"] });
    const hidden = tm.activePaneId() as number;
    await tm.materialize({ layout: null, cwds: ["/repo"] });
    await tm.init();
    await flush();

    // `pasteIntoPane` resolves through `life.panes.get(id)`, never through the
    // active tab — which is why the reply box needs no selection seam either.
    await expect(
      tm.injectIntoPane(hidden, "hello", { autoSend: false, expectedAgent: null }),
    ).resolves.toBe("pasted");
    await flush();
    expect(pty.writes.some((write) => write.id === hidden && write.data.includes("hello"))).toBe(
      true,
    );

    tm.dispose();
  });
});

describe("acknowledgePane", () => {
  it("clears one pane's attention and syncs the views", async () => {
    // `emitSignal` goes through the real `onAttentionSignal` wiring, and the
    // tracker's process gate only opens for a pane a poll recognised as an
    // agent — so `infos` must name one, and `init()` must have started the
    // poll before the signal arrives.
    const { tm, emitSignal } = setup({ infos: agentInfos(1) });
    await tm.materialize({ layout: null, cwds: ["/repo"] });
    await tm.init();
    await flush();
    const target = paneAt(0, 0).paneId;

    emitSignal(target, { kind: "requested", source: "osc-notification" });
    await flush();
    expect(paneAt(0, 0).attention).toBe("requested");

    tm.acknowledgePane(target);
    await flush();
    // `AttentionKind` is "none" | "completed" | "requested" | "warning" |
    // "error" — `"idle"` is the RAIL's word, not this layer's.
    expect(paneAt(0, 0).attention).toBe("none");

    tm.dispose();
  });

  it("resets the notifier's latch identity, so the next request notifies again", async () => {
    // The ack has to route through `maybeNotify`, the same choke point
    // `onPaneFocus` uses. That function dedupes on the LATCH IDENTITY it
    // keeps in `lastNotifiedKind`, and only a snapshot of "none" resets it —
    // so an ack that skipped the call would leave the key at "requested" and
    // the pane's NEXT request would be dropped as a phase-only re-emit. A
    // Board ack would then silently disable that pane's notifications.
    settings.value = { ...DEFAULT_SETTINGS, agentNotifications: true };
    windowFocus.initialFocused = false; // the notifier is background-only
    const { tm, emitSignal } = setup({ infos: agentInfos(1) });
    await tm.materialize({ layout: null, cwds: ["/repo"] });
    await tm.init();
    await flush();
    const target = paneAt(0, 0).paneId;

    emitSignal(target, { kind: "requested", source: "osc-notification" });
    await flush();
    expect(vi.mocked(sendAgentNotification).mock.calls.length).toBe(1);

    tm.acknowledgePane(target);
    await flush();
    emitSignal(target, { kind: "requested", source: "osc-notification" });
    await flush();
    expect(vi.mocked(sendAgentNotification).mock.calls.length).toBe(2);

    tm.dispose();
  });

  it("is a no-op for a pane this window does not hold", async () => {
    const { tm } = setup({ infos: agentInfos(1) });
    await tm.materialize({ layout: null, cwds: ["/repo"] });
    await tm.init();
    await flush();
    // Identity, not equality: `syncViews` always assigns a fresh array, so
    // the same reference is what proves no sync ran. `not.toThrow()` alone
    // cannot discriminate — `tracker.acknowledge` already answers null for an
    // unknown pane.
    const before = tabViews.value;
    expect(() => tm.acknowledgePane(9999)).not.toThrow();
    await flush();
    expect(tabViews.value).toBe(before);

    tm.dispose();
  });

  it("does not change the active tab", async () => {
    const { tm, emitSignal } = setup({ infos: agentInfos(1, 2) });
    await tm.materialize({ layout: null, cwds: ["/repo"] });
    await tm.materialize({ layout: null, cwds: ["/repo"] });
    await tm.init();
    await flush();
    const other = paneAt(0, 0).paneId;
    emitSignal(other, { kind: "requested", source: "osc-notification" });
    await flush();

    tm.acknowledgePane(other);
    await flush();
    // Spec §5.4: acknowledging from the Board moves neither the tab nor the
    // manager's active pane.
    expect(activeTabIndex.value).toBe(1);
    expect(paneAt(0, 0).attention).toBe("none");

    tm.dispose();
  });
});

describe("serializePane and paneAlive", () => {
  it("strips colour out of the snapshot", async () => {
    const { tm, pty } = setup({ infos: agentInfos(1) });
    await tm.materialize({ layout: null, cwds: ["/repo"] });
    await tm.init();
    await flush();
    const id = paneAt(0, 0).paneId;

    // A red word followed by a plain one. The escape is written as a JS
    // escape on purpose — a literal control byte in a test file is invisible
    // in a diff and unsearchable.
    pty.emitOutput(id, "\x1b[31mred\x1b[0m plain\r\n");

    const snapshot = tm.serializePane(id, 10);
    expect(snapshot).not.toBeNull();
    expect(snapshot).toContain("red plain");
    expect(snapshot).not.toContain("\x1b");

    tm.dispose();
  });

  it("keeps only the last rows, trailing blank ones trimmed", async () => {
    const { tm, pty } = setup({ infos: agentInfos(1) });
    await tm.materialize({ layout: null, cwds: ["/repo"] });
    await tm.init();
    await flush();
    const id = paneAt(0, 0).paneId;

    // The serialize addon answers the requested scrollback PLUS the whole
    // viewport, so the raw string runs past `lines` and usually ends in blank
    // rows. Spec §7.3: the panel shows the last N rows, trimmed.
    pty.emitOutput(id, "one\r\ntwo\r\nthree\r\nfour\r\n\r\n\r\n");

    expect(tm.serializePane(id, 2)).toBe("three\nfour");

    tm.dispose();
  });

  it("answers null for a pane no tab holds", async () => {
    const { tm } = setup({ infos: agentInfos(1) });
    await tm.materialize({ layout: null, cwds: ["/repo"] });
    await tm.init();
    await flush();

    expect(tm.serializePane(9999, 10)).toBeNull();
    expect(tm.paneAlive(9999)).toBe(false);

    tm.dispose();
  });

  it("still answers for a pane whose PTY exited, and paneAlive says it is gone", async () => {
    const { tm, pty } = setup({ infos: agentInfos(1) });
    await tm.materialize({ layout: null, cwds: ["/repo"] });
    await tm.init();
    await flush();
    const id = paneAt(0, 0).paneId;
    pty.emitOutput(id, "last words\r\n");
    // The before-check is the discriminator: without it, "an exited pane still
    // answers" passes trivially for a pane whose exit path never ran.
    expect(tm.paneAlive(id)).toBe(true);

    pty.emitExit(id);
    await flush();

    // The panel's whole job is showing what the agent last said — an exited
    // pane keeps its buffer, so `serializePane` is NOT gated on the exit.
    const snapshot = tm.serializePane(id, 40);
    expect(snapshot).toContain("last words");
    // `handleExit` writes its banner with a yellow SGR pair; the tab layer
    // strips it, which proves the exit path ran AND that stripping reaches
    // output the manager itself produced.
    expect(snapshot).toContain("[Session ended");
    expect(snapshot).not.toContain("\x1b");
    expect(tm.paneAlive(id)).toBe(false);

    tm.dispose();
  });
});
