/**
 * The simulator beside the Dev servers mock. It is gallery chrome (`gx-`), not
 * product UI: the spec excludes start/stop/restart from the feature, so these
 * controls stand in for things that happen OUTSIDE Deck — a terminal command,
 * a crash, a sleeping laptop — and let the reviewer watch the rows react.
 */
import {
  SCENARIOS,
  projectOf,
  type DevServerMock,
  type ScenarioId,
} from "./dev-servers-mock-model";

export const WIDTHS = [
  { px: 360, label: "360 · dock floor" },
  { px: 480, label: "480" },
  { px: 300, label: "300 · below floor (stress)" },
] as const;

export type Variant = "a" | "b";
export const VARIANTS: readonly { readonly id: Variant; readonly name: string }[] = [
  { id: "a", name: "A — Dock tab" },
  { id: "b", name: "B — Popover" },
];

interface HarnessProps {
  readonly mock: DevServerMock;
  readonly scenario: ScenarioId;
  readonly variant: Variant;
  readonly width: number;
  readonly auto: boolean;
  readonly serverId: string;
  onScenario(id: ScenarioId): void;
  onWidth(px: number): void;
  onAuto(on: boolean): void;
  onServer(id: string): void;
}

export function DevServersHarness(props: HarnessProps) {
  const { mock } = props;
  const worlds = mock.world.value;
  const picked = worlds.find((s) => s.id === props.serverId) ?? worlds[0];
  const where = (path: string): string => {
    const wt = projectOf(path);
    return wt === undefined ? "" : `${wt.project}/${wt.branch}`;
  };
  return (
    <div class="dsm-harness" aria-label="Simulator">
      <p class="dsm-harness__note">
        Simulator — not product UI. Start, stop and restart are not features of Dev servers; these
        buttons stand in for events outside Deck.
      </p>
      <div class="dsm-harness__row">
        <label>
          Scenario
          <select
            value={props.scenario}
            onChange={(e) => props.onScenario(e.currentTarget.value as ScenarioId)}
          >
            {SCENARIOS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Dock width (A)
          <select
            value={props.width}
            disabled={props.variant !== "a"}
            onChange={(e) => props.onWidth(Number(e.currentTarget.value))}
          >
            {WIDTHS.map((w) => (
              <option key={w.px} value={w.px}>
                {w.label}
              </option>
            ))}
          </select>
        </label>
        <label class="dsm-harness__check">
          <input
            type="checkbox"
            checked={props.auto}
            onChange={(e) => props.onAuto(e.currentTarget.checked)}
          />
          Scan every 1.5s (product: 3s)
        </label>
        <button type="button" onClick={() => mock.scan()}>
          Scan now
        </button>
      </div>
      <div class="dsm-harness__row">
        <label>
          Server
          <select value={picked?.id ?? ""} onChange={(e) => props.onServer(e.currentTarget.value)}>
            {worlds.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} :{s.port} · {where(s.worktree)}
              </option>
            ))}
          </select>
        </label>
        {picked !== undefined && (
          <>
            <button type="button" onClick={() => mock.setUp(picked.id, false)}>
              Stops
            </button>
            <button type="button" onClick={() => mock.setUp(picked.id, true)}>
              Starts
            </button>
            <button type="button" onClick={() => mock.restartOnNewPort(picked.id)}>
              Restarts on a new port
            </button>
            <button type="button" onClick={() => mock.reusePort(picked.id)}>
              Port taken by another process
            </button>
          </>
        )}
      </div>
      <div class="dsm-harness__row">
        <label class="dsm-harness__check">
          <input
            type="checkbox"
            checked={mock.scanFailing.value}
            onChange={(e) => (mock.scanFailing.value = e.currentTarget.checked)}
          />
          Scans fail
        </label>
        <button type="button" onClick={() => mock.sleep(120)}>
          Sleep 2 min
        </button>
        <label class="dsm-harness__check">
          <input
            type="checkbox"
            checked={mock.browserFails.value}
            onChange={(e) => (mock.browserFails.value = e.currentTarget.checked)}
          />
          Browser open fails
        </label>
        <label class="dsm-harness__check">
          <input
            type="checkbox"
            checked={mock.clipboardFails.value}
            onChange={(e) => (mock.clipboardFails.value = e.currentTarget.checked)}
          />
          Clipboard denied
        </label>
      </div>
      <ol class="dsm-harness__log" aria-label="Simulated side effects">
        {mock.log.value.length === 0 ? (
          <li>No simulated side effects yet.</li>
        ) : (
          mock.log.value.map((line, i) => <li key={`${i}-${line}`}>{line}</li>)
        )}
      </ol>
    </div>
  );
}
