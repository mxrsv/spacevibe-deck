import { DotsThree, GoogleLogo, User } from "@phosphor-icons/react";
import { planLabel } from "../../../account/account-display";
import type { AccountState } from "../../../host/account-host";
import { AccountChip } from "../../../ui/controls/account-chip";
import { DeckIcon, ROW_ICON } from "../../../ui/controls/deck-icon";
import { NOOP } from "../../chrome-fixtures";

/**
 * Candidate accounts panels for the Open board (spec 2026-10-20, A2b). One
 * body, three CSS treatments: the markup is identical so the candidates differ
 * only in where the panel stands and how it gives way on a narrow window.
 *
 * Gallery-only and props-driven, like `AccountPage`: nothing here reads the
 * account store or the host.
 */
export type PanelVariant = "column" | "card" | "strip";

interface Words {
  readonly title: string;
  readonly meta: string | null;
  readonly action: string;
}

function wordsFor(state: AccountState): Words {
  switch (state.status) {
    case "signed-out":
      return { title: "No account", meta: state.reason, action: "Sign in with Google" };
    case "signing-in":
      return { title: "Signing in", meta: "Finish in your browser", action: "Cancel" };
    case "signed-in":
      return {
        title: state.name ?? state.email,
        meta: state.name === null ? null : state.email,
        action: "Sign out",
      };
  }
}

function Mark({ state }: { readonly state: AccountState }) {
  if (state.status === "signed-in") {
    return <AccountChip account={state} />;
  }
  return (
    <span class="account-chip gx-acct__ghost" aria-hidden="true">
      <DeckIcon icon={state.status === "signing-in" ? DotsThree : User} size={ROW_ICON} />
    </span>
  );
}

export function AccountPanel({
  state,
  variant,
}: {
  readonly state: AccountState;
  readonly variant: PanelVariant;
}) {
  const words = wordsFor(state);
  return (
    <aside class={`gx-acct gx-acct--${variant}`} aria-label="Account">
      <Mark state={state} />
      <div class="gx-acct__who">
        <span class="gx-acct__name">{words.title}</span>
        {words.meta !== null && <span class="gx-acct__meta">{words.meta}</span>}
        {state.status === "signed-in" && <span class="gx-acct__tier">{planLabel(state.plan)}</span>}
      </div>
      <button type="button" class="home-action gx-acct__action" onClick={NOOP}>
        {state.status === "signed-out" && <DeckIcon icon={GoogleLogo} size={ROW_ICON} />}
        {words.action}
      </button>
    </aside>
  );
}
