/**
 * Gallery-only state machine behind the "Dev servers" mock (spec 2026-10-09).
 *
 * Nothing here scans a process, opens a port or calls IPC. A fake WORLD (what is
 * really listening) is observed by a fake SCAN that follows the spec's rules:
 * Stopped needs two complete scans that omit the instance, a failed scan never
 * advances absence, and a reading older than twice the interval is Unknown.
 * The clock is mock seconds that only move on a scan or a simulated sleep, so
 * screenshots do not drift.
 */
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { SEED_HOME } from "../seed-data";

export const SCAN_STEP = 3;
export const STALE_AFTER = SCAN_STEP * 2;
export const STOPPED_KEEP = 60;
const START_CLOCK = 1000;

export type ServerState = "running" | "stopped" | "unknown";
export type Probe =
  | { readonly kind: "http"; readonly status: number }
  | { readonly kind: "tls-untrusted" }
  | { readonly kind: "unidentified" };
export type Origin =
  | { readonly kind: "deck"; readonly terminal: string }
  | { readonly kind: "external"; readonly launcher: string };
export type Scope = "worktree" | "project" | "all";
export type ScenarioId = "typical" | "states" | "scanning" | "empty" | "scan-failed" | "many";

export const SCENARIOS: readonly { readonly id: ScenarioId; readonly label: string }[] = [
  { id: "typical", label: "Typical" },
  { id: "states", label: "Running · Stopped · Unknown" },
  { id: "scanning", label: "First scan in flight" },
  { id: "empty", label: "No servers" },
  { id: "scan-failed", label: "Scan failed" },
  { id: "many", label: "Many servers" },
];

export interface Worktree {
  readonly project: string;
  readonly path: string;
  readonly branch: string;
}

const h = (rest: string): string => `${SEED_HOME}/${rest}`;
export const WORKTREES: readonly Worktree[] = [
  { project: "spacevibe-deck", path: h("spacevibe-deck"), branch: "main" },
  { project: "spacevibe-deck", path: h("deck-worktrees/redesign"), branch: "redesign/phase-1-2" },
  { project: "spacevibe-api", path: h("spacevibe-api"), branch: "main" },
  { project: "spacevibe-hub", path: h("spacevibe-hub"), branch: "main" },
];

/** What is really listening. `owner: "other"` is a reused port. */
export interface WorldServer {
  readonly id: string;
  readonly label: string;
  readonly kind: string;
  readonly worktree: string;
  readonly port: number;
  readonly address: string;
  readonly scheme: "http" | "https";
  readonly path: string;
  readonly origin: Origin;
  readonly probe: Probe;
  readonly up: boolean;
  readonly owner: "same" | "other";
}

/** One observed instance — identity is the endpoint, not the label. */
export interface Instance extends Omit<WorldServer, "up" | "owner"> {
  readonly key: string;
  readonly state: "running" | "stopped";
  readonly missed: number;
  readonly lastSeen: number;
  readonly stoppedAt: number | null;
}

export interface Feedback {
  readonly tone: "ok" | "error";
  readonly text: string;
}
export interface Surfaces {
  readonly browser: string | null;
  readonly terminal: string | null;
}

const deck = (terminal: string): Origin => ({ kind: "deck", terminal });
const ext = (launcher: string): Origin => ({ kind: "external", launcher });
const ok: Probe = { kind: "http", status: 200 };

function srv(
  id: string,
  label: string,
  kind: string,
  worktree: string,
  port: number,
  origin: Origin,
  rest: Partial<WorldServer> = {},
): WorldServer {
  return {
    id,
    label,
    kind,
    worktree,
    port,
    address: "localhost",
    scheme: "http",
    path: "",
    origin,
    probe: ok,
    up: true,
    owner: "same",
    ...rest,
  };
}

const MAIN = h("spacevibe-deck");
const REDESIGN = h("deck-worktrees/redesign");
const TYPICAL: readonly WorldServer[] = [
  srv("web", "Web app", "Vite", MAIN, 5173, deck("claude · main")),
  srv("api", "API", "Fastify", MAIN, 3001, ext("Terminal.app"), {
    probe: { kind: "http", status: 500 },
  }),
  srv("sb", "Storybook", "Storybook", MAIN, 6006, ext("VS Code terminal"), {
    path: "/?path=/docs/checkout-paymentmethodselector--docs&viewMode=docs&shortcuts=false",
  }),
  srv("dbg", "Node inspector", "node --inspect", MAIN, 9229, ext("Terminal.app"), {
    address: "127.0.0.1",
    probe: { kind: "unidentified" },
  }),
  srv("web2", "Web app", "Vite", REDESIGN, 5174, deck("claude · redesign")),
  srv("api2", "API", "Fastify", REDESIGN, 3002, ext("VS Code terminal")),
  srv("papi", "API", "Fastify", h("spacevibe-api"), 8787, deck("codex · review")),
  srv("admin", "Admin UI", "Vite", h("spacevibe-api"), 8443, ext("iTerm"), {
    scheme: "https",
    probe: { kind: "tls-untrusted" },
  }),
  srv("hub", "Hub", "Astro", h("spacevibe-hub"), 4321, ext("Terminal.app")),
];

