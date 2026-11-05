import type { ComponentChildren } from "preact";
import { DeckIcon, GLYPH_FEATURE, type DeckGlyph } from "../controls/deck-icon";

/**
 * A view with nothing to show: a 16 glyph over one line of text, centred, on the faint ink
 * (the mock's `.empty`, `dock.js:323`). Copy and glyph are the caller's; the block adds no heading
 * or helper sentence (RCP-23).
 */
export function EmptyState({
  icon,
  children,
}: {
  readonly icon: DeckGlyph;
  readonly children: ComponentChildren;
}) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-(--space-in-lg) p-(--space-section) text-center text-xs text-(--text-faint)"
    >
      <DeckIcon icon={icon} size={GLYPH_FEATURE} />
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}
