/**
 * The shared body of both Dev servers mocks: scope row, status line, grouped
 * server rows. Variant A (dock tab) and variant B (popover) differ only in the
 * frame around this, so a comparison is about placement, not content.
 *
 * Mock only — every action calls into `DevServerMock`, which changes state and
 * writes a log line. No IPC, no scan, no browser.
 */
import {
  ArrowSquareOut,
  Browser,
  Copy,
  FolderSimple,
  GitBranch,
  TerminalWindow,
  type Icon,
} from "@phosphor-icons/react";
import { useSignal } from "@preact/signals";
import { useRef } from "preact/hooks";
import {
  ActionTooltip,
  tooltipTriggerProps,
  useTooltipVisibility,
} from "../../ui/controls/action-tooltip";
import { DeckIcon, ROW_ICON } from "../../ui/controls/deck-icon";
import { LoadError } from "../../ui/controls/load-error";
import {
  displayState,
  projectOf,
  urlOf,
  type DevServerMock,
  type Instance,
  type Scope,
  type ServerState,
  type Worktree,
} from "./dev-servers-mock-model";

const STATE_WORD: Readonly<Record<ServerState, string>> = {
  running: "Running",
  stopped: "Stopped",
  unknown: "Unknown",
};
const RUNNING_HINT = "A listener is accepting connections. That does not mean the page works.";
const SCOPE_LABEL: Readonly<Record<Scope, string>> = {
  worktree: "This worktree",
  project: "This project",
  all: "All projects",
};

