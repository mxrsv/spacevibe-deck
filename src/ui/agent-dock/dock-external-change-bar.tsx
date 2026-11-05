import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import type { ExternalChangeBarProps } from "../../files/ui/external-change-bar";
import { Button } from "../controls/button";
import { DeckIcon, GLYPH_FEATURE } from "../controls/deck-icon";
/**
 * The same two prompts as the agent dock draws them (MPR-5, `dock.js:252`): a warn notice across the
 * dock under the breadcrumb band, a 16 alert glyph, the sentence, and the two answers as 28
 * buttons, the lead one primary. The sentence takes the row and the buttons wrap beneath it when
 * the dock is narrow.
 */
export function DockExternalChangeBar(props: ExternalChangeBarProps) {
  if (props.prompt !== "prompt-changed" && props.prompt !== "prompt-deleted") {
    return null;
  }
  const changed = props.prompt === "prompt-changed";
  const [other, lead] = changed
    ? ([
        { label: "Reload", resolution: "reload" },
        { label: "Keep mine", resolution: "keep-mine" },
      ] as const)
    : ([
        { label: "Close", resolution: "close" },
        { label: "Save again", resolution: "save-again" },
      ] as const);
  return (
    <div
      role="status"
      className="flex shrink-0 flex-wrap items-center gap-(--space-in-lg) bg-(--chrome-2) px-(--space-group-sm) py-(--space-4) text-sm text-(--text-primary) min-h-(--notice-h)"
    >
      <DeckIcon
        icon={AlertCircleIcon}
        size={GLYPH_FEATURE}
        class="shrink-0 text-(--status-unread)"
      />
      <span className="min-w-0 flex-1 basis-[calc(100%-var(--control-h-40))] [overflow-wrap:anywhere]">
        {changed
          ? `${props.fileName} changed on disk and you have unsaved changes.`
          : `${props.fileName} was deleted on disk and you have unsaved changes.`}
      </span>
      <span className="ml-auto flex gap-(--space-8)">
        <Button variant="outline" size="sm" onClick={() => props.onResolve(other.resolution)}>
          {other.label}
        </Button>
        <Button size="sm" onClick={() => props.onResolve(lead.resolution)}>
          {lead.label}
        </Button>
      </span>
    </div>
  );
}