const MANY_NAMES = [
  "Docs",
  "Admin",
  "Marketing",
  "Worker UI",
  "Mail preview",
  "Playground",
  "Design tokens",
  "E2E app",
];
function manyWorld(): readonly WorldServer[] {
  const extra = MANY_NAMES.map((name, i) =>
    srv(
      `m${i}`,
      name,
      "Vite",
      i % 2 === 0 ? MAIN : REDESIGN,
      4100 + i * 13,
      i % 3 === 0 ? deck("claude · main") : ext("Terminal.app"),
      {
        path:
          i === 2
            ? "/apps/marketing/campaigns/2026-autumn/landing/preview?locale=vi-VN&variant=b"
            : "",
      },
    ),
  );
  return [...TYPICAL, ...extra];
}

export const keyOf = (s: Pick<WorldServer, "id" | "port">): string => `${s.id}@${s.port}`;
export const urlOf = (
  s: Pick<WorldServer, "scheme" | "address" | "port" | "path" | "probe">,
): string | null =>
  s.probe.kind === "http" ? `${s.scheme}://${s.address}:${s.port}${s.path}` : null;

function observe(s: WorldServer, clock: number): Instance {
  const { up: _up, owner: _owner, ...rest } = s;
  return { ...rest, key: keyOf(s), state: "running", missed: 0, lastSeen: clock, stoppedAt: null };
}

export function displayState(i: Instance, clock: number): ServerState {
  return i.state === "stopped"
    ? "stopped"
    : clock - i.lastSeen > STALE_AFTER
      ? "unknown"
      : "running";
}

export interface DevServerMock {
  readonly scenario: ScenarioId;
  readonly world: Signal<readonly WorldServer[]>;
  readonly instances: Signal<readonly Instance[]>;
  readonly clock: Signal<number>;
  readonly lastCompleteScan: Signal<number | null>;
  readonly scanFailing: Signal<boolean>;
  readonly scope: Signal<Scope>;
  readonly feedback: Signal<Feedback | null>;
  readonly surfaces: Signal<Surfaces>;
  readonly log: Signal<readonly string[]>;
  readonly browserFails: Signal<boolean>;
  readonly clipboardFails: Signal<boolean>;
  readonly instanceByKey: ReadonlySignal<ReadonlyMap<string, Instance>>;
  scan(): void;
  sleep(seconds: number): void;
  setUp(id: string, up: boolean): void;
  restartOnNewPort(id: string): void;
  reusePort(id: string): void;
  verify(instance: Instance): string | null;
  openInDeck(instance: Instance): boolean;
  openExternal(instance: Instance): boolean;
  copy(instance: Instance): boolean;
  focusTerminal(instance: Instance): boolean;
}

function worldFor(id: ScenarioId): readonly WorldServer[] {
  if (id === "empty" || id === "scanning") {
    return id === "empty" ? [] : TYPICAL;
  }
  if (id === "many") {
    return manyWorld();
  }
  return TYPICAL;
}

