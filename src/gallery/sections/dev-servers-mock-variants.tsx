/**
 * The two placements being compared, both inside the real window shell
 * (`DesktopChrome`, the agent rail, the strip, the toolbar):
 *
 *   A — a fourth tab in the docked side panel (`DockPanel` + `DockTabs`).
 *   B — a chip on the stage strip that hangs a popover (DL §13), the way the
 *       needs-you chip does.
 *
 * Both draw `DevServersBody` from the same `DevServerMock`, so flipping A↔B
 * shows the same moment. `dev-servers` is not a `DockTab` and has no action id
 * yet, hence the two casts below — production adds both to their registries.
 */
import { HardDrives } from "@phosphor-icons/react";
import { useSignal } from "@preact/signals";
import { createPortal } from "preact/compat";
import { useEffect, useRef } from "preact/hooks";
import { DEFAULT_SETTINGS, type DockTab } from "../../settings/settings-schema";
import { activeTabIndex, tabViews } from "../../terminal/tabs-store";
import { SIDEBAR_COLUMN_WIDTH } from "../../ui/panel-resize";
import { DesktopChrome } from "../../ui/desktop-chrome";
import { DockPanel } from "../../ui/dock/dock-panel";
import { DockToggle } from "../../ui/dock/dock-toggle";
import { DOCK_TABS, type DockTabDescriptor } from "../../ui/dock/dock-tab-registry";
import {
  ActionTooltip,
  tooltipTriggerProps,
  useTooltipVisibility,
} from "../../ui/controls/action-tooltip";
import { DeckIcon, CHROME_ICON, FEATURE_ICON } from "../../ui/controls/deck-icon";
import type { ActionId } from "../../terminal/action-registry";
import {
  agentRailNavigationSpecimen,
  deckToolbarSpecimen,
  NOOP,
  repositoryScopedTabStripSpecimen,
  sidebarFrameActionsSpecimen,
} from "../chrome-fixtures";
import { DevServersBody } from "./dev-servers-mock-body";
import { displayState, type DevServerMock } from "./dev-servers-mock-model";

const DEV_TAB_ID = "dev-servers" as DockTab;
const DEV_TAB: DockTabDescriptor = {
  id: DEV_TAB_ID,
  label: "Dev servers",
  icon: HardDrives,
  // No chord yet: `shortcutLabel` finds no binding for an unknown id and prints none.
  action: "dev-servers" as ActionId,
};
const TABS: readonly DockTabDescriptor[] = [...DOCK_TABS, DEV_TAB];

const selectTab = (index: number): void => {
  activeTabIndex.value = index;
};
const currentPath = (): string | null =>
  tabViews.value[activeTabIndex.value]?.workspacePath ?? null;

function StageNotes({ mock }: { readonly mock: DevServerMock }) {
  const { browser, terminal } = mock.surfaces.value;
  return (
    <div class="dsm-stage" aria-label="Simulated stage">
      <p>
        <span class="dsm-stage__k">Deck browser</span>
        <span>{browser ?? "—"}</span>
      </p>
      <p>
        <span class="dsm-stage__k">Focused terminal</span>
        <span>{terminal ?? "—"}</span>
      </p>
      <p class="dsm-stage__note">Simulated. Nothing was opened, copied or focused for real.</p>
    </div>
  );
}

interface ShellProps {
  readonly mock: DevServerMock;
  readonly stripExtra?: preact.ComponentChildren;
  readonly dock?: preact.ComponentChildren;
  readonly dockWidth: number;
}

function MockShell({ mock, stripExtra, dock, dockWidth }: ShellProps) {
  return (
    <div
      class="dsm-shell"
      style={{
        "--sidebar-w": `${DEFAULT_SETTINGS.sidebarWidth}px`,
        "--sidebar-col": `${SIDEBAR_COLUMN_WIDTH}px`,
      }}
    >
      <DesktopChrome
        sidebar
        sidebarToggle={sidebarFrameActionsSpecimen()}
        toolbar={null}
        sidebarNavigation={agentRailNavigationSpecimen({ onSelectTab: selectTab })}
        topTabs={null}
        stage={
          <main
            class={`stage stage--strip ${dock !== undefined ? "stage--dock" : ""}`}
            style={dock !== undefined ? { "--dock-w": `${dockWidth}px` } : undefined}
          >
            <div class="stage__strip" data-tauri-drag-region>
              {repositoryScopedTabStripSpecimen()}
              <div class="stage__strip-actions">
                {stripExtra}
                {deckToolbarSpecimen()}
              </div>
              {dock === undefined ? <DockToggle open={false} onToggle={NOOP} /> : null}
            </div>
            <div class="stage__tabs">
              <StageNotes mock={mock} />
            </div>
            {dock}
          </main>
        }
        status={null}
        onMacTitlebarDoubleClick={NOOP}
      />
    </div>
  );
}

