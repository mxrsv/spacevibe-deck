import { Cancel01Icon, GitBranchIcon, Undo02Icon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/cn";
import type { RememberedPane } from "../../lib/session-schema";
import { formatShortAge } from "../agent-rail-model";
import { AgentGlyph } from "../controls/agent-glyph";
import { Button } from "../controls/button";
import { rowActionsGround, stateClasses } from "../blocks/recipe-classes";
import { DeckIcon, GLYPH_FEATURE, GLYPH_INLINE } from "../controls/deck-icon";
import { REVEAL, Tip } from "./project-rail-menu-parts";
import {
  ROW_END_CELL,
  ROW_LAYOUT,
  ROW_LEAD,
  ROW_LOGO,
  ROW_MAIN,
  ROW_META,
  ROW_NESTED,
} from "./project-rail-row";
import { railNow } from "./project-rail-state";
import type { RememberedRowModel } from "./remembered-rows";

/** Time since the pane was last seen. Its own component so a clock tick wakes this text only. */
function SavedAge({ savedAt }: { readonly savedAt: number }) {
  return <>{formatShortAge(savedAt, railNow.value)}</>;
}

export interface RememberedRailRowProps {
  readonly row: RememberedRowModel;
  /** A row under a linked worktree's label line, indented like the label. */
  readonly nested?: boolean;
  readonly onResume: (pane: RememberedPane) => void;
  readonly onForget: (pane: RememberedPane) => void;
}

/**
 * A remembered agent pane (launcher spec LCH-2, RCP-18): the live row's box, quiet. No state
 * mark (its slot stays empty), the logo at half opacity, the title muted, no needs-you tint and
 * no fail ink. Hover or focus swaps the age for a resume mark inside the fixed end cell and lays
 * the forget ✕ before it. Not in the Tab order (the arrow keys walk the list); a press resumes.
 */
export function RememberedRailRow({
  row,
  nested = false,
  onResume,
  onForget,
}: RememberedRailRowProps) {
  const { pane, title, branch } = row;
  const id = `remembered:${pane.id}`;
  return (
    <div data-rail-item={id} data-remembered className="group/item relative">
      {/* raw-control: a whole-row click target; no Button variant spans a two-line row */}
      <button
        type="button"
        data-rail-row={id}
        tabIndex={-1}
        onClick={() => onResume(pane)}
        className={cn(ROW_LAYOUT, nested && ROW_NESTED, stateClasses(false))}
      >
        {/* RCP-18: the slot stays, empty, so the titles line up with the live rows'. */}
        <span className={ROW_LEAD} />
        <span className={ROW_LOGO}>
          {/* Opacity alone dims it: DL-1.3 bans `filter`. */}
          <AgentGlyph
            agent={pane.agent}
            className="size-(--icon-16) shrink-0 opacity-(--state-disabled-opacity)"
          />
        </span>
        <span className={ROW_MAIN}>
          <span className="truncate text-sm leading-(--leading-body) text-(--text-muted)">
            {title}
          </span>
          <span className={ROW_META}>
            {branch === null ? null : (
              <>
                <DeckIcon icon={GitBranchIcon} size={GLYPH_INLINE} class="shrink-0" />
                <span className="min-w-0 truncate">{branch}</span>
              </>
            )}
          </span>
        </span>
        {/* The fixed end cell: the age and the resume mark swap in one grid cell, so nothing
            moves (RCP-18). */}
        <span className={ROW_END_CELL}>
          <span className="[grid-area:1/1] group-hover/item:invisible group-focus-within/item:invisible">
            <SavedAge savedAt={pane.savedAt} />
          </span>
          <span
            data-resume-mark
            className="invisible flex text-(--text-primary) [grid-area:1/1] group-hover/item:visible group-focus-within/item:visible"
          >
            {/* The mock's `undo`: a counter-clockwise arrow, resume reading as going back. */}
            <DeckIcon icon={Undo02Icon} size={GLYPH_FEATURE} />
          </span>
        </span>
        <span className="sr-only">Resume this conversation</span>
      </button>
      {/* RCP-19: on a remembered row the actions sit before the age cell. */}
      <div className={cn(rowActionsGround(false), "right-(--row-end-w) rounded-none", REVEAL)}>
        <Tip
          label="Forget"
          button={
            <Button
              variant="ghost"
              size="icon-sm"
              tabIndex={-1}
              aria-label={`Forget ${title}`}
              onClick={() => onForget(pane)}
            />
          }
        >
          <DeckIcon icon={Cancel01Icon} />
        </Tip>
      </div>
    </div>
  );
}
