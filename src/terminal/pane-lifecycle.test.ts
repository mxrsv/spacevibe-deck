import { describe, expect, it, vi } from "vitest";
import { leaf } from "../lib/split-tree";
import { DEFAULT_SETTINGS, type Settings } from "../settings/settings-schema";
import { createPaneLifecycle } from "./pane-lifecycle";
import type { Pane, PaneAttentionSignal, PaneEvents } from "./pane";
import { createMemoryPtyClient } from "./pty-client";
import { persistError } from "../chrome/events";
import { paneCwd } from "./pane-cwd";

function fakePane(id: number, events: PaneEvents): Pane & { focusCalls: number } {
  const focusCalls = { n: 0 };
  const pane: Pane & { focusCalls: number } = {
    id,
    element: {} as HTMLElement,
    search: {} as Pane["search"],
    focusCalls: 0,
    mount() {},
    suspendRenderer() {},
    resumeRenderer() {},
    write() {},
    cols: 80,
    rows: 24,
    flush() {
      return Promise.resolve();
    },
    serializeScrollback() {
      return "";
    },
    writeln() {},
    fit() {},
    clear() {},
    copySelection() {},
    hasSelection() {
      return false;
    },
    clearSelection() {},
    paste() {},
    pasteText(text) {
      return events.onData(id, text);
    },
    scrollPage() {},
    scrollToEdge() {},
    focus() {
      focusCalls.n += 1;
      pane.focusCalls = focusCalls.n;
      events.onFocus(id);
    },
    applySettings() {},
    setHeaderInfo() {},
    captureSelection() {
      return null;
    },
    restoreSelection() {},
    dispose() {},
  };
  return pane;
}

describe("createPaneLifecycle respawn", () => {
  it("does not focus the fresh pane (caller focuses after render/mount)", async () => {
    const pty = createMemoryPtyClient({ nextId: 1 });
    const made: Array<Pane & { focusCalls: number }> = [];
    const life = createPaneLifecycle({
      pty,
      getSettings: () => DEFAULT_SETTINGS as Settings,
      onWriteWhileExited() {},
      onFocus() {},
      createPane(id, _settings, events) {
        const pane = fakePane(id, events);
        made.push(pane);
        return pane;
      },
    });

    const old = await life.spawnPane();
    const tree = leaf(old.id);
    const result = await life.respawn(old.id, tree, old.id);

    expect(result).not.toBeNull();
    expect(result!.activeId).toBe(2);
    expect(made).toHaveLength(2);
    expect(made[1].focusCalls).toBe(0);
  });

  it("spends a setup token on the first spawn only; Enter-respawn is a plain shell", async () => {
    const pty = createMemoryPtyClient({ nextId: 1 });
    const life = createPaneLifecycle({
      pty,
      getSettings: () => DEFAULT_SETTINGS as Settings,
      onWriteWhileExited() {},
      onFocus() {},
      createPane(id, _settings, events) {
        return fakePane(id, events);
      },
    });
    const setupPane = await life.spawnPane("/wt", "token-1");
    expect(pty.sessions.get(setupPane.id)).toMatchObject({ setupRun: "token-1" });
    const result = await life.respawn(setupPane.id, leaf(setupPane.id), setupPane.id);
    expect(pty.sessions.get(result?.activeId ?? -1)).not.toHaveProperty("setupRun");
  });

  it("replaces the leaf id and removes the old pane from the map", async () => {
    const pty = createMemoryPtyClient({ nextId: 10 });
    const life = createPaneLifecycle({
      pty,
      getSettings: () => DEFAULT_SETTINGS as Settings,
      onWriteWhileExited() {},
      onFocus() {},
      createPane(id, _settings, events) {
        return fakePane(id, events);
      },
    });

    const old = await life.spawnPane("/tmp");
    const result = await life.respawn(old.id, leaf(old.id), old.id);
    expect(result?.tree).toEqual(leaf(11));
    expect(life.panes.has(10)).toBe(false);
    expect(life.panes.has(11)).toBe(true);
  });
});

