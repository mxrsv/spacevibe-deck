import { useSignal } from "@preact/signals";
import { ArrowSquareOut, Copy, Globe, TerminalWindow } from "@phosphor-icons/react";
import { DeckIcon, ROW_ICON } from "../../ui/controls/deck-icon";
import { LoadError } from "../../ui/controls/load-error";
import {
  CONTEXTS,
  type ContextId,
  type MockServer,
  type Scenario,
} from "./dev-servers-prototype-data";

export type MockAction =
  "Open in Deck" | "Open in browser" | "Copy URL" | "Go to terminal" | "Start" | "Stop" | "Restart";

interface PanelProps {
  readonly context: ContextId;
  readonly rows: readonly MockServer[];
  readonly scenario: Scenario;
  readonly feedback: string;
  readonly error: boolean;
  readonly busy: boolean;
  readonly onContext: (context: ContextId) => void;
  readonly onAction: (row: MockServer, action: MockAction) => void;
  readonly onScan: () => void;
}

/** A shared row treatment isolates placement, not styling, in this comparison. */
export function DevServersPrototypePanel(props: PanelProps) {
  const expanded = useSignal<string | null>("frontend");
  const context = CONTEXTS.find((item) => item.id === props.context) ?? CONTEXTS[0];
  const running = props.rows.filter((row) => row.state === "Running").length;
  return (
    <div class="ds-panel">
      <div class="ds-heading">
        <strong>Dev servers</strong>
        <span>{props.rows.length} observed</span>
        <button type="button" class="ds-textbutton" disabled={props.busy} onClick={props.onScan}>
          Rescan
        </button>
      </div>
      {/* DL-19.5: one status line for transient state, separate from liveness. */}
      <p class="ds-status" data-error={props.error} role="status" aria-live="polite">
        {props.feedback}
      </p>
      <label class="ds-filter">
        <span>Project / worktree</span>
        <select
          aria-label="Filter project or worktree"
          value={props.context}
          onChange={(event) => props.onContext(event.currentTarget.value as ContextId)}
        >
          {CONTEXTS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      <p class="ds-context-path">{context.path}</p>
      <div
        class="ds-list"
        aria-label="Observed dev servers"
        aria-busy={props.scenario === "scanning"}
      >
        {props.scenario === "failed" && (
          <LoadError
            message="Scan failed. Retained observations are Unknown, not Stopped."
            onRetry={props.onScan}
          />
        )}
        {props.scenario === "scanning" ? (
          <div class="ds-empty">
            <strong>Scanning this workspace…</strong>
            <p>Reading listeners and project ownership.</p>
            <p>No result yet. Use “Complete scan” in the mock controls.</p>
          </div>
        ) : props.rows.length === 0 ? (
          <div class="ds-empty">
            <strong>No servers found</strong>
            <p>No matching listeners in the last complete scan.</p>
            <p>
              Servers started in Terminal or VS Code are included when they belong to this project.
            </p>
            <button type="button" class="ds-textbutton" onClick={props.onScan}>
              Scan again
            </button>
          </div>
        ) : (
          <ul class="ds-rows">
            {props.rows.map((row) => {
              const open = expanded.value === row.id;
              const canOpen = row.state === "Running" && row.url !== undefined;
              const canTerminal = row.state === "Running" && row.terminal !== undefined;
              const reason =
                row.state !== "Running"
                  ? "Current listener ownership is unconfirmed. Rescan before using this URL."
                  : "No verified web URL. Browser and copy actions are unavailable.";
              const action = (name: MockAction): void => props.onAction(row, name);
              return (
                <li key={row.id} class="ds-row" data-state={row.state}>
                  <button
                    type="button"
                    class="ds-row-toggle"
                    aria-expanded={open}
                    aria-controls={`ds-details-${row.id}`}
                    onClick={() => {
                      expanded.value = open ? null : row.id;
                    }}
                  >
                    <span class="ds-row-title">
                      <span>{row.name}</span>
                      <span class="ds-port">:{row.port}</span>
                    </span>
                    <span class="ds-liveness">
                      <i aria-hidden="true" />
                      {row.state}
                    </span>
                    <span class="ds-row-meta">
                      {row.checkout === "hero"
                        ? "feat/hero"
                        : row.checkout === "billing"
                          ? "fix/billing"
                          : row.checkout}{" "}
                      · {row.source === "Deck" ? "Deck terminal" : "External"}
                    </span>
                    <span
                      class="ds-protocol"
                      data-error={
                        row.protocol.includes("500") || row.protocol.includes("certificate")
                      }
                    >
                      {row.protocol}
                    </span>
                  </button>
                  {open && (
                    <div id={`ds-details-${row.id}`} class="ds-details">
                      <p class="ds-observed">{row.observed}</p>
                      <p class="ds-url">{row.url ?? `127.0.0.1:${row.port} · TCP listener only`}</p>
                      {!canOpen && (
                        <p class="ds-reason" id={`ds-reason-${row.id}`}>
                          {reason}
                        </p>
                      )}
                      <div
                        class="ds-actions"
                        aria-describedby={!canOpen ? `ds-reason-${row.id}` : undefined}
                      >
                        <button
                          type="button"
                          disabled={!canOpen || props.busy}
                          onClick={() => action("Open in Deck")}
                        >
                          <DeckIcon icon={Globe} size={ROW_ICON} />
                          Open in Deck
                        </button>
                        <button
                          type="button"
                          disabled={!canOpen || props.busy}
                          onClick={() => action("Open in browser")}
                        >
                          <DeckIcon icon={ArrowSquareOut} size={ROW_ICON} />
                          Open in browser
                        </button>
                        <button
                          type="button"
                          disabled={!canOpen || props.busy}
                          onClick={() => action("Copy URL")}
                        >
                          <DeckIcon icon={Copy} size={ROW_ICON} />
                          Copy URL
                        </button>
                        {canTerminal && (
                          <button
                            type="button"
                            disabled={props.busy}
                            onClick={() => action("Go to terminal")}
                          >
                            <DeckIcon icon={TerminalWindow} size={ROW_ICON} />
                            Go to terminal
                          </button>
                        )}
                      </div>
                      <div class="ds-simulation">
                        <span>Simulation only</span>
                        <div class="ds-actions">
                          {row.state === "Stopped" ? (
                            <button
                              type="button"
                              disabled={props.busy}
                              onClick={() => action("Start")}
                            >
                              Start
                            </button>
                          ) : row.state === "Running" ? (
                            <>
                              <button
                                type="button"
                                disabled={props.busy}
                                onClick={() => action("Stop")}
                              >
                                Stop
                              </button>
                              <button
                                type="button"
                                disabled={props.busy}
                                onClick={() => action("Restart")}
                              >
                                Restart
                              </button>
                            </>
                          ) : (
                            <span>Rescan to establish current state.</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <p class="ds-foot">
        {running} running · Running means a listener was observed, not a healthy website.
      </p>
    </div>
  );
}
