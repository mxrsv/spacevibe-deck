import {
  ArrowDown02Icon,
  ArrowUp02Icon,
  Edit02Icon,
  GitMergeIcon,
} from "@hugeicons/core-free-icons";
import { DeckIcon, GLYPH_ROW, type DeckGlyph } from "../ui/controls/deck-icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/controls/tooltip";
import type { BarWorktreeStatus } from "./bar-results";
import "./command-bar-removal.css";

function Mark({
  meaning,
  icon,
  count,
}: {
  readonly meaning: string;
  readonly icon: DeckGlyph;
  readonly count?: number;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span class="command-bar__mark command-bar__meta" aria-label={meaning} />}
      >
        <DeckIcon icon={icon} size={GLYPH_ROW} />
        {count === undefined ? null : <span>{count}</span>}
      </TooltipTrigger>
      <TooltipContent>{meaning}</TooltipContent>
    </Tooltip>
  );
}

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** LW-6: uncommitted count when above zero, `merged`, and ahead/behind when nonzero. */
export function WorktreeStatusMarks({
  status,
  defaultBranch,
}: {
  readonly status: BarWorktreeStatus;
  readonly defaultBranch: string;
}) {
  const { dirtyCount, merged, ahead, behind, isMain } = status;
  return (
    <span class="command-bar__marks">
      {dirtyCount > 0 ? (
        <Mark
          icon={Edit02Icon}
          count={dirtyCount}
          meaning={`${plural(dirtyCount, "uncommitted file", "uncommitted files")}`}
        />
      ) : null}
      {!isMain && merged ? (
        <Mark icon={GitMergeIcon} meaning={`Merged into ${defaultBranch}`} />
      ) : null}
      {ahead > 0 ? (
        <Mark
          icon={ArrowUp02Icon}
          count={ahead}
          meaning={`${plural(ahead, "commit", "commits")} ahead`}
        />
      ) : null}
      {behind > 0 ? (
        <Mark
          icon={ArrowDown02Icon}
          count={behind}
          meaning={`${plural(behind, "commit", "commits")} behind`}
        />
      ) : null}
    </span>
  );
}
