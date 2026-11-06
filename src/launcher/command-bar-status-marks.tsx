import { Edit02Icon, GitMergeIcon } from "@hugeicons/core-free-icons";
import { DiffCounts } from "../files/ui/changes-list";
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

/** The commits a worktree is ahead of and behind the default branch, as its line count's tip says. */
function commitsLine(ahead: number, behind: number, defaultBranch: string): string | null {
  const parts = [
    ahead > 0 ? `${plural(ahead, "commit", "commits")} ahead` : null,
    behind > 0 ? `${behind} behind` : null,
  ].filter((part) => part !== null);
  return parts.length === 0 ? null : `${parts.join(", ")} ${defaultBranch}`;
}

/**
 * LW-6, LBX-20: uncommitted count when above zero, `merged`, and the worktree's own change as
 * `+N −M` in the diff's colours (DL-3.2). The commits ahead and behind live in that count's tip:
 * on the row they repeated what the line count shows, and behind ran into the hundreds.
 */
export function WorktreeStatusMarks({
  status,
  defaultBranch,
}: {
  readonly status: BarWorktreeStatus;
  readonly defaultBranch: string;
}) {
  const { dirtyCount, merged, ahead, behind, added, removed, isMain } = status;
  const lines = `${plural(added, "line", "lines")} added, ${removed} removed since ${defaultBranch}`;
  const commits = commitsLine(ahead, behind, defaultBranch);
  const meaning = commits === null ? lines : `${lines}; ${commits}`;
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
      {added + removed > 0 ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <span
                class="command-bar__mark command-bar__lines command-bar__meta"
                aria-label={meaning}
              />
            }
          >
            <DiffCounts added={added} removed={removed} />
          </TooltipTrigger>
          <TooltipContent>{meaning}</TooltipContent>
        </Tooltip>
      ) : null}
    </span>
  );
}
