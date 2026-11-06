import type { ComponentChildren } from "preact";
import "./stage-launcher-slot.css";

interface StageLauncherSlotProps {
  /** The launcher itself: the command bar. */
  readonly children?: ComponentChildren;
  /** Raised over a live space: the panes stay visible, dimmed, behind the bar (LCH-4). */
  readonly floating?: boolean;
  /**
   * A press on the dimmed stage around a floating bar (LBX-22). Only the scrim itself counts: a
   * press inside the bar, or on the rail beside the stage (which retargets the bar), does not.
   */
  readonly onDismiss?: () => void;
}

/** The stage's launcher, shown while the window has no live tab (LCH-1) or raised over one. */
export function StageLauncherSlot({
  children,
  floating = false,
  onDismiss,
}: StageLauncherSlotProps) {
  return (
    <section
      class={`stage-launcher${floating ? " stage-launcher--floating" : ""}`}
      data-stage-launcher=""
      // DL-29.4: a dismissal reads the press, so a drag that ends on the scrim does not close.
      onPointerDown={(event: PointerEvent) => {
        if (floating && event.target === event.currentTarget) onDismiss?.();
      }}
    >
      {children}
    </section>
  );
}
