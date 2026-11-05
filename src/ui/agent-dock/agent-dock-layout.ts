/**
 * Where the stacked dock sits and how wide it is (spec LAY-9, OD-4).
 *
 * The column rests at the mock's 360px and widens to the mock's 560px (`dock.js` `col(360, ...)`
 * and `col(560, ...)`; MPR-1 to MPR-8 take the widths from the mock). It resizes by the same grip
 * as the tabbed dock (`DockResizeGrip`) and keeps its width in a narrow window; a dragged width is
 * capped by the window instead. These are the dock's own sizes, not global tokens.
 */
import { computed, signal } from "@preact/signals";
import { isReleaseSwitchEnabled } from "../../lib/release-switches";
import { DEFAULT_SETTINGS } from "../../settings/settings-schema";
import { rendererReleaseSwitches } from "../../terminal/action-availability";
import { dockWidthCeiling } from "../panel-resize";

/** The width the column rests at; also the tabbed dock's floor (`DOCK_WIDTH_MIN`). */
export const AGENT_DOCK_WIDTH = 360;

/**
 * The 1px `border-left` the column carries (`27-dock-stacked.css`). It sits inside the column's
 * width, so a column of 560 has a body of 559.
 */
export const AGENT_DOCK_SEAM = 1;

/** Read at render time, never into a constant (release-switch convention). */
export function agentDockEnabled(): boolean {
  return isReleaseSwitchEnabled("agentDock", rendererReleaseSwitches());
}

/** The width the strip's maximize control gives the dock: the mock's widened dock. */
export const AGENT_DOCK_WIDE = 560;
/** What the window must keep for the sidebar and a usable stage beside a wide dock. */
export const AGENT_DOCK_STAGE_RESERVE = 760;

const windowWidth = signal(typeof window === "undefined" ? 0 : window.innerWidth);
if (typeof window !== "undefined") {
  window.addEventListener("resize", () => {
    windowWidth.value = window.innerWidth;
  });
}

/**
 * The width the stage and the diff column leave for the dock (`--dock-w`). With the switch off it
 * is the live drag width, else the stored one, untouched. With it on, the column rests at 360px
 * while the stored width is still the legacy default (420, which nobody chose); a width the user
 * dragged to is honoured. The live width wins during a drag, so the column follows the pointer.
 */
export function dockStageWidth(storedWidth: number, liveWidth: number | null = null): number {
  if (!agentDockEnabled()) {
    return liveWidth ?? storedWidth;
  }
  if (liveWidth !== null) {
    return liveWidth;
  }
  if (dockMaximized.value) {
    return AGENT_DOCK_WIDE;
  }
  if (storedWidth === DEFAULT_SETTINGS.dockWidth) {
    return AGENT_DOCK_WIDTH;
  }
  // A width dragged on a big display must not outgrow a smaller window it is reopened in.
  return Math.min(storedWidth, dockWidthCeiling(windowWidth.value));
}

/** Whether the window can give the dock `AGENT_DOCK_WIDE` and still leave the stage its reserve. */
export const dockWideAffordable = computed(
  () => windowWidth.value - AGENT_DOCK_WIDE >= AGENT_DOCK_STAGE_RESERVE,
);

/**
 * The strip's maximize control (window-scoped, R5, never written to settings). It is a request,
 * not a width: the stored width stays under it, so clearing it is the restore. It is not carried
 * by `dockWidthLive`, because a live width reads as a drag in flight and would keep a dock the
 * user hides painted open (`dockPaintedOpen`). A grip drag clears it, as the new width is theirs.
 */
export const dockWideRequested = signal(false);

/** Whether the dock is painted wide right now: asked for, and the window still affords it. */
export const dockMaximized = computed(() => dockWideRequested.value && dockWideAffordable.value);

export function toggleDockMaximized(): void {
  dockWideRequested.value = !dockMaximized.value;
}
