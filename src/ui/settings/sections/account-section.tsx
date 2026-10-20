import { useEffect } from "preact/hooks";
import { planLabel } from "../../../account/account-display";
import {
  account,
  accountBusy,
  cancelAccountSignIn,
  ensureAccountLoaded,
  signInToAccount,
  signOutOfAccount,
} from "../../../account/account-store";
import type { AccountState } from "../../../host/account-host";
import { AccountChip } from "../../controls/account-chip";

export interface AccountPageProps {
  /** `null` while the host has not answered. */
  readonly state: AccountState | null;
  readonly busy: boolean;
  onSignIn(): void;
  onCancel(): void;
  onSignOut(): void;
}

interface RowText {
  readonly title: string;
  readonly desc: string | null;
  /** What a screen reader hears when the state changes. */
  readonly status: string;
}

function rowText(state: AccountState | null): RowText {
  if (state === null) {
    return { title: "Account unavailable", desc: null, status: "Account unavailable" };
  }
  switch (state.status) {
    case "signed-out":
      return { title: "No account", desc: state.reason, status: state.reason ?? "No account" };
    case "signing-in":
      return {
        title: "Signing in",
        desc: "Finish in your browser",
        status: "Signing in. Finish in your browser.",
      };
    case "signed-in": {
      const plan = planLabel(state.plan);
      return {
        title: state.name ?? state.email,
        desc: state.name === null ? plan : `${state.email} · ${plan}`,
        status: `Signed in as ${state.email}, ${plan} plan`,
      };
    }
  }
}

function action(
  state: AccountState,
  props: AccountPageProps,
): { readonly label: string; readonly run: () => void } {
  switch (state.status) {
    case "signed-out":
      return { label: "Sign in with Google", run: props.onSignIn };
    case "signing-in":
      return { label: "Cancel", run: props.onCancel };
    case "signed-in":
      return { label: "Sign out", run: props.onSignOut };
  }
}

/**
 * The page as props in, markup out, so the gallery can show every state
 * without a host. One row whose parts keep their positions in every state: the
 * button below is the same DOM node from "Sign in" to "Cancel" to "Sign out",
 * so keyboard focus survives each change (a replaced button drops focus to the
 * document).
 *
 * `aria-disabled` rather than `disabled` while a call is in flight, for the
 * same reason: a disabled button gives up focus (DL-23.6).
 */
export function AccountPage(props: AccountPageProps) {
  const { state, busy } = props;
  const text = rowText(state);
  const act = state === null ? null : action(state, props);
  // Cancel stays live while a start is in flight; the other two wait for it.
  const locked = busy && state?.status !== "signing-in";

  return (
    <>
      <div class="cfg-row account-row">
        {state === null ? null : <AccountChip account={state} />}
        <div class="cfg-row__key">
          <span class="cfg-row__label">{text.title}</span>
          {text.desc !== null && <span class="cfg-row__desc">{text.desc}</span>}
        </div>
        <div class="cfg-row__value">
          {act === null ? null : (
            <button
              type="button"
              class={`cfg-btn ${locked ? "cfg-btn--disabled" : ""}`}
              aria-disabled={locked ? true : undefined}
              onClick={() => {
                if (!locked) {
                  act.run();
                }
              }}
            >
              {act.label}
            </button>
          )}
        </div>
      </div>
      <p class="account-row__live" role="status" aria-live="polite">
        {text.status}
      </p>
    </>
  );
}

export function AccountSection() {
  useEffect(() => {
    void ensureAccountLoaded();
  }, []);

  return (
    <AccountPage
      state={account.value}
      busy={accountBusy.value}
      onSignIn={() => void signInToAccount()}
      onCancel={() => void cancelAccountSignIn()}
      onSignOut={() => void signOutOfAccount()}
    />
  );
}
