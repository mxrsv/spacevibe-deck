import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import type { ComponentChildren } from "preact";
import { cn } from "@/lib/cn";
import { Button } from "../controls/button";
import { SkeletonRows } from "../blocks/skeleton-rows";
import { DeckIcon, GLYPH_FEATURE, type DeckGlyph } from "../controls/deck-icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "../controls/tooltip";

/**
 * The parts the dock's Changes, Usage and History views share (MPR-5), drawn as the mock's Dock
 * tab draws them: the 40 band that heads a view, its 28 icon actions, and the loading and error
 * bodies under it. The empty body is the shared `EmptyState`.
 */

/** RCP-7: a view's header band is 40 high, items 4 apart, padded 8 (`.bar-band`). */
export function DockBand({ children }: { readonly children: ComponentChildren }) {
  return (
    <div className="flex h-(--control-h-40) min-w-0 shrink-0 items-center gap-1 px-(--space-in-lg)">
      {children}
    </div>
  );
}

/** A band's title: 14 at 600, the view's name or its scope. */
export function DockBandTitle({
  children,
  grow = false,
}: {
  readonly children: ComponentChildren;
  readonly grow?: boolean;
}) {
  return (
    <span
      className={cn(
        "min-w-0 truncate text-sm font-semibold text-(--text-primary)",
        grow ? "flex-1" : "shrink-0",
      )}
    >
      {children}
    </span>
  );
}

/** A band's meta text: 12, faint, digits that keep one width. */
export function DockBandMeta({
  children,
  grow = false,
}: {
  readonly children: ComponentChildren;
  readonly grow?: boolean;
}) {
  return (
    <span
      className={cn(
        "min-w-0 truncate text-xs leading-(--leading-meta) tabular-nums text-(--text-faint)",
        grow ? "flex-1" : "shrink-0",
      )}
    >
      {children}
    </span>
  );
}

/** The selected look of a toggle in a band: the full wash, text at full strength (RCP-9). */
const PRESSED = "aria-pressed:bg-(--tab-active-bg) aria-pressed:text-(--text-primary)";

export interface DockBandButtonProps {
  readonly label: string;
  readonly icon: DeckGlyph;
  /** Set for a toggle: the pressed state paints the selected wash. */
  readonly pressed?: boolean;
  /** What a screen reader hears besides the name, e.g. the scope a tooltip prints. */
  readonly description?: string;
  /** The tooltip, when it says more than the name. */
  readonly tip?: string;
  onClick?(): void;
}

/** A 28 icon action in a band: the name is the tooltip, unless `tip` says more. */
export function DockBandButton({
  label,
  icon,
  pressed,
  description,
  tip,
  onClick,
}: DockBandButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            aria-pressed={pressed}
            aria-description={description}
            className={pressed === undefined ? undefined : PRESSED}
            onClick={onClick}
          />
        }
      >
        <DeckIcon icon={icon} />
      </TooltipTrigger>
      <TooltipContent side="left" className={tip === undefined ? undefined : "max-w-64"}>
        {tip ?? label}
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * Loading rows with their name for assistive technology: the blocks say nothing, so `label` tells
 * what is being read. The rows are the shared `SkeletonRows`.
 */
export function DockLoading({ label, rows }: { readonly label: string; readonly rows?: number }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <SkeletonRows count={rows} />
    </div>
  );
}

export interface DockNoticeProps {
  /** `fail` is a read that went wrong, `warn` a state that is stale or partial. */
  readonly tone: "fail" | "warn";
  readonly children: string;
  /** The recovery control, at the row's end. */
  readonly action?: ComponentChildren;
}

/**
 * A notice inside a view (`.notice` in a pad-8): the status icon in its pure hue, a line that may
 * wrap, and an optional action. Text stays in the body ink; the hue rides on the mark alone.
 */
export function DockNotice({ tone, children, action }: DockNoticeProps) {
  return (
    <div className="p-(--space-pad-row)">
      <div
        role={tone === "fail" ? "alert" : "status"}
        className="flex min-h-(--notice-h) items-center gap-(--space-in-lg) bg-(--chrome-2) px-(--space-group-sm) py-1 text-sm"
      >
        <span className={tone === "fail" ? "text-(--status-failed)" : "text-(--status-unread)"}>
          <DeckIcon icon={AlertCircleIcon} size={GLYPH_FEATURE} />
        </span>
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{children}</span>
        {action}
      </div>
    </div>
  );
}

/** A card on the dock: `--card-bg`, 4 radius, clipped so a sticky head can stick to the scroller. */
export const DOCK_CARD = "relative overflow-clip rounded-(--radius-tab) bg-(--card-bg)";

/** A "Retry" for a notice: the mock's 28 framed (secondary) button, `outline` in the controls. */
export function DockNoticeRetry({ onRetry }: { onRetry(): void }) {
  return (
    <Button variant="outline" size="sm" onClick={onRetry}>
      Retry
    </Button>
  );
}
