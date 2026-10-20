/**
 * Window-scoped view over MAIN-owned account state (R5, spec A7/A12).
 *
 * The renderer never holds the truth and never sees a token: it reads display
 * state over `account_state`, asks main to change it, and follows
 * `account:state-changed` so a sign-in, a sign-out or a refresh failure in any
 * window reaches every window.
 *
 * `null` means "no answer": the host has no accounts (a browser preview), or
 * the first read has not landed yet. Both render nothing at all, so a signed-in
 * user never sees a "No account" flash before their own state arrives.
 */
import { signal } from "@preact/signals";
import {
  accountCancelSignIn,
  accountSignIn,
  accountSignOut,
  accountState,
  available,
  onAccountStateChanged,
  type AccountState,
} from "../host/account-host";

/** Whether this host can answer at all; a static fact, read once at import. */
export const accountAvailable: boolean = available;

export const account = signal<AccountState | null>(null);

/** True while a sign-in start or a sign-out is in flight, so a double press starts one flow. */
export const accountBusy = signal(false);

let loadStarted = false;
/**
 * Bumped by every broadcast. A reply to a request that left BEFORE a broadcast
 * is older than that broadcast, and must not overwrite it (A12).
 */
let epoch = 0;

function adopt(state: AccountState): void {
  epoch += 1;
  account.value = state;
}

/** Ask once per window; every later change arrives over the event. */
export async function ensureAccountLoaded(): Promise<void> {
  if (!accountAvailable || loadStarted) {
    return;
  }
  loadStarted = true;
  // Subscribe before reading: a broadcast landing between the two would
  // otherwise be lost and the read would show a stale state.
  await onAccountStateChanged(adopt).catch(() => {
    // A host without the event still answers the read below.
  });
  const startedAt = epoch;
  const state = await accountState();
  if (state !== null && epoch === startedAt) {
    account.value = state;
  }
}

async function settle(call: () => Promise<AccountState | null>): Promise<void> {
  const startedAt = epoch;
  const state = await call();
  // A null reply is a host that did not answer, not a signed-out user.
  if (state !== null && epoch === startedAt) {
    account.value = state;
  }
}

async function guarded(call: () => Promise<AccountState | null>): Promise<void> {
  if (accountBusy.value) {
    return;
  }
  accountBusy.value = true;
  try {
    await settle(call);
  } finally {
    accountBusy.value = false;
  }
}

export function signInToAccount(): Promise<void> {
  return guarded(accountSignIn);
}

export function signOutOfAccount(): Promise<void> {
  return guarded(accountSignOut);
}

/** Never guarded: Cancel must stay reachable while a start is still in flight. */
export function cancelAccountSignIn(): Promise<void> {
  return settle(accountCancelSignIn);
}

/** Test seam: forget the window-scoped load so a fresh mount asks again. */
export function resetAccountStore(): void {
  loadStarted = false;
  epoch = 0;
  account.value = null;
  accountBusy.value = false;
}
