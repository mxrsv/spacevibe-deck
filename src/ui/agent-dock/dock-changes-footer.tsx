import { FolderTreeIcon, LeftToRightListBulletIcon } from "@hugeicons/core-free-icons";
import { ChangeCounts } from "../blocks/change-counts";
import { DeckIcon, type DeckGlyph } from "../controls/deck-icon";
import { ToggleGroup, ToggleGroupItem } from "../controls/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "../controls/tooltip";
import type { DockChangesMode } from "./dock-changes-mode";

const MODES: readonly {
  readonly mode: DockChangesMode;
  readonly label: string;
  readonly icon: DeckGlyph;
}[] = [
  { mode: "list", label: "Show as a list", icon: LeftToRightListBulletIcon },
  { mode: "tree", label: "Show as a tree", icon: FolderTreeIcon },
];

export interface DockChangesFooterProps {
  readonly files: number;
  readonly added: number;
  readonly removed: number;
  readonly mode: DockChangesMode;
  onMode(mode: DockChangesMode): void;
}

/**
 * The Changes view's panel footer (MPR-5, RCP-21, DOC-08): a 32 strip on the 3% resting wash, a
 * step in the ground and no line, with the totals ("6 files +94 −90") and the list/tree toggle
 * for the pane beside the cards. The toggle is always there, as the mock draws it; the mode it
 * sets applies whenever the pane shows (a dock widened to the mock's 560 or wider).
 */
export function DockChangesFooter({ files, added, removed, mode, onMode }: DockChangesFooterProps) {
  return (
    <div
      role="group"
      aria-label="Totals"
      className="flex h-(--row-32) shrink-0 items-center gap-(--space-group-md) bg-(--tab-rest-bg) px-3"
    >
      <span className="min-w-0 truncate text-xs leading-(--leading-meta) tabular-nums text-(--text-faint)">
        {files} {files === 1 ? "file" : "files"}
      </span>
      {/* Whitespace between flex items is not drawn; it keeps the text one reading. */}{" "}
      <ChangeCounts added={added} removed={removed} sans />
      <ToggleGroup
        aria-label="List or tree"
        variant="outline"
        size="sm"
        spacing={0}
        className="ml-auto"
        value={[mode]}
        onValueChange={(next: string[]) => {
          // Pressing the chosen segment again reports nothing: keep the mode.
          const chosen = MODES.find((entry) => entry.mode === next[0]);
          if (chosen !== undefined) {
            onMode(chosen.mode);
          }
        }}
      >
        {MODES.map((entry) => (
          <Tooltip key={entry.mode}>
            <TooltipTrigger
              render={<ToggleGroupItem value={entry.mode} aria-label={entry.label} />}
            >
              <DeckIcon icon={entry.icon} />
            </TooltipTrigger>
            <TooltipContent side="top">{entry.label}</TooltipContent>
          </Tooltip>
        ))}
      </ToggleGroup>
    </div>
  );
}
