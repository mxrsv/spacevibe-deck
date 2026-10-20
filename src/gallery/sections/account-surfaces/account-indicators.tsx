import { DotsThree, User } from "@phosphor-icons/react";
import { useRef } from "preact/hooks";
import { planLabel } from "../../../account/account-display";
import type { AccountState } from "../../../host/account-host";
import { AccountChip } from "../../../ui/controls/account-chip";
import {
  ActionTooltip,
  tooltipTriggerProps,
  useTooltipVisibility,
} from "../../../ui/controls/action-tooltip";
import { CHROME_ICON, DeckIcon, FEATURE_ICON } from "../../../ui/controls/deck-icon";
import { NOOP } from "../../chrome-fixtures";

/**
 * Candidate always-visible account indicators for the window's top bar (spec
 * 2026-10-20, A2). Both stand in the stage strip, which exists at cold start
 * with no tab and no rail, and both open Settings → Account.
 *
 * - `label`: a quiet word beside the mark, immediately before the feature
 *   toolbar. It says its state without a hover.
 * - `avatar`: the mark alone, the strip's last control, where an account
 *   control conventionally stands. The tooltip carries the state.
 */
export type IndicatorVariant = "label" | "avatar";

function mark(state: AccountState, size: typeof CHROME_ICON | typeof FEATURE_ICON) {
  if (state.status === "signed-in") {
    return <AccountChip account={state} />;
  }
  return <DeckIcon icon={state.status === "signing-in" ? DotsThree : User} size={size} />;
}

function tipFor(state: AccountState): string {
  switch (state.status) {
    case "signed-out":
      return "No account";
    case "signing-in":
      return "Signing in";
    case "signed-in":
      return `${state.email} · ${planLabel(state.plan)}`;
  }
}

function wordFor(state: AccountState): string {
  switch (state.status) {
    case "signed-out":
      return "No account";
    case "signing-in":
      return "Signing in";
    case "signed-in":
      return planLabel(state.plan);
  }
}

export function AccountIndicator({
  state,
  variant,
}: {
  readonly state: AccountState;
  readonly variant: IndicatorVariant;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const tooltip = useTooltipVisibility("below");
  const tip = tipFor(state);
  const id = `gx-acct-ind-tip-${variant}`;
  return (
    <>
      <button
        ref={ref}
        type="button"
        class={`gx-ind gx-ind--${variant}`}
        aria-label={`Account: ${tip}`}
        aria-describedby={tooltip.anchor !== null ? id : undefined}
        {...tooltipTriggerProps(tooltip, ref)}
        onClick={NOOP}
      >
        {mark(state, variant === "avatar" ? FEATURE_ICON : CHROME_ICON)}
        {variant === "label" && <span class="gx-ind__word">{wordFor(state)}</span>}
      </button>
      {tooltip.anchor !== null && (
        <ActionTooltip id={id} label={tip} shortcut={null} reason={null} anchor={tooltip.anchor} />
      )}
    </>
  );
}