describe("createPaneLifecycle write failures", () => {
  it("surfaces a failed keystroke write to the user", async () => {
    persistError.value = null;
    const pty = {
      ...createMemoryPtyClient({ nextId: 1 }),
      writePty: vi.fn().mockRejectedValue(new Error("session gone")),
    };
    const life = createPaneLifecycle({
      pty,
      getSettings: () => DEFAULT_SETTINGS as Settings,
      onWriteWhileExited() {},
      onFocus() {},
      createPane(id, _settings, events) {
        return fakePane(id, events);
      },
    });
    const pane = await life.spawnPane();
    await expect(life.paneEvents.onData(pane.id, "x")).resolves.toBe(false);
    await vi.waitFor(() => {
      expect(persistError.value).toContain("input");
    });
  });

  it("keeps later independent input usable after one failed write", async () => {
    const writePty = vi
      .fn()
      .mockRejectedValueOnce(new Error("transient"))
      .mockResolvedValueOnce(undefined);
    const life = createPaneLifecycle({
      pty: { ...createMemoryPtyClient({ nextId: 1 }), writePty },
      getSettings: () => DEFAULT_SETTINGS as Settings,
      onWriteWhileExited() {},
      onFocus() {},
      createPane(id, _settings, events) {
        return fakePane(id, events);
      },
    });
    const pane = await life.spawnPane();

    await expect(life.enqueueWrite(pane.id, "first")).resolves.toBe(false);
    await expect(life.enqueueWrite(pane.id, "second")).resolves.toBe(true);
    expect(writePty).toHaveBeenNthCalledWith(2, pane.id, "second");
  });
});

describe("createPaneLifecycle attention signals", () => {
  it("forwards a signal from the pane's events to deps.onAttentionSignal with the same pane id", async () => {
    const pty = createMemoryPtyClient({ nextId: 1 });
    const onAttentionSignal = vi.fn();
    let capturedEvents: PaneEvents | null = null;
    const life = createPaneLifecycle({
      pty,
      getSettings: () => DEFAULT_SETTINGS as Settings,
      onWriteWhileExited() {},
      onFocus() {},
      onAttentionSignal,
      createPane(id, _settings, events) {
        capturedEvents = events;
        return fakePane(id, events);
      },
    });

    const pane = await life.spawnPane();
    const signal: PaneAttentionSignal = {
      kind: "requested",
      source: "osc-notification",
    };
    capturedEvents!.onAttentionSignal?.(pane.id, signal);

    expect(onAttentionSignal).toHaveBeenCalledWith(pane.id, signal);
  });

  it("is a safe no-op when no onAttentionSignal dep is provided", async () => {
    const pty = createMemoryPtyClient({ nextId: 1 });
    let capturedEvents: PaneEvents | null = null;
    const life = createPaneLifecycle({
      pty,
      getSettings: () => DEFAULT_SETTINGS as Settings,
      onWriteWhileExited() {},
      onFocus() {},
      createPane(id, _settings, events) {
        capturedEvents = events;
        return fakePane(id, events);
      },
    });

    const pane = await life.spawnPane();
    expect(() =>
      capturedEvents!.onAttentionSignal?.(pane.id, {
        kind: "requested",
        source: "bell",
      }),
    ).not.toThrow();
  });
});

