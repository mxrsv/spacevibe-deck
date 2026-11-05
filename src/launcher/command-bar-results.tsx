import { GitBranchIcon, GitForkIcon } from "@hugeicons/core-free-icons";
import { AgentGlyph } from "../ui/controls/agent-glyph";
import { Button } from "../ui/controls/button";
import { DeckIcon, GLYPH_ROW } from "../ui/controls/deck-icon";
import type { BarRow } from "./bar-results";
import { CommandBarProjectLogo } from "./command-bar-project-logo";

export const BAR_RESULTS_ID = "command-bar-results";
export const barRowId = (row: BarRow): string => `command-bar-result-${row.key}`;

function RowMark({ row }: { readonly row: BarRow }) {
  switch (row.kind) {
    case "agent":
      return (
        <AgentGlyph
          agent={row.id.startsWith("custom:") ? row.label : row.id}
          className="command-bar__hit-glyph"
        />
      );
    case "project":
      return <CommandBarProjectLogo path={row.path} />;
    case "branch":
      return <DeckIcon icon={GitBranchIcon} size={GLYPH_ROW} />;
    default:
      return <DeckIcon icon={GitForkIcon} size={GLYPH_ROW} />;
  }
}

export interface CommandBarResultsProps {
  readonly rows: readonly BarRow[];
  /** The highlighted row's index; null while nothing is. */
  readonly highlighted: number | null;
  readonly onHighlight: (index: number) => void;
  readonly onApply: (row: BarRow) => void;
}

/** LW-3: the list under the bar. A press or Enter on a row only sets state (LW-4). */
export function CommandBarResults({
  rows,
  highlighted,
  onHighlight,
  onApply,
}: CommandBarResultsProps) {
  if (rows.length === 0) return null;
  return (
    <div class="command-bar__hits" id={BAR_RESULTS_ID} role="listbox" aria-label="Results">
      {rows.map((row, at) => (
        <Button
          key={row.key}
          id={barRowId(row)}
          variant="ghost"
          role="option"
          aria-selected={at === highlighted}
          tabIndex={-1}
          className="command-bar__hit"
          data-kind={row.kind}
          data-highlighted={at === highlighted ? "" : undefined}
          onMouseMove={() => onHighlight(at)}
          onClick={() => onApply(row)}
        >
          <RowMark row={row} />
          <span class="command-bar__hit-name">{row.label}</span>
          {"detail" in row && row.detail ? (
            <span class="command-bar__hit-age command-bar__meta">{row.detail}</span>
          ) : null}
        </Button>
      ))}
    </div>
  );
}
