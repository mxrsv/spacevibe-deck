import { ServerStack01Icon } from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useRef, useState } from "preact/hooks";
import type { DevServerCapability } from "../../dev-servers/dev-server-types";
import {
  ActionTooltip,
  tooltipTriggerProps,
  useTooltipVisibility,
} from "../controls/action-tooltip";
import { Chip } from "../blocks/chip";
import { DeckIcon, GLYPH_INLINE } from "../controls/deck-icon";
import { chipSummary } from "./dev-server-model";
import { DevServersPopover, type DevServersPopoverProps } from "./dev-servers-popover";

/**
 * The strip's dev servers chip (DL-36.1): a server stack and the number of servers running in the
 * active checkout, and beside it a dot that is live while that number is above zero. A press opens
 * the popover. It is the shared `Chip` (MPR-4).
 *
 * Like the needs-you chip it is absent at zero (the mock draws no chip when nothing runs). It
 * stays when the last scan failed, so the red dot and the Retry in the popover remain reachable.
 * It is also absent while the host cannot discover anything (Tauri, the browser preview, Windows
 * and Linux) and until the host has said so, because a chip that offers an empty list there would
 * be a lie.
 *
 * It owns nothing but its open state; the scan itself is the store's.
 */

export interface DevServersChipProps extends Omit<
  DevServersPopoverProps,
  "anchor" | "trigger" | "onDismiss" | "onDone"
> {
  readonly capability: DevServerCapability | null;
}

const TOOLTIP_ID = "action-tip-dev-servers";

export function DevServersChip({ capability, ...popover }: DevServersChipProps) {
  const [anchor, setAnchor] = useState<Pick<DOMRect, "right" | "bottom"> | null>(null);
  const chipRef = useRef<HTMLButtonElement>(null);
  const tooltip = useTooltipVisibility();

  const dismiss = useCallback((restoreFocus: boolean): void => {
    setAnchor(null);
    if (restoreFocus) {
      chipRef.current?.focus();
    }
  }, []);

  const summary =
    capability === null || !capability.available
      ? null
      : chipSummary(popover.snapshot, popover.failed, popover.subject, popover.scans);
  const hidden = summary === null || (summary.running === 0 && !summary.scanFailed);

  // The list must not come back already open when a server starts again.
  useEffect(() => {
    if (hidden) {
      setAnchor(null);
    }
  }, [hidden]);

  if (summary === null || hidden) {
    return null;
  }

  const { running, scanFailed } = summary;
  const open = anchor !== null;
  // The word is for a screen reader, which cannot see the dot's colour.
  const name = `Dev servers — ${running} running${scanFailed ? ", last scan failed" : ""}`;
  // red once the reading is not to be trusted; green while something runs (the chip is absent
  // when neither is true).
  const dot = scanFailed ? "failed" : "running";

  return (
    <span class="attn-chip-slot">
      <Chip
        ref={chipRef}
        quiet
        className="attn-chip dsv-chip"
        aria-label={name}
        aria-haspopup="dialog"
        aria-expanded={open}
        // The popover has already answered what the tooltip would say.
        aria-describedby={tooltip.anchor !== null && !open ? TOOLTIP_ID : undefined}
        {...tooltipTriggerProps(tooltip, chipRef)}
        onClick={(event) => {
          tooltip.close();
          if (open) {
            setAnchor(null);
            return;
          }
          const rect = event.currentTarget.getBoundingClientRect();
          setAnchor({ right: rect.right, bottom: rect.bottom });
        }}
      >
        <DeckIcon icon={ServerStack01Icon} size={GLYPH_INLINE} />
        <span aria-hidden="true">{running}</span>
        <span class="dsv-chip__dot" data-tone={dot} aria-hidden="true" />
      </Chip>
      {tooltip.anchor !== null && !open && (
        <ActionTooltip
          id={TOOLTIP_ID}
          label={name}
          shortcut={null}
          reason={null}
          anchor={tooltip.anchor}
        />
      )}
      {anchor !== null && (
        <DevServersPopover
          {...popover}
          anchor={anchor}
          trigger={chipRef.current}
          onDismiss={dismiss}
          onDone={() => dismiss(false)}
        />
      )}
    </span>
  );
}
