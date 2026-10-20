import type { AccountState } from "../../host/account-host";
import { AccountPage } from "../../ui/settings/sections/account-section";
import { agentRailNavigationSpecimen, NOOP } from "../chrome-fixtures";
import { SectionHead, Specimen, StateLabel } from "../specimen";

/**
 * Accounts (spec 2026-10-20, A2/A5/A6/A11): the rail's foot control and the
 * Settings → Account page, in every state.
 *
 * Both are the shipping components, driven by props rather than by the account
 * store: the store reads the host, and a gallery cannot make the host answer
 * five different ways. The rails are the real `AgentRail` with the real tools
 * row, so the control is judged against what it stands beside.
 */

interface NamedState {
  readonly label: string;
  readonly state: AccountState;
}

const SIGNED_IN: Extract<AccountState, { status: "signed-in" }> = {
  status: "signed-in",
  email: "ada@example.com",
  name: "Ada Lovelace",
  plan: "free",
};

const STATES: readonly NamedState[] = [
  { label: "signed out", state: { status: "signed-out", reason: null } },
  {
    label: "signed out, with a reason",
    state: { status: "signed-out", reason: "Sign-in was cancelled in the browser." },
  },
  { label: "signing in", state: { status: "signing-in" } },
  { label: "signed in · Free", state: SIGNED_IN },
  { label: "signed in · Pro", state: { ...SIGNED_IN, plan: "pro" } },
];

/** The states the rail can show; the reason line lives on the page only. */
const RAIL_STATES = STATES.filter((entry) => entry.label !== "signed out, with a reason");

export function AccountSection() {
  return (
    <>
      <SectionHead
        title="Account"
        blurb="The optional Google account: a control in the rail's foot that reports it, and the Settings page where it is signed in and out. Signed out, Deck reads No account and nothing else changes."
      />

      <Specimen
        name="Rail foot · expanded"
        note="DL-28.7 · under the tools row, above the usage summary · hover or focus the control for its tooltip"
        surface="chrome-2"
      >
        <div class="gx-account-rails">
          {RAIL_STATES.map(({ label, state }) => (
            <div key={label} class="gx-account-rails__item">
              <StateLabel>{label}</StateLabel>
              <div class="gx-account-rail">{agentRailNavigationSpecimen({ account: state })}</div>
            </div>
          ))}
        </div>
      </Specimen>

      <Specimen
        name="Rail foot · collapsed"
        note="DL-28.7 · the avatar column; the email rides in the native title"
        surface="chrome-2"
      >
        <div class="gx-account-rails">
          {RAIL_STATES.map(({ label, state }) => (
            <div key={label} class="gx-account-rails__item">
              <StateLabel>{label}</StateLabel>
              <div class="gx-account-rail gx-account-rail--column" data-sidebar-collapsed="column">
                {agentRailNavigationSpecimen({ account: state, collapsed: true })}
              </div>
            </div>
          ))}
        </div>
      </Specimen>

      {STATES.map(({ label, state }) => (
        <Specimen
          key={label}
          name={`Settings → Account · ${label}`}
          note="the one row keeps its button in place across states, so focus survives each change"
          surface="chrome-2"
        >
          <div class="settings-screen__section">
            <div class="settings-screen__fields">
              <AccountPage
                state={state}
                busy={false}
                onSignIn={NOOP}
                onCancel={NOOP}
                onSignOut={NOOP}
              />
            </div>
          </div>
        </Specimen>
      ))}
    </>
  );
}
