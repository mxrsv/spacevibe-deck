import { useSignal } from "@preact/signals";
import { useEffect, useLayoutEffect, useRef } from "preact/hooks";
import {
  CaretLeft,
  CaretRight,
  ClockCounterClockwise,
  FolderSimple,
  Gauge,
  GitBranch,
  Globe,
  TreeView,
  X,
} from "@phosphor-icons/react";
import { DesktopChrome } from "../../ui/desktop-chrome";
import { DeckIcon, FEATURE_ICON } from "../../ui/controls/deck-icon";
import { DockToggle } from "../../ui/dock/dock-toggle";
import { SidebarFrameActions } from "../../ui/sidebar-toggle";
import { SectionHead, Specimen } from "../specimen";
import {
  CONTEXTS,
  inContext,
  scenarioRows,
  type ContextId,
  type MockServer,
  type Scenario,
} from "./dev-servers-prototype-data";
import { DevServersPrototypePanel, type MockAction } from "./dev-servers-prototype-panel";
import "./dev-servers-prototype.css";

/** Two gallery-only placement variants, shareable via ?variant=A or B. No host calls. */
export function DevServersPrototypeSection() {
  const variant = useSignal(
    new URLSearchParams(location.search).get("variant") === "B" ? "B" : "A",
  );
  const scenario = useSignal<Scenario>("mixed");
  const rows = useSignal<readonly MockServer[]>(scenarioRows("mixed"));
  const context = useSignal<ContextId>("deck");
  const width = useSignal(420);
  const visible = useSignal(true);
  const railVisible = useSignal(true);
  const activeDockTab = useSignal("Dev servers");
  const feedback = useSignal("Mock scan complete · Deck and external listeners included.");
  const error = useSignal(false);
  const failNext = useSignal(false);
  const pending = useSignal<string | null>(null);
  const stage = useSignal<{
    kind: "terminal" | "browser";
    url?: string;
    name?: string;
    failed?: boolean;
  }>({ kind: "terminal" });
  const trigger = useRef<HTMLButtonElement>(null);
  const popover = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mockDelay = 500;

  const cancelPending = (): void => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    pending.value = null;
  };
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  const dismiss = (): void => {
    visible.value = false;
    trigger.current?.focus();
  };
  const switchVariant = (next: string): void => {
    variant.value = next;
    visible.value = next === "A";
    activeDockTab.value = "Dev servers";
    const url = new URL(location.href);
    url.searchParams.set("variant", next);
    history.replaceState(null, "", url);
  };

  useEffect(() => {
    const cycle = (event: KeyboardEvent): void => {
      if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (
        event.target instanceof Element &&
        event.target.closest("input, textarea, select, [contenteditable]")
      )
        return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      switchVariant(variant.value === "A" ? "B" : "A");
    };
    document.addEventListener("keydown", cycle);
    return () => document.removeEventListener("keydown", cycle);
  }, [variant.value]);

  // DL-13.2: non-modal popover, Escape/outside dismissal, trigger focus restored.
  useLayoutEffect(() => {
    if (variant.value !== "B" || !visible.value) return;
    popover.current?.querySelector<HTMLSelectElement>("select")?.focus();
    const outside = (event: PointerEvent): void => {
      if (
        event.target instanceof Node &&
        !popover.current?.contains(event.target) &&
        !trigger.current?.contains(event.target)
      )
        dismiss();
    };
    const escape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [variant.value, visible.value]);

  const chooseScenario = (next: Scenario): void => {
    cancelPending();
    scenario.value = next;
    rows.value = scenarioRows(next);
    error.value = next === "failed";
    feedback.value =
      next === "failed"
        ? "Mock scan failed · liveness could not be established."
        : next === "scanning"
          ? "Mock scan in progress · no complete result yet."
          : next === "empty"
            ? "Mock scan complete · no matching listeners."
            : "Mock scan complete · Deck and external listeners included.";
  };
  const selectContext = (next: ContextId): void => {
    if (pending.value !== null) {
      cancelPending();
      error.value = false;
      feedback.value =
        "Simulated action cancelled · project context changed. Try again in this checkout.";
    }
    context.value = next;
    activeDockTab.value = "Dev servers";
  };
  const rescan = (): void => {
    cancelPending();
    pending.value = "scan";
    error.value = false;
    feedback.value = "Simulated: scanning listeners…";
    const shouldFail = failNext.value;
    failNext.value = false;
    timer.current = setTimeout(() => {
      chooseScenario(shouldFail ? "failed" : scenario.value === "many" ? "many" : "mixed");
    }, mockDelay);
  };
  const perform = (row: MockServer, action: MockAction): void => {
    if (pending.value !== null) return;
    const lifecycle = action === "Start" || action === "Stop" || action === "Restart";
    pending.value = row.id;
    error.value = false;
    feedback.value = `Simulated: ${action.toLowerCase()} · ${row.name} :${row.port}…`;
    const shouldFail = failNext.value;
    failNext.value = false;
    timer.current = setTimeout(() => {
      timer.current = null;
      pending.value = null;
      if (shouldFail) {
        error.value = true;
        feedback.value = `Simulated ${action.toLowerCase()} failed · ${row.name}. State unchanged; try again.`;
        return;
      }
      if (lifecycle) {
        rows.value = rows.value.map((item) =>
          item.id === row.id
            ? {
                ...item,
                state: action === "Stop" ? "Stopped" : "Running",
                observed:
                  action === "Stop"
                    ? "Simulated: absent in two complete scans"
                    : "Simulated: fresh listener identity observed",
              }
            : item,
        );
        feedback.value = `Simulated: ${row.name} ${action === "Stop" ? "stopped" : action === "Start" ? "started" : "restarted with a new listener identity"}. No process was changed.`;
        return;
      }
      if (action === "Open in Deck")
        stage.value = {
          kind: "browser",
          url: row.url,
          name: row.name,
          failed: row.protocol.includes("500"),
        };
      if (action === "Go to terminal") stage.value = { kind: "terminal", name: row.terminal };
      feedback.value =
        action === "Copy URL"
          ? `Simulated copy: ${row.url} · clipboard unchanged.`
          : action === "Open in browser"
            ? `Simulated external browser: ${row.url} · no browser opened.`
            : action === "Go to terminal"
              ? `Simulated focus: ${row.terminal}.`
              : `Simulated Deck navigation: ${row.url}${row.protocol.includes("500") ? " · page returned HTTP 500." : "."}`;
      if (
        variant.value === "B" &&
        (action === "Open in Deck" || action === "Go to terminal" || action === "Open in browser")
      )
        dismiss();
    }, mockDelay);
  };
  const filtered = rows.value.filter((row) => inContext(row, context.value));
  const selected = CONTEXTS.find((item) => item.id === context.value) ?? CONTEXTS[0];
  const panel = (
    <DevServersPrototypePanel
      key={`${scenario.value}-${context.value}`}
      context={context.value}
      rows={filtered}
      scenario={scenario.value}
      feedback={feedback.value}
      error={error.value}
      busy={pending.value !== null}
      onContext={selectContext}
      onAction={perform}
      onScan={rescan}
    />
  );
  const showDock = variant.value === "A" && visible.value;

  return (
    <>
      <SectionHead
        title="Dev servers · placement prototype"
        blurb="A persistent side-panel tab or a workspace popover. Same observations and row treatment. Every action is simulated in memory; no discovery, server control, clipboard or browser calls."
      />
      <div class="ds-review-controls" aria-label="Mock controls">
        <label>
          Scenario
          <select
            aria-label="Mock scenario"
            value={scenario.value}
            onChange={(event) => chooseScenario(event.currentTarget.value as Scenario)}
          >
            <option value="mixed">Mixed states · 8 servers</option>
            <option value="many">Many servers · long URL</option>
            <option value="scanning">Scanning</option>
            <option value="empty">No servers</option>
            <option value="failed">Scan failed · retained rows</option>
          </select>
        </label>
        <label>
          Surface width
          <select
            aria-label="Surface width"
            value={width.value}
            onChange={(event) => {
              width.value = Number(event.currentTarget.value);
            }}
          >
            <option value={280}>280px · stress test</option>
            <option value={360}>360px · panel floor</option>
            <option value={420}>420px · default</option>
            <option value={560}>560px · wide</option>
          </select>
        </label>
        <label class="ds-fail-next">
          <input
            type="checkbox"
            checked={failNext.value}
            onChange={(event) => {
              failNext.value = event.currentTarget.checked;
            }}
          />
          Fail next action / scan
        </label>
        {scenario.value === "scanning" && (
          <button type="button" onClick={() => chooseScenario("mixed")}>
            Complete scan
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            chooseScenario("mixed");
            failNext.value = false;
            stage.value = { kind: "terminal" };
          }}
        >
          Reset mock
        </button>
      </div>
      <Specimen
        name={variant.value === "A" ? "A · Dev servers side-panel tab" : "B · Workspace popover"}
        note={
          variant.value === "A"
            ? "Stays visible beside the terminal; the stage gives up the panel width."
            : "Press Dev servers in the workspace context; the terminal keeps its full width until the popover opens."
        }
        surface="none"
      >
        <div
          class="ds-preview"
          style={{
            "--sidebar-w": railVisible.value ? "220px" : "0px",
            "--dock-w": `${width.value}px`,
            "--ds-width": `${width.value}px`,
          }}
        >
          <DesktopChrome
            sidebar={railVisible.value}
            sidebarToggle={
              <SidebarFrameActions
                collapsed={false}
                onToggle={() => {
                  railVisible.value = false;
                }}
              />
            }
            toolbar={null}
            topTabs={null}
            status={null}
            onMacTitlebarDoubleClick={() => {}}
            sidebarNavigation={
              <nav class="ds-rail" aria-label="Mock workspace projects">
                <div class="ds-rail-heading">
                  <DeckIcon icon={FolderSimple} size={FEATURE_ICON} />
                  <strong>Workspace</strong>
                </div>
                <button
                  type="button"
                  class={context.value === "all" ? "is-active" : ""}
                  onClick={() => selectContext("all")}
                >
                  All projects
                </button>
                {CONTEXTS.filter((item) => item.id !== "all").map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    class={context.value === item.id ? "is-active" : ""}
                    onClick={() => selectContext(item.id)}
                  >
                    <DeckIcon
                      icon={item.id === "deck" || item.id === "academy" ? FolderSimple : GitBranch}
                      size={FEATURE_ICON}
                    />
                    <span>
                      {item.id === "deck"
                        ? "spacevibe-deck"
                        : item.label.replace("spacevibe-deck · ", "")}
                    </span>
                  </button>
                ))}
                <p>External servers belong to their checkout, even without a Deck terminal.</p>
              </nav>
            }
            stage={
              <main class={`stage stage--strip ds-stage ${showDock ? "stage--dock" : ""}`}>
                <div class="stage__strip ds-strip">
                  {!railVisible.value && (
                    <button
                      type="button"
                      class="ds-textbutton"
                      onClick={() => {
                        railVisible.value = true;
                      }}
                    >
                      Show sidebar
                    </button>
                  )}
                  <span class="ds-breadcrumb">{selected.label}</span>
                  {variant.value === "B" ? (
                    <button
                      type="button"
                      ref={trigger}
                      class="ds-context-trigger"
                      aria-haspopup="dialog"
                      aria-expanded={visible.value}
                      onClick={() => {
                        visible.value = !visible.value;
                      }}
                    >
                      <DeckIcon icon={Globe} size={FEATURE_ICON} />
                      Dev servers <span>{filtered.length}</span>
                    </button>
                  ) : (
                    !visible.value && (
                      <DockToggle
                        open={false}
                        onToggle={() => {
                          visible.value = true;
                        }}
                      />
                    )
                  )}
                </div>
                <div class="stage__tabs ds-terminal">
                  {stage.value.kind === "browser" ? (
                    <div class="ds-browser-preview">
                      <div>
                        <DeckIcon icon={Globe} size={FEATURE_ICON} />
                        <span>{stage.value.url}</span>
                        <button
                          type="button"
                          class="iconbtn"
                          aria-label="Close mock browser"
                          onClick={() => {
                            stage.value = { kind: "terminal" };
                          }}
                        >
                          <DeckIcon icon={X} size={FEATURE_ICON} />
                        </button>
                      </div>
                      <strong>
                        {stage.value.failed
                          ? "Page load failed · HTTP 500"
                          : `${stage.value.name} · mock page`}
                      </strong>
                      <p>
                        {stage.value.failed
                          ? "The listener is Running. The application returned an error."
                          : "Navigation preview only. No web page was requested."}
                      </p>
                    </div>
                  ) : (
                    <div class="ds-terminal-preview">
                      <span>{stage.value.name ?? "Terminal 1 · spacevibe-deck"}</span>
                      <pre>
                        {
                          "❯ npm run dev\n\n  VITE  ready in 184 ms\n\n  ➜ Local: http://localhost:5173/\n\n  Listening for changes…\n\n❯ "
                        }
                      </pre>
                      <p>Terminal preview · no PTY attached</p>
                    </div>
                  )}
                </div>
                {showDock && (
                  <aside class="dock-panel is-open ds-dock" aria-label="Mock side panel">
                    <div class="dock-panel__header">
                      <div class="dock-tabs" role="tablist" aria-label="Mock side panel tabs">
                        {[
                          { label: "File explorer", icon: TreeView },
                          { label: "Token usage", icon: Gauge },
                          { label: "Session history", icon: ClockCounterClockwise },
                          { label: "Dev servers", icon: Globe },
                        ].map((tab) => (
                          <button
                            type="button"
                            key={tab.label}
                            role="tab"
                            aria-selected={activeDockTab.value === tab.label}
                            aria-label={tab.label}
                            title={tab.label}
                            class={`iconbtn dock-tabs__chip ${activeDockTab.value === tab.label ? "is-active" : ""}`}
                            onClick={() => {
                              activeDockTab.value = tab.label;
                            }}
                          >
                            <DeckIcon icon={tab.icon} size={FEATURE_ICON} filled />
                          </button>
                        ))}
                      </div>
                      <DockToggle
                        open
                        size={FEATURE_ICON}
                        onToggle={() => {
                          visible.value = false;
                        }}
                      />
                    </div>
                    <div class="dock-panel__body" role="tabpanel" aria-label={activeDockTab.value}>
                      {activeDockTab.value === "Dev servers" ? (
                        panel
                      ) : (
                        <div class="ds-empty">
                          <strong>{activeDockTab.value}</strong>
                          <p>Context only. Select the globe tab to return to Dev servers.</p>
                        </div>
                      )}
                    </div>
                  </aside>
                )}
                {variant.value === "B" && visible.value && (
                  <aside
                    ref={popover}
                    class="ds-popover"
                    role="dialog"
                    aria-label="Dev servers workspace popover"
                  >
                    <div class="ds-popover-close">
                      <button
                        type="button"
                        class="iconbtn"
                        aria-label="Close Dev servers popover"
                        onClick={dismiss}
                      >
                        <DeckIcon icon={X} size={FEATURE_ICON} />
                      </button>
                    </div>
                    {panel}
                  </aside>
                )}
              </main>
            }
          />
        </div>
      </Specimen>
      <p
        class="ds-review-log"
        role={visible.value && activeDockTab.value === "Dev servers" ? undefined : "status"}
      >
        Simulation log: {feedback.value}
      </p>
      <div class="ds-switcher" aria-label="Prototype variant switcher">
        <button
          type="button"
          aria-label="Previous variant"
          onClick={() => switchVariant(variant.value === "A" ? "B" : "A")}
        >
          <DeckIcon icon={CaretLeft} size={FEATURE_ICON} />
        </button>
        <button
          type="button"
          aria-pressed={variant.value === "A"}
          onClick={() => switchVariant("A")}
        >
          A · Side panel
        </button>
        <button
          type="button"
          aria-pressed={variant.value === "B"}
          onClick={() => switchVariant("B")}
        >
          B · Workspace popover
        </button>
        <button
          type="button"
          aria-label="Next variant"
          onClick={() => switchVariant(variant.value === "A" ? "B" : "A")}
        >
          <DeckIcon icon={CaretRight} size={FEATURE_ICON} />
        </button>
      </div>
    </>
  );
}