export const ageText = (seconds: number): string =>
  seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m`;

function subjectFor(path: string | null): Worktree {
  const known = path === null ? undefined : projectOf(path);
  if (known !== undefined) {
    return known;
  }
  const name = (path ?? "no folder").split("/").filter(Boolean).pop() ?? "no folder";
  return { project: name, path: path ?? "", branch: "—" };
}

function inScope(i: Instance, scope: Scope, subject: Worktree): boolean {
  if (scope === "all") {
    return true;
  }
  if (scope === "worktree") {
    return i.worktree === subject.path;
  }
  return projectOf(i.worktree)?.project === subject.project;
}

interface ActionSpec {
  readonly col: number;
  readonly label: string;
  readonly icon: Icon;
  readonly reason: string | null;
  readonly pill?: boolean;
  run(): void;
}

function RowAction({
  spec,
  instance,
  tabbable,
  onFocusCell,
}: {
  readonly spec: ActionSpec;
  readonly instance: Instance;
  readonly tabbable: boolean;
  onFocusCell(): void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const tooltip = useTooltipVisibility();
  const tipId = `dsm-tip-${instance.key}-${spec.col}`;
  const name = `${spec.label} — ${instance.label} :${instance.port}`;
  const trigger = tooltipTriggerProps(tooltip, ref);
  return (
    <>
      <button
        ref={ref}
        type="button"
        class={`${spec.pill === true ? "dsm-pill" : "iconbtn dsm-icon"} ${spec.reason !== null ? "is-unavailable" : ""}`}
        data-col={spec.col}
        aria-label={name}
        aria-disabled={spec.reason !== null}
        aria-describedby={tooltip.anchor !== null ? tipId : undefined}
        tabIndex={tabbable ? 0 : -1}
        {...trigger}
        onFocus={(event) => {
          onFocusCell();
          trigger.onFocus(event);
        }}
        onClick={() => {
          if (spec.reason === null) {
            spec.run();
          }
        }}
      >
        <DeckIcon icon={spec.icon} size={ROW_ICON} />
        {spec.pill === true ? <span>{spec.label.split(" ")[0]}</span> : null}
      </button>
      {tooltip.anchor !== null && (
        <ActionTooltip
          id={tipId}
          label={spec.label}
          shortcut={null}
          reason={spec.reason}
          anchor={tooltip.anchor}
        />
      )}
    </>
  );
}

function actionsFor(
  mock: DevServerMock,
  i: Instance,
  state: ServerState,
  afterOpen: () => void,
): readonly ActionSpec[] {
  const web = urlOf(i) !== null;
  const webReason =
    state === "stopped"
      ? "Not running"
      : state === "unknown"
        ? "Can’t confirm it is still running"
        : web
          ? null
          : i.probe.kind === "tls-untrusted"
            ? "Certificate not trusted — not verified as a web server"
            : "Protocol not identified — not a verified web server";
  const specs: ActionSpec[] = [
    {
      col: 0,
      label: "Open in Deck",
      icon: Browser,
      reason: webReason,
      pill: true,
      run: () => {
        if (mock.openInDeck(i)) {
          afterOpen();
        }
      },
    },
    {
      col: 1,
      label: "Open in your browser",
      icon: ArrowSquareOut,
      reason: webReason,
      run: () => {
        mock.openExternal(i);
      },
    },
    {
      col: 2,
      label: web ? "Copy URL" : "Copy address",
      icon: Copy,
      reason: null,
      run: () => {
        mock.copy(i);
      },
    },
  ];
  // Omitted, not unavailable: an external server has no Deck terminal to go to.
  if (i.origin.kind === "deck") {
    specs.push({
      col: 3,
      label: "Go to terminal",
      icon: TerminalWindow,
      reason: state === "running" ? null : "That terminal’s server is not confirmed running",
      run: () => {
        mock.focusTerminal(i);
      },
    });
  }
  return specs;
}

interface RowProps {
  readonly mock: DevServerMock;
  readonly instance: Instance;
  readonly rowIndex: number;
  readonly stop: string;
  onStop(cell: string): void;
  onAfterOpen(): void;
}

function ServerRow({ mock, instance: i, rowIndex, stop, onStop, onAfterOpen }: RowProps) {
  const clock = mock.clock.value;
  const state = displayState(i, clock);
  const url = urlOf(i);
  const origin =
    i.origin.kind === "deck" ? `Deck · ${i.origin.terminal}` : `External · ${i.origin.launcher}`;
  const probe =
    i.probe.kind === "http"
      ? i.probe.status >= 400
        ? { text: `HTTP ${i.probe.status}`, tone: "error" }
        : null
      : i.probe.kind === "tls-untrusted"
        ? { text: "Certificate not trusted", tone: "error" }
        : { text: "Protocol not identified", tone: "faint" };
  const age =
    state === "stopped"
      ? `stopped ${ageText(clock - (i.stoppedAt ?? clock))} ago`
      : state === "unknown"
        ? `last seen running ${ageText(clock - i.lastSeen)} ago`
        : null;
  const specs = actionsFor(mock, i, state, onAfterOpen);
  return (
    <li class="dsm-row" data-state={state} data-row={rowIndex}>
      <span class="dsm-mark" data-state={state} aria-hidden="true" />
      <div class="dsm-row__body">
        <span class="dsm-row__line">
          <span class="dsm-row__label">{i.label}</span>
          <span class="dsm-row__kind">{i.kind}</span>
          <span class="dsm-row__state" title={state === "running" ? RUNNING_HINT : undefined}>
            {STATE_WORD[state]}
          </span>
        </span>
        <span class="dsm-row__url" title={url ?? `${i.address}:${i.port}`}>
          {url ?? `${i.address}:${i.port}`}
        </span>
        <span class="dsm-row__meta">
          <span>{origin}</span>
          {probe !== null && <span data-tone={probe.tone}>{probe.text}</span>}
          {age !== null && <span>{age}</span>}
        </span>
      </div>
      <div class="dsm-row__actions" role="group" aria-label={`${i.label} :${i.port} actions`}>
        {specs.map((spec) => (
          <RowAction
            key={spec.col}
            spec={spec}
            instance={i}
            tabbable={stop === `${i.key}:${spec.col}`}
            onFocusCell={() => onStop(`${i.key}:${spec.col}`)}
          />
        ))}
      </div>
    </li>
  );
}

/** Counts describe what is listed below, so a narrower scope never reports hidden rows. */
function scanLine(mock: DevServerMock, shown: readonly Instance[]): string {
  const done = mock.lastCompleteScan.value;
  if (done === null) {
    return "Scanning for listening servers…";
  }
  const age = mock.clock.value - done;
  const states = shown.map((x) => displayState(x, mock.clock.value));
  const unknown = states.filter((s) => s === "unknown").length;
  const counts = [`${states.filter((s) => s === "running").length} running`];
  if (unknown > 0) {
    counts.push(`${unknown} unknown`);
  }
  return `${age <= 3 ? "Scanned just now" : `Scanned ${ageText(age)} ago`} · ${counts.join(" · ")}`;
}

export interface DevServersBodyProps {
  readonly mock: DevServerMock;
  readonly subjectPath: string | null;
  /** Variant B closes after a successful Open in Deck (DL-13.2: completing the action). */
  onAfterOpen?(): void;
}

/** Arrow keys walk the action grid: ↑/↓ same column of the next row, ←/→ along the row. */
function walkGrid(event: KeyboardEvent): void {
  const target = event.target as HTMLElement;
  const col = target.dataset.col;
  const rowEl = target.closest<HTMLElement>("[data-row]");
  if (col === undefined || rowEl === null) {
    return;
  }
  const cells = (row: Element | null): HTMLElement[] =>
    row === null ? [] : Array.from(row.querySelectorAll<HTMLElement>("[data-col]"));
  let next: HTMLElement | undefined;
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    const row = cells(rowEl);
    next = row[row.indexOf(target) + (event.key === "ArrowRight" ? 1 : -1)];
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    // Across group boundaries too: every row of the list, in document order.
    const rows = Array.from(
      (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>("[data-row]"),
    );
    const row = cells(rows[rows.indexOf(rowEl) + (event.key === "ArrowDown" ? 1 : -1)] ?? null);
    next = row.find((c) => c.dataset.col === col) ?? row[row.length - 1];
  }
  if (next !== undefined) {
    event.preventDefault();
    next.focus();
  }
}

export function DevServersBody({ mock, subjectPath, onAfterOpen }: DevServersBodyProps) {
  const subject = subjectFor(subjectPath);
  const scope = mock.scope.value;
  const stop = useSignal("");
  const clock = mock.clock.value;
  const rank: Record<ServerState, number> = { running: 0, unknown: 1, stopped: 2 };
  const all = mock.instances.value;
  const rows = all
    .filter((i) => inScope(i, scope, subject))
    .sort((a, b) => rank[displayState(a, clock)] - rank[displayState(b, clock)]);
  const hiddenElsewhere = all.length - rows.length;
  const groups = [...new Set(rows.map((r) => r.worktree))];
  const scanning = mock.lastCompleteScan.value === null;
  const failedNow = mock.scanFailing.value && !scanning;
  const feedback = mock.feedback.value;
  const firstCell = rows.length > 0 ? `${rows[0].key}:0` : "";
  const tabStop =
    stop.value === "" || !rows.some((r) => stop.value.startsWith(`${r.key}:`))
      ? firstCell
      : stop.value;

  return (
    <div class="dsm">
      <div class="dsm-head">
        <div class="dsm-scope">
          <DeckIcon icon={FolderSimple} size={ROW_ICON} class="dsm-scope__ico" />
          <span class="dsm-scope__name">{subject.project}</span>
          <span class="dsm-scope__branch">
            <DeckIcon icon={GitBranch} size={ROW_ICON} />
            {subject.branch}
          </span>
          {/* DL-1.4: a native select behind a styled pill. */}
          <label class="dsm-select">
            <span class="dsm-sr">Show servers from</span>
            <select
              value={scope}
              onChange={(event) => {
                mock.scope.value = (event.currentTarget as HTMLSelectElement).value as Scope;
              }}
            >
              {(Object.keys(SCOPE_LABEL) as Scope[]).map((s) => (
                <option key={s} value={s}>
                  {SCOPE_LABEL[s]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p class="dsm-status" role="status" data-tone={feedback?.tone ?? "idle"}>
          {feedback !== null ? feedback.text : scanLine(mock, rows)}
        </p>
        {failedNow && (
          <LoadError
            message={`Scan failed — readings may be out of date.`}
            onRetry={() => {
              mock.scan();
              if (mock.scanFailing.value) {
                mock.feedback.value = {
                  tone: "error",
                  text: "Still can’t scan — try again later.",
                };
              }
            }}
          />
        )}
      </div>
      {rows.length === 0 ? (
        <div class="dsm-empty">
          <p class="dsm-empty__title">
            {scanning
              ? "Looking for servers in this workspace…"
              : failedNow
                ? "Nothing to show until a scan succeeds."
                : `No dev servers found for ${SCOPE_LABEL[scope].toLowerCase()}.`}
          </p>
          {!scanning && !failedNow && (
            <p class="dsm-empty__hint">
              Servers started from any terminal or editor appear here on their own.
            </p>
          )}
          {!scanning && !failedNow && scope !== "all" && hiddenElsewhere > 0 && (
            <button
              type="button"
              class="dsm-link"
              onClick={() => {
                mock.scope.value = "all";
              }}
            >
              Show all projects ({hiddenElsewhere})
            </button>
          )}
        </div>
      ) : (
        <div class="dsm-list" onKeyDown={walkGrid}>
          {groups.map((path) => {
            const wt = projectOf(path);
            const label =
              scope === "worktree"
                ? null
                : scope === "all"
                  ? `${wt?.project ?? path} · ${wt?.branch ?? ""}`
                  : (wt?.branch ?? path);
            const items = rows.filter((r) => r.worktree === path);
            return (
              <section key={path} class="dsm-group">
                {label !== null && <h3 class="dsm-group__label">{label}</h3>}
                <ul class="dsm-rows">
                  {items.map((i) => (
                    <ServerRow
                      key={i.key}
                      mock={mock}
                      instance={i}
                      rowIndex={rows.indexOf(i)}
                      stop={tabStop}
                      onStop={(cell) => {
                        stop.value = cell;
                      }}
                      onAfterOpen={() => onAfterOpen?.()}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
