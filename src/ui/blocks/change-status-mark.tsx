import { Add01Icon, MinusSignIcon } from "@hugeicons/core-free-icons";
import type { ChangeStatus } from "../../host/git-changes-host";
import { STATUS_WORD } from "../../files/changes/changes-model";
import { DeckIcon, GLYPH_INLINE } from "../controls/deck-icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "../controls/tooltip";

/**
 * A changed file's status as a mark, never a letter (P11). A modified or renamed file ends in a
 * small accent dot, an added or untracked one in a green `+`, a deleted one in a red `−`
 * (its name is struck through by the row). Each is a 12 glyph centred in a 20 box
 * (`--icon-box-20`); the word ("Modified", "Added", "Deleted", ...) is the accessible name and the
 * tooltip. The mark is read only, so it has no hover or focus of its own beyond the tooltip.
 */
export function ChangeStatusMark({ status }: { readonly status: ChangeStatus }) {
  const word = STATUS_WORD[status];
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            role="img"
            aria-label={word}
            data-change-status={status}
            className="flex size-(--icon-box-20) shrink-0 items-center justify-center"
          />
        }
      >
        <ChangeStatusGlyph status={status} />
      </TooltipTrigger>
      <TooltipContent>{word}</TooltipContent>
    </Tooltip>
  );
}

function ChangeStatusGlyph({ status }: { readonly status: ChangeStatus }) {
  if (status === "added" || status === "untracked") {
    return <DeckIcon icon={Add01Icon} size={GLYPH_INLINE} class="text-(--ink-ok)" />;
  }
  if (status === "deleted") {
    return <DeckIcon icon={MinusSignIcon} size={GLYPH_INLINE} class="text-(--ink-fail)" />;
  }
  // The dot is drawn, not typed: a 6 square of the 12 glyph box, `--accent`.
  return (
    <span
      aria-hidden="true"
      className="size-(--space-6) rounded-(--radius-pill) bg-(--accent)"
      data-change-dot=""
    />
  );
}