describe("write queue", () => {
  /** Let every pending microtask chain settle before asserting. */
  const flush = async (): Promise<void> => {
    for (let tick = 0; tick < 8; tick += 1) {
      await Promise.resolve();
    }
  };

  /** A pty whose writes settle only when the test releases them. */
  const gatedPty = () => {
    const writes: { id: number; data: string }[] = [];
    const releases: (() => void)[] = [];
    return {
      writes,
      releases,
      client: {
        ...createMemoryPtyClient(),
        writePty(id: number, data: string) {
          writes.push({ id, data });
          return new Promise<void>((resolve) => releases.push(resolve));
        },
      },
    };
  };

  const mount = (
    gate: ReturnType<typeof gatedPty>,
    // Annotated, not inferred from the default: `= () => {}` would infer
    // `() => void`, and test 3 passes `(id: number) => …`. A function taking
    // MORE parameters than its target type declares is never assignable
    // (TS2345), and `tsconfig.json` includes `src`, so that lands as a red
    // `npm run build` — while vitest stays green, because esbuild does not
    // typecheck.
    onWriteWhileExited: (id: number, data: string) => void = () => {},
  ) =>
    createPaneLifecycle({
      pty: gate.client,
      getSettings: () => DEFAULT_SETTINGS,
      createPane: (id, _settings: Settings, events: PaneEvents) => fakePane(id, events),
      onWriteWhileExited,
      onFocus: () => {},
    });

  const sent = (gate: ReturnType<typeof gatedPty>): string[] =>
    gate.writes.map((write) => write.data);

  it("starts a write only after the previous one settles", async () => {
    const gate = gatedPty();
    const life = mount(gate);
    const pane = await life.spawnPane();

    life.enqueueWrite(pane.id, "frame");
    life.enqueueWrite(pane.id, "\r");
    await flush();
    // The second write must not have started while the first is unsettled.
    expect(sent(gate)).toEqual(["frame"]);

    gate.releases[0]();
    await flush();
    expect(sent(gate)).toEqual(["frame", "\r"]);
  });

  it("drops a queued write for a pane that exited meanwhile", async () => {
    const gate = gatedPty();
    const life = mount(gate);
    const pane = await life.spawnPane();

    life.enqueueWrite(pane.id, "frame");
    await flush();
    expect(sent(gate)).toEqual(["frame"]);

    // Queued while the pane is still alive, so it passes the enqueue-time
    // guard; the pane then exits before its turn comes up.
    life.enqueueWrite(pane.id, "\r");
    life.exited.add(pane.id);
    gate.releases[0]();
    await flush();
    expect(sent(gate)).toEqual(["frame"]);
  });

  it("still routes a bare Enter on an exited pane to the respawn path", async () => {
    const gate = gatedPty();
    const respawns: number[] = [];
    const life = mount(gate, (id: number) => respawns.push(id));
    const pane = await life.spawnPane();
    life.exited.add(pane.id);
    life.paneEvents.onData(pane.id, "\r");
    // Synchronous: the enqueue-time guard fires before any microtask.
    expect(respawns).toEqual([pane.id]);
    await flush();
    expect(gate.writes).toEqual([]);
  });
});

describe("createPaneLifecycle discardPane", () => {
  it("kills the PTY session", async () => {
    const pty = createMemoryPtyClient({ nextId: 1 });
    const killSpy = vi.spyOn(pty, "killPty");
    const life = createPaneLifecycle({
      pty,
      getSettings: () => DEFAULT_SETTINGS as Settings,
      onWriteWhileExited() {},
      onFocus() {},
      createPane(id, _settings, events) {
        return fakePane(id, events);
      },
    });
    const pane = await life.spawnPane();
    life.discardPane(pane);
    expect(killSpy).toHaveBeenCalledWith(1);
    expect(life.panes.has(1)).toBe(false);
  });
});

describe("createPaneLifecycle write gate", () => {
  function lifecycleWithFakePane() {
    const pty = createMemoryPtyClient({ nextId: 1 });
    const life = createPaneLifecycle({
      pty,
      getSettings: () => DEFAULT_SETTINGS as Settings,
      onWriteWhileExited() {},
      onFocus() {},
      createPane: (id, _settings, events) => fakePane(id, events),
    });
    return { pty, life };
  }

  it("drainWrites resolves only after every queued write has reached the PTY", async () => {
    const { pty, life } = lifecycleWithFakePane();
    const pane = await life.spawnPane();
    void life.enqueueWrite(pane.id, "a");
    void life.enqueueWrite(pane.id, "b");

    await life.drainWrites(pane.id);

    expect(pty.writes.map((w) => w.data)).toEqual(["a", "b"]);
  });

  it("holdWrites parks a write instead of sending it, and the release lets it through in order", async () => {
    const { pty, life } = lifecycleWithFakePane();
    const pane = await life.spawnPane();
    const release = life.holdWrites(pane.id);

    void life.enqueueWrite(pane.id, "held");
    await Promise.resolve();
    await Promise.resolve();
    expect(pty.writes).toEqual([]);

    release();
    await life.drainWrites(pane.id);
    expect(pty.writes.map((w) => w.data)).toEqual(["held"]);
  });

  it("a write parked behind a hold is dropped when the pane is released meanwhile", async () => {
    const { pty, life } = lifecycleWithFakePane();
    const pane = await life.spawnPane();
    const release = life.holdWrites(pane.id);
    const parked = life.enqueueWrite(pane.id, "gone");

    life.panes.delete(pane.id);
    release();

    await expect(parked).resolves.toBe(false);
    expect(pty.writes).toEqual([]);
  });
});