export function DockVariant({
  mock,
  width,
}: {
  readonly mock: DevServerMock;
  readonly width: number;
}) {
  const tab = useSignal<DockTab>(DEV_TAB_ID);
  return (
    <MockShell
      mock={mock}
      dockWidth={width}
      dock={
        <DockPanel
          tabs={TABS}
          activeTab={tab.value}
          onSelectTab={(next) => {
            tab.value = next;
          }}
          width={width}
          onWidthChange={NOOP}
          onClose={NOOP}
        >
          {tab.value === DEV_TAB_ID ? (
            <DevServersBody mock={mock} subjectPath={currentPath()} />
          ) : (
            <p class="explorer-tab__empty">
              The “{tab.value}” tab is unchanged and not part of this mock.
            </p>
          )}
        </DockPanel>
      }
    />
  );
}

const POPOVER_WIDTH = 360;
const POPOVER_GAP = 6;
const POPOVER_EDGE = 8;

function DevServersChip({ mock }: { readonly mock: DevServerMock }) {
  const open = useSignal<Pick<DOMRect, "right" | "bottom"> | null>(null);
  const chip = useRef<HTMLButtonElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const tooltip = useTooltipVisibility();
  const path = currentPath();
  const clock = mock.clock.value;
  const running = mock.instances.value.filter(
    (i) => i.worktree === path && displayState(i, clock) === "running",
  ).length;
  const failed = mock.scanFailing.value && mock.lastCompleteScan.value !== null;
  const name = `Dev servers — ${running} running${failed ? ", scan failed" : ""}`;
  const dismiss = (restoreFocus: boolean): void => {
    open.value = null;
    if (restoreFocus) {
      chip.current?.focus();
    }
  };

  useEffect(() => {
    if (open.value === null) {
      return;
    }
    holder.current?.querySelector<HTMLElement>("[data-col]")?.focus();
    const outside = (target: Node): boolean =>
      holder.current?.contains(target) !== true && chip.current?.contains(target) !== true;
    const onDown = (event: PointerEvent): void => {
      if (outside(event.target as Node)) {
        dismiss(false);
      }
    };
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        dismiss(true);
      }
    };
    const onFocusIn = (event: FocusEvent): void => {
      if (outside(event.target as Node)) {
        dismiss(false);
      }
    };
    const onResize = (): void => dismiss(false);
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("focusin", onFocusIn);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("resize", onResize);
    };
  }, [open.value === null]);

  const anchor = open.value;
  const right = anchor === null ? 0 : Math.max(POPOVER_EDGE, window.innerWidth - anchor.right);
  return (
    <span class="attn-chip-slot">
      <button
        ref={chip}
        type="button"
        class="attn-chip dsm-chip"
        data-tone={failed ? "failed" : "ok"}
        aria-label={name}
        aria-haspopup="dialog"
        aria-expanded={anchor !== null}
        aria-describedby={tooltip.anchor !== null && anchor === null ? "dsm-chip-tip" : undefined}
        {...tooltipTriggerProps(tooltip, chip)}
        onClick={(event) => {
          tooltip.close();
          open.value = anchor === null ? event.currentTarget.getBoundingClientRect() : null;
        }}
      >
        <DeckIcon icon={HardDrives} size={CHROME_ICON} />
        <span>{running}</span>
        {/* Live dot (DL-3.2 colours): green and radiating while something is
            listening, red and still when the scan failed so the count may be
            stale, absent when nothing runs. The loop is the owner's request
            (2026-10-09) and needs a DL-1.2 amendment before it can ship. */}
        {(failed || running > 0) && (
          <span
            class="dsm-chip__dot"
            data-tone={failed ? "failed" : "running"}
            aria-hidden="true"
          />
        )}
      </button>
      {tooltip.anchor !== null && anchor === null && (
        <ActionTooltip
          id="dsm-chip-tip"
          label={name}
          shortcut={null}
          reason={null}
          anchor={tooltip.anchor}
        />
      )}
      {anchor !== null &&
        createPortal(
          <div ref={holder} class="attn-pop-holder">
            <div
              class="dsm-pop"
              role="dialog"
              aria-label="Dev servers"
              style={{
                right: `${Math.min(right, window.innerWidth - POPOVER_WIDTH - POPOVER_EDGE)}px`,
                top: `${anchor.bottom + POPOVER_GAP}px`,
                maxHeight: `${Math.max(0, window.innerHeight - anchor.bottom - POPOVER_GAP - POPOVER_EDGE)}px`,
              }}
            >
              <h2 class="dsm-pop__title">
                <DeckIcon icon={HardDrives} size={FEATURE_ICON} />
                Dev servers
              </h2>
              <DevServersBody mock={mock} subjectPath={path} onAfterOpen={() => dismiss(false)} />
            </div>
          </div>,
          document.body,
        )}
    </span>
  );
}

export function PopoverVariant({ mock }: { readonly mock: DevServerMock }) {
  return (
    <MockShell
      mock={mock}
      dockWidth={DEFAULT_SETTINGS.dockWidth}
      stripExtra={<DevServersChip mock={mock} />}
    />
  );
}
