/**
 * The room the strip's two scroll arrows take from the tab region: two 28 boxes (`--icon-box-28`)
 * and the 4 gaps (`--space-4`) that part them from their neighbours. Functional geometry, so it is
 * a number here and not a style.
 */
export const STRIP_ARROW_ROOM = 2 * 28 + 2 * 4;

export interface TabRegionMetrics {
  /** The region's scroll width and its client width as drawn now. */
  readonly scrollWidth: number;
  readonly clientWidth: number;
  /** Whether the arrows are on screen now, so their room is already out of `clientWidth`. */
  readonly arrowsShown: boolean;
  /** The narrowest a tab can be (its `min-width`), or 0 when none is drawn or it cannot be read. */
  readonly tabMinWidth: number;
}

/**
 * Whether the strip should draw its scroll arrows. Only when the tabs run past their region AND
 * the region would still hold a whole tab at its narrowest after the arrows took their room.
 * Without the second test a narrow dock (the old 320 rest left a region of 72) drew the arrows,
 * lost 64 of its 72 and left a sliver of tab between them; the resting 360 leaves 111 and the
 * widened 560 leaves 311. The mock draws no arrows and the strip
 * scrolls by wheel or trackpad, as it still does without them; keyboard users reach a tab by
 * Tab. The answer does not depend on whether the arrows are showing now (the room is added back),
 * so showing them never flips the verdict that showed them.
 */
export function scrollArrowsFit({
  scrollWidth,
  clientWidth,
  arrowsShown,
  tabMinWidth,
}: TabRegionMetrics): boolean {
  if (scrollWidth <= clientWidth) {
    return false;
  }
  const withoutArrows = clientWidth + (arrowsShown ? STRIP_ARROW_ROOM : 0);
  return withoutArrows - STRIP_ARROW_ROOM >= tabMinWidth;
}

/** The `min-width` the first tab is drawn with, in px; 0 where there is no tab or no layout. */
export function tabMinWidthIn(region: HTMLElement): number {
  const tab = region.querySelector<HTMLElement>('[role="tab"]');
  return tab === null ? 0 : Number.parseFloat(getComputedStyle(tab).minWidth) || 0;
}
