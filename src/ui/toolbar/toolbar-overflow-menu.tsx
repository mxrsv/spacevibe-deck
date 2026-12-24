import { MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { Fragment, type ComponentChildren } from "preact";
import { useRef, useState } from "preact/hooks";
import {
  ActionTooltip,
  tooltipTriggerProps,
  useTooltipVisibility,
} from "../controls/action-tooltip";
import { Button } from "../controls/button";
import { DeckIcon, GLYPH_FEATURE, ListIcon, RAIL_ICON } from "../controls/deck-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGap,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "../controls/dropdown-menu";
import { Kbd } from "../controls/kbd";
import { useStageOverlayFlag } from "../worktree-card-menus";
import { groupToolbarItems } from "./toolbar-overflow";
import { isUnavailable, unavailableReason, type ToolbarItem } from "./toolbar-item";

/**
 * The `More` control and the menu it opens: the pane actions, a gap, then Browser, Prompts and
 * Settings (MPR-4, `stage.html:138-158`).
 *
 * It is the shared dropdown menu (RCP-21): 240 wide, 32 rows 2 apart, 4 inset, on `--popover-bg` at
 * `--elev-1`, with each chord as one badge (RCP-13). A row keeps its icon, its name, its chord and
 * its command path; an action that cannot run shows its reason in the chord's place and does not
 * activate. Groups part by an 8 gap, not a line (RCP-12). The menu paints no state on a toggle's
 * row: the surface it opens is the readout (DL-21.8).
 */

interface ToolbarMoreMenuProps {
  /** Pinned actions first, then whatever the width pushed out of the bar. */
  readonly items: readonly ToolbarItem[];
  /**
   * A surface anchored to the trigger while open — the Prompt Board popover, when its row lives in
   * the menu. The row that opened it is gone by then, so the trigger is what is left to hang it from.
   */
  readonly anchored?: ComponentChildren;
}

const TOOLTIP_ID = "action-tip-toolbar-more";

/**
 * Mount inside the content of a menu that hangs over the stage. The browser tab's native view
 * paints over any DOM, so it hides while the menu is up, and the terminal does not take the focus
 * back from it (`railCardMenuOpen`, as the other stage menus raise it).
 */
export function StageMenuGuard() {
  useStageOverlayFlag();
  return null;
}

export function ToolbarMoreMenu({ items, anchored }: ToolbarMoreMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tooltip = useTooltipVisibility();
  const [open, setOpen] = useState(false);
  // Set when a row that opens a surface is chosen: Prompts and Settings keep the focus their own
  // surface takes, so the menu does not hand it back to its trigger as it closes. Escape and an
  // outside press still do (DL-13.2), and so does a pane action, whose pane is not the trigger.
  const opened = useRef(false);
  // The menu has already answered what the tooltip would say.
  const showTooltip = tooltip.anchor !== null && !open;

  return (
    <span class="ftoolbar__slot">
      <DropdownMenu
        open={open}
        onOpenChange={(next: boolean) => {
          setOpen(next);
          if (next) {
            opened.current = false;
            tooltip.close();
          }
        }}
      >
        <DropdownMenuTrigger
          render={
            <Button
              ref={triggerRef}
              variant="ghost"
              size="icon"
              aria-label="More actions"
              aria-describedby={showTooltip ? TOOLTIP_ID : undefined}
              {...tooltipTriggerProps(tooltip, triggerRef)}
            />
          }
        >
          <DeckIcon icon={MoreHorizontalIcon} size={GLYPH_FEATURE} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="stage-menu" finalFocus={() => !opened.current}>
          <StageMenuGuard />
          {groupToolbarItems(items).map((view, index) => (
            <Fragment key={view.group}>
              {index > 0 && <DropdownMenuGap />}
              {view.items.map((item) => {
                const reason = unavailableReason(item);
                return (
                  <DropdownMenuItem
                    key={item.id}
                    className={item.state.kind === "active" ? "is-active" : undefined}
                    disabled={isUnavailable(item)}
                    onClick={() => {
                      opened.current = item.group === "global";
                      item.onActivate();
                    }}
                  >
                    <ListIcon icon={item.icon} size={RAIL_ICON} />
                    <span className="stage-menu__label">{item.label}</span>
                    {reason !== null ? (
                      <DropdownMenuShortcut>{reason}</DropdownMenuShortcut>
                    ) : item.shortcut === null ? null : (
                      <Kbd className="stage-menu__chord">{item.shortcut}</Kbd>
                    )}
                  </DropdownMenuItem>
                );
              })}
            </Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {showTooltip && tooltip.anchor !== null && (
        <ActionTooltip
          id={TOOLTIP_ID}
          label="More actions"
          shortcut={null}
          reason={null}
          anchor={tooltip.anchor}
        />
      )}
      {anchored}
    </span>
  );
}