describe("createPaneLifecycle adopt and release", () => {
  const payload = {
    paneId: 42,
    cwd: "/repo",
    agentId: "claude",
    scrollback: "restored",
    cols: 120,
    rows: 40,
    tabName: null,
    dotColor: null,
    workspacePath: "/repo",
  } as const;

  it("adoptPane registers the pane under the payload's pty id without spawning", async () => {
    const pty = createMemoryPtyClient({ nextId: 1 });
    const geometries: Array<{ cols: number; rows: number } | undefined> = [];
    const life = createPaneLifecycle({
      pty,
      getSettings: () => DEFAULT_SETTINGS as Settings,
      onWriteWhileExited() {},
      onFocus() {},
      createPane: (id, _settings, events, geometry) => {
        geometries.push(geometry);
        return fakePane(id, events);
      },
    });

    const pane = life.adoptPane(payload);

    expect(pane.id).toBe(42);
    expect(life.panes.get(42)).toBe(pane);
    expect(pty.sessions.size).toBe(0);
    expect(geometries).toEqual([{ cols: 120, rows: 40 }]);
    expect(paneCwd(42)).toBe("/repo");
  });

  it("releasePane forgets and disposes the pane but never kills the PTY", async () => {
    const pty = createMemoryPtyClient({ nextId: 5 });
    const killed: number[] = [];
    const disposed: number[] = [];
    const life = createPaneLifecycle({
      pty: { ...pty, killPty: async (id) => void killed.push(id) },
      getSettings: () => DEFAULT_SETTINGS as Settings,
      onWriteWhileExited() {},
      onFocus() {},
      createPane: (id, _settings, events) => {
        const pane = fakePane(id, events);
        return { ...pane, dispose: () => void disposed.push(id) };
      },
    });
    const pane = await life.spawnPane();

    life.releasePane(pane.id);

    expect(killed).toEqual([]);
    expect(disposed).toEqual([pane.id]);
    expect(life.panes.has(pane.id)).toBe(false);
    expect(paneCwd(pane.id)).toBeNull();
  });
});

it("records genuine input only after its queued PTY write succeeds", async () => {
  const onUserInput = vi.fn();
  const writePty = vi.fn().mockResolvedValue(undefined);
  const life = createPaneLifecycle({
    pty: { ...createMemoryPtyClient({ nextId: 1 }), writePty },
    getSettings: () => DEFAULT_SETTINGS as Settings,
    onWriteWhileExited() {},
    onFocus() {},
    onUserInput,
    createPane(id, _settings, events) {
      return fakePane(id, events);
    },
  });
  const pane = await life.spawnPane();
  await life.paneEvents.onData(pane.id, "\x1b[1;1R");
  expect(onUserInput).not.toHaveBeenCalled();
  const release = life.holdWrites(pane.id);
  const pending = life.paneEvents.onData(pane.id, "prompt", true);
  await Promise.resolve();
  expect(onUserInput).not.toHaveBeenCalled();
  release();
  expect(await pending).toBe(true);
  expect(onUserInput).toHaveBeenCalledExactlyOnceWith(pane.id);
  writePty.mockRejectedValueOnce(new Error("closed"));
  expect(await life.paneEvents.onData(pane.id, "next", true)).toBe(false);
  expect(onUserInput).toHaveBeenCalledTimes(1);
  life.exited.add(pane.id);
  expect(await life.paneEvents.onData(pane.id, "\r", true)).toBe(false);
  expect(onUserInput).toHaveBeenCalledTimes(1);
  life.killAll();
});
