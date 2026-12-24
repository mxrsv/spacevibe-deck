import type { ComponentChildren } from "preact";
import { Info, Warning } from "@phosphor-icons/react";
import { DeckIcon, ROW_ICON } from "../../../ui/controls/deck-icon";
import "./notice.css";

/** A quiet inline banner: neutral wash, icon, text, optional action. role=status, never an alert. */
export function Notice({
  tone = "info",
  children,
  action,
}: {
  readonly tone?: "info" | "warning";
  readonly children: ComponentChildren;
  readonly action?: ComponentChildren;
}) {
  return (
    <div class={`stm-notice stm-notice--${tone}`} role="status">
      <DeckIcon icon={tone === "warning" ? Warning : Info} size={ROW_ICON} />
      <span class="stm-notice__text">{children}</span>
      {action}
    </div>
  );
}
