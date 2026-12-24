import { trackCapturedDrag } from "../captured-pointer-drag";
import { TREE_PANE_DEFAULT, TREE_PANE_MIN, dockTreeWidth } from "./agent-dock-state";

/** The tree keeps at most this share of the body, so the editor keeps the rest. */
const TREE_PANE_MAX_SHARE = 0.5;

/** `width` held between the floor and half the body; a body too narrow for the floor keeps the floor. */
export function clampTreeWidth(width: number, bodyWidth: number): number {
  return Math.max(TREE_PANE_MIN, Math.min(width, bodyWidth * TREE_PANE_MAX_SHARE));
}

/**
 * The seam between a file's editor and its tree pane: a drag resizes the pane, a double press
 * restores the default. It sits on the pane's left edge, so dragging left widens it. It reuses
 * the dock grip's look (`.dock-panel__grip`): nothing painted at rest, the hairline lit on hover.
 */
export function DockTreeGrip() {
  const start = (event: PointerEvent): void => {
    event.preventDefault();
    const grip = event.currentTarget as HTMLElement;
    const bodyWidth = grip.parentElement?.parentElement?.clientWidth ?? 0;
    const startX = event.clientX;
    const startWidth = dockTreeWidth.value;
    grip.classList.add("is-dragging");
    trackCapturedDrag(grip, event.pointerId, {
      onMove: (move) => {
        dockTreeWidth.value = clampTreeWidth(startWidth + (startX - move.clientX), bodyWidth);
      },
      onEnd: () => grip.classList.remove("is-dragging"),
    });
  };
  return (
    <div
      class="dock-panel__grip"
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the file tree"
      onPointerDown={start}
      onDblClick={() => {
        dockTreeWidth.value = TREE_PANE_DEFAULT;
      }}
    />
  );
}
