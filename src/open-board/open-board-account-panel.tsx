import { DotsThree, GoogleLogo, User } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "preact/hooks";
import { planLabel } from "../account/account-display";
import {
  account,
  accountBusy,
  cancelAccountSignIn,
  ensureAccountLoaded,
  signInToAccount,
  signOutOfAccount,
} from "../account/account-store";
import type { AccountState } from "../host/account-host";
import { AccountChip } from "../ui/controls/account-chip";
import { DeckIcon, ROW_ICON } from "../ui/controls/deck-icon";

/**
 * The account column on the Open board's right (DL-32.9, spec A2b). It shares
 * the store and the actions Settings → Account uses, so every surface agrees.
 * Signing in is offered here and never required: the board beside it works the
 * same with the column untouched.
 */

/** Below this board width the column folds into a row above the board. */
export const ACCOUNT_PANEL_FOLD_WIDTH = 760;

export interface AccountPanelProps {
  readonly state: AccountState;
  readonly busy: boolean;
  /** Fold into a top row; the wrapper measures, the gallery sets it directly. */
  readonly folded?: boolean;
  onSignIn(): void;
  onCancel(): void;
  onSignOut(): void;
}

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
    <span class="account-chip board-account__ghost" aria-hidden="true">
      <DeckIcon icon={state.status === "signing-in" ? DotsThree : User} size={ROW_ICON} />
    </span>
  );
}

/**
 * Props in, markup out. The button keeps its place in every state, so keyboard
 * focus survives Sign in → Cancel → Sign out, and the status is announced
 * through one polite live region. `aria-disabled` rather than `disabled` while
 * a call is in flight, because a disabled button gives up focus.
 */
export function AccountPanel(props: AccountPanelProps) {
  const { state, busy, folded = false } = props;
  const words = wordsFor(state);
  // Cancel stays live while a start is in flight; the other two wait for it.
  const locked = busy && state.status !== "signing-in";
  const run =
    state.status === "signed-out"
      ? props.onSignIn
      : state.status === "signing-in"
        ? props.onCancel
        : props.onSignOut;
  return (
    <aside class="board-account" data-fold={folded} aria-label="Account">
      <Mark state={state} />
      <div class="board-account__who">
        <span class="board-account__name">{words.title}</span>
        {words.meta !== null && <span class="board-account__meta">{words.meta}</span>}
        {state.status === "signed-in" && (
          <span class="board-account__tier">{planLabel(state.plan)}</span>
        )}
      </div>
      <button
        type="button"
        class={`home-action board-account__action ${locked ? "is-locked" : ""}`}
        aria-disabled={locked ? true : undefined}
        onClick={() => {
          if (!locked) {
            run();
          }
        }}
      >
        {state.status === "signed-out" && <DeckIcon icon={GoogleLogo} size={ROW_ICON} />}
        {words.action}
      </button>
      <p class="account-row__live" role="status" aria-live="polite">
        {state.status === "signed-in"
          ? `Signed in as ${state.email}, ${planLabel(state.plan)} plan`
          : [words.title, words.meta].filter(Boolean).join(". ")}
      </p>
    </aside>
  );
}

/**
 * True while the board (this element's parent) is narrower than `fold`. Not a
 * container query: `container-type` makes the board a containing block for
 * `position: fixed`, which would move the board's popovers.
 */
function useParentNarrowerThan(fold: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (parent == null || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(() => setNarrow(parent.clientWidth < fold));
    observer.observe(parent);
    return () => observer.disconnect();
  }, [fold]);
  return { ref, narrow };
}

/** Mounted in the board; nothing renders until the host has answered. */
export function OpenBoardAccountPanel() {
  useEffect(() => {
    void ensureAccountLoaded();
  }, []);
  const { ref, narrow } = useParentNarrowerThan(ACCOUNT_PANEL_FOLD_WIDTH);
  const state = account.value;
  return (
    <>
      {/* Never painted: it only reaches the board, and it exists before the
          panel does, so the first measurement is ready when the host answers. */}
      <div ref={ref} hidden />
      {state === null ? null : (
        <AccountPanel
          state={state}
          busy={accountBusy.value}
          folded={narrow}
          onSignIn={() => void signInToAccount()}
          onCancel={() => void cancelAccountSignIn()}
          onSignOut={() => void signOutOfAccount()}
        />
      )}
    </>
  );
}
