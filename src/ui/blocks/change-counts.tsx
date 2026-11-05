/**
 * A change's added and removed line counts (`+12 −3`), as the dock's Changes view shows them; a
 * zero side is neutral ink, not green or red (DL-3.2). A side with lines is text in a status hue,
 * so it reads `--ink-ok` and `--ink-fail`: the hue stepped toward `--text-primary` until it holds
 * 4.5:1 on the card and the band it sits on (RCP-10).
 */
export function ChangeCounts({
  added,
  removed,
  sans = false,
}: {
  readonly added: number;
  readonly removed: number;
  /** Set the counts in the UI face instead of mono (the dock's Changes view, DOCK-12). */
  readonly sans?: boolean;
}) {
  return (
    <span
      className={
        sans ? "shrink-0 text-xs tabular-nums" : "shrink-0 font-mono text-code tabular-nums"
      }
    >
      <span className={added > 0 ? "text-(--ink-ok)" : "text-(--text-muted)"}>+{added}</span>{" "}
      <span className={removed > 0 ? "text-(--ink-fail)" : "text-(--text-muted)"}>−{removed}</span>
    </span>
  );
}
