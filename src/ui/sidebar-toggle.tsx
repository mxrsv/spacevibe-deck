import { PlusSignIcon, SidebarLeftIcon } from "@hugeicons/core-free-icons";
import type { ComponentChildren } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { DeckIcon, GLYPH_FEATURE } from "./controls/deck-icon";
import { createNewPaneDragController, type NewPaneDropDeps } from "./new-pane-drag";
import { getDesktopEnvironment } from "../lib/platform";

interface SidebarToggleProps {
  /** Painted state, not the setting: a live drag arms this before it writes. */
  readonly collapsed: boolean;
  onToggle(): void;
}

/**
 * The navigation sidebar's own hide control (DL-18.9).
 *
 * A component rather than markup inlined at its mount, because the gallery
 * composes `DesktopChrome` and its stage itself: anything written inside
 * `App`'s stage JSX is invisible to every specimen, so the shell the gallery
 * photographs would be missing a control the shipped shell has.
 *
 * State-free on purpose. It takes the painted `collapsed` and a callback and
 * reads no store, so a specimen can drive it from a local signal while `App`
 * drives it from settings — one component, one look, two owners. The one thing
 * it reads is the host's development flag, which is fixed for the process.
 *
 * `collapsed` drives the label and `aria-pressed` and NOTHING visual (DL-21.8):
 * a hidden sidebar is a change to the whole window, so painting the 24px button
 * as well said it twice. The ARIA state is the only readout a screen reader
 * gets, which is why it stays.
 *
 * A development build marks the button with a small dot (P5): the frame carries
 * no brand, so this is the only sign that the window is not a release. The dot
 * is decoration; its meaning rides in the accessible name and the title.
 */
export function SidebarToggle({ collapsed, onToggle }: SidebarToggleProps) {
  const development = getDesktopEnvironment().isDevelopment === true;
  const action = collapsed ? "Expand the sidebar" : "Collapse the sidebar";
  const label = development ? `${action} (Development build)` : action;
  return (
    <button
      type="button"
      class={development ? "iconbtn iconbtn--dev" : "iconbtn"}
      aria-label={label}
      aria-pressed={collapsed}
      title={label}
      onClick={onToggle}
    >
      <DeckIcon icon={SidebarLeftIcon} size={GLYPH_FEATURE} />
      {development ? <span class="iconbtn__dev-dot" aria-hidden="true" /> : null}
    </button>
  );
}

interface SidebarNewButtonProps {
  readonly disabled?: boolean;
  onOpenWorkspace(): void;
  readonly newPaneDrop?: NewPaneDropDeps;
}

/**
 * The workspace launcher (DL-27.14). On Electron it is a small `+ New` at the trailing end of the
 * sidebar identity row (amended 2026-10-07, mock D); Tauri's legacy rail still pins it, full
 * width, above its list. The visible word is `New`; the accessible name stays `New Workspace`.
 */
export function SidebarNewButton({
  disabled = false,
  onOpenWorkspace,
  newPaneDrop,
}: SidebarNewButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const dropRef = useRef<NewPaneDropDeps | undefined>(newPaneDrop);
  dropRef.current = newPaneDrop;

  useEffect(() => {
    const handle = buttonRef.current;
    if (handle === null) {
      return;
    }
    const controller = createNewPaneDragController(handle, {
      ghostLabel: "New agent pane",
      slotRects: () => dropRef.current?.slotRects() ?? [],
      onDragStart: () => dropRef.current?.onDragStart?.(),
      onDrop: (targetPaneId, edge) => {
        dropRef.current?.onDrop(targetPaneId, edge);
      },
    });
    return () => controller.dispose();
  }, []);

  return (
    <button
      ref={buttonRef}
      type="button"
      class="sidebar-new"
      disabled={disabled}
      title="Open a workspace — or drag onto a pane to add an agent there"
      aria-label="New Workspace"
      onClick={onOpenWorkspace}
    >
      <DeckIcon icon={PlusSignIcon} size={GLYPH_FEATURE} />
      <span>New</span>
    </button>
  );
}

/**
 * The sidebar's frame row, following the native traffic lights: the hide control and nothing else
 * (DL-18.9). The gap after it is the window's drag region.
 */
export function SidebarFrameActions(
  props: SidebarToggleProps & { readonly newButton?: ComponentChildren },
) {
  return (
    <div class="sidebar-frame-actions">
      <SidebarToggle collapsed={props.collapsed} onToggle={props.onToggle} />
      <span class="sidebar-frame-actions__spacer" data-tauri-drag-region />
      {props.newButton}
    </div>
  );
}
