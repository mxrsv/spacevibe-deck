/** Title widths, as a percentage of the row: cycled so a stack of rows does not read as a table. */
const WIDTHS = [60, 77, 94, 69, 86] as const;

/**
 * Loading rows for a list view (the mock's `.skel-row`, `app.js` `Deck.skeleton`): a 28 box and a
 * title bar per 32 row on the `--hair` wash. They stand still: the mock pulses them, but DL-1.2
 * allows no infinite loop outside its three named ones, and an invariant outranks the mock. The
 * container reads busy to assistive tech.
 */
export function SkeletonRows({ count = 4 }: { readonly count?: number }) {
  return (
    <div aria-busy="true" className="flex flex-col p-(--space-8)">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="flex h-(--row-32) items-center gap-(--space-in-lg) px-(--space-pad-row)"
        >
          <span className="h-(--leading-body) w-(--icon-box-28) shrink-0 rounded-(--radius-tight) bg-(--hair)" />
          <span
            className="h-(--leading-body) flex-1 rounded-(--radius-tight) bg-(--hair)"
            style={{ maxWidth: `${WIDTHS[index % WIDTHS.length]}%` }}
          />
        </div>
      ))}
    </div>
  );
}
