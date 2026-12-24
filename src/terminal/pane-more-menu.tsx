import { useRef } from "preact/hooks";
import {
  ArrowExpand01Icon,
  Cancel01Icon,
  MoreHorizontalIcon,
  SquareSplitHorizontalIcon,
  SquareSplitVerticalIcon,
} from "@hugeicons/core-free-icons";
import { shortcutLabel } from "../lib/shortcut-label";
import { Button } from "../ui/controls/button";
import { DeckIcon, type DeckGlyph } from "../ui/controls/deck-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/controls/dropdown-menu";
import { Kbd } from "../ui/controls/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/controls/tooltip";
import { StageMenuGuard } from "../ui/toolbar/toolbar-overflow-menu";
import { paneMenuLabel } from "../ui/toolbar/toolbar-label";
import type { ActionId } from "./action-registry";
import { paneHeaderActions, type PaneHeaderActionHandlers } from "./pane-header-actions";

/**
 * The pane header's one "more" button (RCP-20, MPR-4): a 24 icon box at the header's end that
 * opens the pane's own actions, named and chorded as the toolbar's `More` menu names them.
 *
 * Every row acts on the pane whose header holds the button, not on whichever pane is focused,
 * through the handlers `App` registered (`pane-header-actions.ts`), so no PTY, layout or close
 * module is touched. The chord on a row is the focused-pane shortcut for the same act.
 */

interface PaneMenuRow {
  readonly id: Extract<ActionId, "split-row" | "split-column" | "toggle-expand" | "close-pane">;
  readonly icon: DeckGlyph;
  run(actions: PaneHeaderActionHandlers, paneId: number): void;
}

const ROWS: readonly PaneMenuRow[] = [
  {
    id: "split-row",
    icon: SquareSplitHorizontalIcon,
    run: (actions, paneId) => actions.split(paneId, "row"),
  },
  {
    id: "split-column",
    icon: SquareSplitVerticalIcon,
    run: (actions, paneId) => actions.split(paneId, "column"),
  },
  {
    id: "toggle-expand",
    icon: ArrowExpand01Icon,
    run: (actions, paneId) => actions.toggleExpand(paneId),
  },
  { id: "close-pane", icon: Cancel01Icon, run: (actions, paneId) => actions.close(paneId) },
];

/** The bar is the pane's drag handle (`pane-drag.ts`): a press on the button must not start a drag. */
const stopDrag = (event: Event): void => event.stopPropagation();

export function PaneMoreMenu({ paneId }: { readonly paneId: number }) {
  const root = useRef<HTMLDivElement>(null);
  // A chosen row acts on this pane, so the pane's terminal takes the keyboard when the menu closes
  // and not the button. Escape and an outside press hand it back to the button (DL-13.2).
  const chosen = useRef(false);
  return (
    <div ref={root} class="pane-agent-header__more" onPointerDown={stopDrag} onMouseDown={stopDrag}>
      <DropdownMenu
        onOpenChange={(open: boolean) => {
          if (open) {
            chosen.current = false;
          }
        }}
      >
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                render={<Button variant="ghost" size="icon-sm" aria-label="Pane menu" />}
              />
            }
          >
            <DeckIcon icon={MoreHorizontalIcon} />
          </TooltipTrigger>
          <TooltipContent>Pane menu</TooltipContent>
        </Tooltip>
        <DropdownMenuContent
          align="end"
          className="stage-menu"
          finalFocus={() =>
            chosen.current
              ? (root.current?.closest(".pane")?.querySelector<HTMLElement>("textarea") ?? false)
              : true
          }
        >
          <StageMenuGuard />
          {ROWS.map((row) => {
            const chord = shortcutLabel(row.id);
            return (
              <DropdownMenuItem
                key={row.id}
                onClick={() => {
                  chosen.current = true;
                  row.run(paneHeaderActions(), paneId);
                }}
              >
                <DeckIcon icon={row.icon} />
                <span className="stage-menu__label">{paneMenuLabel(row.id)}</span>
                {chord === null ? null : <Kbd className="stage-menu__chord">{chord}</Kbd>}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