export function createDevServerMock(scenario: ScenarioId, initialScope: Scope): DevServerMock {
  const world = signal<readonly WorldServer[]>(worldFor(scenario));
  const clock = signal(START_CLOCK);
  const scanFailing = signal(scenario === "scan-failed");
  const scanned =
    scenario === "scanning" ? null : START_CLOCK - (scenario === "scan-failed" ? 48 : 0);
  const lastCompleteScan = signal<number | null>(scanned);
  const seedClock = scanned ?? START_CLOCK;
  let seeded: readonly Instance[] =
    scenario === "scanning" ? [] : world.value.map((s) => observe(s, seedClock));
  if (scenario === "states") {
    seeded = [
      ...seeded.filter((i) => i.id !== "sb" && i.id !== "api2"),
      {
        ...observe(TYPICAL[2], START_CLOCK),
        state: "stopped",
        missed: 2,
        stoppedAt: START_CLOCK - 24,
      },
      { ...observe(TYPICAL[5], START_CLOCK - 48), lastSeen: START_CLOCK - 48 },
    ];
  }
  const instances = signal<readonly Instance[]>(seeded);
  const feedback = signal<Feedback | null>(null);
  const surfaces = signal<Surfaces>({ browser: null, terminal: null });
  const log = signal<readonly string[]>([]);
  const browserFails = signal(false);
  const clipboardFails = signal(false);
  const instanceByKey = computed(() => new Map(instances.value.map((i) => [i.key, i])));

  const note = (line: string): void => {
    log.value = [line, ...log.value].slice(0, 8);
  };
  const say = (tone: Feedback["tone"], text: string): boolean => {
    feedback.value = { tone, text };
    return tone === "ok";
  };
  const patchWorld = (id: string, change: Partial<WorldServer>): void => {
    world.value = world.value.map((s) => (s.id === id ? { ...s, ...change } : s));
  };
  const liveFor = (i: Instance): WorldServer | undefined =>
    world.value.find((s) => s.id === i.id && s.port === i.port && s.up);

  function scan(): void {
    clock.value += SCAN_STEP;
    if (scanFailing.value) {
      note("scan failed — nothing learned");
      return;
    }
    const now = clock.value;
    const listening = new Map(
      world.value.filter((s) => s.up && s.owner === "same").map((s) => [keyOf(s), s]),
    );
    const next: Instance[] = [];
    for (const i of instances.value) {
      const live = listening.get(i.key);
      if (live !== undefined) {
        listening.delete(i.key);
        next.push({ ...observe(live, now), state: "running" });
      } else if (i.state === "stopped") {
        if (now - (i.stoppedAt ?? now) <= STOPPED_KEEP) {
          next.push(i);
        }
      } else {
        const missed = i.missed + 1;
        next.push(
          missed >= 2 ? { ...i, state: "stopped", missed, stoppedAt: now } : { ...i, missed },
        );
      }
    }
    for (const live of listening.values()) {
      next.push(observe(live, now));
    }
    instances.value = next;
    lastCompleteScan.value = now;
  }

  /** The recheck an action does before it touches an endpoint (plan: stale-action refusal). */
  function verify(i: Instance): string | null {
    const live = world.value.find((s) => s.id === i.id && s.port === i.port);
    if (live === undefined || !live.up) {
      return `Nothing is listening on :${i.port} any more.`;
    }
    return live.owner === "other" ? `:${i.port} now belongs to a different process.` : null;
  }

  const guarded = (i: Instance, run: (url: string) => boolean): boolean => {
    const url = urlOf(i);
    const problem = verify(i);
    if (url === null || problem !== null) {
      return say("error", `Not opened — ${problem ?? "no verified web address."}`);
    }
    return run(url);
  };

  return {
    scenario,
    world,
    instances,
    clock,
    lastCompleteScan,
    scanFailing,
    scope: signal(initialScope),
    feedback,
    surfaces,
    log,
    browserFails,
    clipboardFails,
    instanceByKey,
    scan,
    sleep(seconds) {
      clock.value += seconds;
      note(`sleep ${seconds}s — no scans ran`);
    },
    setUp(id, up) {
      patchWorld(id, { up, owner: "same" });
      note(`${id} ${up ? "starts listening" : "stops listening"}`);
    },
    restartOnNewPort(id) {
      const old = world.value.find((s) => s.id === id);
      const port = (old?.port ?? 3000) + 10;
      patchWorld(id, { port, up: true, owner: "same" });
      note(`${id} restarts on :${port}`);
    },
    reusePort(id) {
      patchWorld(id, { owner: "other", up: true });
      note(`${id}: another process takes the port`);
    },
    verify,
    openInDeck: (i) =>
      guarded(i, (url) => {
        if (browserFails.value) {
          return say("error", "Couldn’t open the Deck browser (simulated failure).");
        }
        surfaces.value = { ...surfaces.value, browser: url };
        note(`stage.navigate(${url})`);
        return say("ok", `Opened ${i.label} in Deck`);
      }),
    openExternal: (i) =>
      guarded(i, (url) => {
        if (browserFails.value) {
          return say("error", "Couldn’t open your browser (simulated failure).");
        }
        note(`shell.openUrl(${url})`);
        return say("ok", `Opened ${i.label} in your browser`);
      }),
    copy(i) {
      const text = urlOf(i) ?? `${i.address}:${i.port}`;
      if (clipboardFails.value) {
        return say("error", "Couldn’t copy — clipboard denied (simulated).");
      }
      note(`clipboard.writeText(${text})`);
      return say("ok", `Copied ${text}`);
    },
    focusTerminal(i) {
      if (i.origin.kind !== "deck" || liveFor(i) === undefined) {
        return say("error", "That terminal is no longer attached to this server.");
      }
      surfaces.value = { ...surfaces.value, terminal: i.origin.terminal };
      note(`focusPane(${i.origin.terminal})`);
      return say("ok", `Focused ${i.origin.terminal}`);
    },
  };
}

export const projectOf = (path: string): Worktree | undefined =>
  WORKTREES.find((w) => w.path === path);
