import { cn } from "@/lib/cn";
import { STATE_NEEDS_YOU } from "../blocks/recipe-classes";
import { Button } from "../controls/button";
import { selectRailItem, type RailSelection } from "../project-rail/project-rail-model";
import type { RailItem } from "../rail-view-model";
import { DOCK_CARD } from "./dock-view-parts";

export interface DockAskProps {
  /** The focused agent's row, or null when none holds the keyboard. */
  readonly item: RailItem | null;
  readonly selection: RailSelection;
}

/**
 * What the focused agent is waiting on (LAY-6), at the top of the dock and only while its status is
 * Needs input. Display only: there is no reply channel and nothing is written to a terminal. The one
 * control takes the keyboard back to that agent's pane through the focus path the rail uses, where
 * the answer is typed. It is a card under the needs-you tint, as the mock's `card is-needs` draws it.
 */
export function DockAsk({ item, selection }: DockAskProps) {
  if (item === null || item.status !== "needs-input" || item.entry.kind !== "agent") {
    return null;
  }
  const detail = item.entry.detail?.trim() ?? "";
  const waiting = item.confidence === "inferred" ? "Probably waiting for you" : "Waiting for you";
  return (
    <section aria-label="Ask" className="p-(--space-pad-row)">
      <div className={cn(DOCK_CARD, STATE_NEEDS_YOU, "flex flex-col gap-(--space-in-lg) p-3")}>
        <p className="text-sm [overflow-wrap:anywhere]">{detail === "" ? waiting : detail}</p>
        <div>
          <Button variant="outline" size="sm" onClick={() => selectRailItem(item, selection)}>
            Open pane
          </Button>
        </div>
      </div>
    </section>
  );
}
