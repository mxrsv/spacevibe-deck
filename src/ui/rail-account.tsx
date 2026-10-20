import { User } from "@phosphor-icons/react";
import { useEffect, useRef } from "preact/hooks";
import { planLabel } from "../account/account-display";
import { account, ensureAccountLoaded } from "../account/account-store";
import type { AccountState } from "../host/account-host";
import { AccountChip } from "./controls/account-chip";
import {
  ActionTooltip,
  tooltipTriggerProps,
  useTooltipVisibility,
} from "./controls/action-tooltip";
import { DeckIcon, RAIL_ICON } from "./controls/deck-icon";

/**
 * The account control in the rail's foot (DL-28.7, spec A2).
 *
 * It REPORTS state — "No account", or the initial and the plan — so it is a
 * sibling of the tools row, never a member of it: those icons are state-free
 * by rule (DL-28.5). Pressing it opens Settings → Account and nothing else;
 * signing in happens there.
 *
 * Collapsed to the avatar column (DL-27.29) it is the initial or a person
 * mark with a native `title`, like the column's avatars: a tooltip centred
 * above a 36px column would hang far from its button.
 */
export interface RailAccountControlProps {
  readonly state: AccountState;
  readonly collapsed: boolean;
  onOpen(): void;
}

interface Words {
  /** The visible word beside the mark. */
  readonly visible: string;
  /** The tooltip, which says what the visible word cannot fit. */
  readonly tip: string;
  /** Carries the visible word (WCAG 2.5.3) plus the identity it abbreviates. */
  readonly name: string;
}

function wordsFor(state: AccountState): Words {
  switch (state.status) {
    case "signed-out":
      return {
        visible: "No account",
        tip: "Account settings",
        name: "Account: No account",
      };
    case "signing-in":
      return { visible: "Signing in", tip: "Account settings", name: "Account: Signing in" };
    case "signed-in": {
      const plan = planLabel(state.plan);
      return {
        visible: plan,
        tip: state.email,
        name: `Account: ${state.email}, ${plan}`,
      };
    }
  }
}

export function RailAccountControl({ state, collapsed, onOpen }: RailAccountControlProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const tooltip = useTooltipVisibility("above");
  const words = wordsFor(state);
  const mark =
    state.status === "signed-in" ? (
      <AccountChip account={state} />
    ) : (
      <DeckIcon icon={User} size={RAIL_ICON} />
    );

  if (collapsed) {
    return (
      <div class="rail-account rail-account--collapsed">
        <button
          type="button"
          class="iconbtn rail-account__button"
          aria-label={words.name}
          title={words.tip}
          onClick={onOpen}
        >
          {mark}
        </button>
      </div>
    );
  }

  const tooltipId = "rail-account-tip";
  return (
    <div class="rail-account">
      <button
        ref={ref}
        type="button"
        class="rail-account__button"
        aria-label={words.name}
        aria-describedby={tooltip.anchor !== null ? tooltipId : undefined}
        {...tooltipTriggerProps(tooltip, ref)}
        onClick={onOpen}
      >
        {mark}
        <span class="rail-account__word">{words.visible}</span>
      </button>
      {tooltip.anchor !== null && (
        <ActionTooltip
          id={tooltipId}
          label={words.tip}
          shortcut={null}
          reason={null}
          anchor={tooltip.anchor}
        />
      )}
    </div>
  );
}

/**
 * The control as the rail mounts it. Nothing renders until the host has
 * answered, so a signed-in user never sees "No account" flash first, and a
 * host with no accounts (the browser preview) shows no account UI at all.
 */
export function RailAccount({
  collapsed,
  onOpen,
}: {
  readonly collapsed: boolean;
  onOpen(): void;
}) {
  useEffect(() => {
    void ensureAccountLoaded();
  }, []);
  const state = account.value;
  return state === null ? null : (
    <RailAccountControl state={state} collapsed={collapsed} onOpen={onOpen} />
  );
}
