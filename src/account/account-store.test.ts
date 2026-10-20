import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AccountState } from "../host/account-host";

const host = vi.hoisted(() => ({
  available: true,
  accountState: vi.fn(),
  accountSignIn: vi.fn(),
  accountCancelSignIn: vi.fn(),
  accountSignOut: vi.fn(),
  onAccountStateChanged: vi.fn(),
}));
vi.mock("../host/account-host", () => host);

import {
  account,
  accountBusy,
  cancelAccountSignIn,
  ensureAccountLoaded,
  resetAccountStore,
  signInToAccount,
  signOutOfAccount,
} from "./account-store";

const SIGNED_OUT: AccountState = { status: "signed-out", reason: null };
const SIGNING_IN: AccountState = { status: "signing-in" };
const SIGNED_IN: AccountState = {
  status: "signed-in",
  email: "ada@example.com",
  name: "Ada",
  plan: "free",
};

/** A promise the test settles by hand, to place a reply after a broadcast. */
function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

let broadcast: (state: AccountState) => void;

describe("account store", () => {
  beforeEach(() => {
    resetAccountStore();
    vi.resetAllMocks();
    host.onAccountStateChanged.mockImplementation((handler: (state: AccountState) => void) => {
      broadcast = handler;
      return Promise.resolve(() => {});
    });
    host.accountState.mockResolvedValue(SIGNED_OUT);
  });

  it("stays null until the host answers, then adopts the read", async () => {
    expect(account.value).toBeNull();
    await ensureAccountLoaded();
    expect(account.value).toEqual(SIGNED_OUT);
  });

  it("loads once per window", async () => {
    await ensureAccountLoaded();
    await ensureAccountLoaded();
    expect(host.accountState).toHaveBeenCalledTimes(1);
    expect(host.onAccountStateChanged).toHaveBeenCalledTimes(1);
  });

  it("leaves a host that cannot answer at null", async () => {
    host.accountState.mockResolvedValue(null);
    await ensureAccountLoaded();
    expect(account.value).toBeNull();
  });

  it("follows a broadcast from another window", async () => {
    await ensureAccountLoaded();
    broadcast(SIGNED_IN);
    expect(account.value).toEqual(SIGNED_IN);
  });

  it("does not let a stale first read overwrite a broadcast that beat it", async () => {
    const read = deferred<AccountState | null>();
    host.accountState.mockReturnValue(read.promise);
    const loading = ensureAccountLoaded();
    await vi.waitFor(() => expect(host.accountState).toHaveBeenCalled());
    broadcast(SIGNED_IN);
    read.resolve(SIGNED_OUT);
    await loading;
    expect(account.value).toEqual(SIGNED_IN);
  });

  it("takes the reply of a sign-in as the new state", async () => {
    host.accountSignIn.mockResolvedValue(SIGNING_IN);
    await signInToAccount();
    expect(account.value).toEqual(SIGNING_IN);
    expect(accountBusy.value).toBe(false);
  });

  it("keeps the current state when an action gets no answer", async () => {
    await ensureAccountLoaded();
    host.accountSignIn.mockResolvedValue(null);
    await signInToAccount();
    expect(account.value).toEqual(SIGNED_OUT);
  });

  it("ignores a reply that a later broadcast has overtaken", async () => {
    await ensureAccountLoaded();
    const reply = deferred<AccountState | null>();
    host.accountSignIn.mockReturnValue(reply.promise);
    const pending = signInToAccount();
    broadcast(SIGNED_IN);
    reply.resolve(SIGNING_IN);
    await pending;
    expect(account.value).toEqual(SIGNED_IN);
  });

  it("starts one flow when sign-in is pressed twice", async () => {
    const reply = deferred<AccountState | null>();
    host.accountSignIn.mockReturnValue(reply.promise);
    const first = signInToAccount();
    expect(accountBusy.value).toBe(true);
    await signInToAccount();
    reply.resolve(SIGNING_IN);
    await first;
    expect(host.accountSignIn).toHaveBeenCalledTimes(1);
  });

  it("keeps Cancel reachable while a start is still in flight", async () => {
    const reply = deferred<AccountState | null>();
    host.accountSignIn.mockReturnValue(reply.promise);
    host.accountCancelSignIn.mockResolvedValue(SIGNED_OUT);
    const start = signInToAccount();
    await cancelAccountSignIn();
    expect(host.accountCancelSignIn).toHaveBeenCalledTimes(1);
    reply.resolve(SIGNING_IN);
    await start;
  });

  it("signs out through the host and adopts the reply", async () => {
    host.accountSignOut.mockResolvedValue(SIGNED_OUT);
    account.value = SIGNED_IN;
    await signOutOfAccount();
    expect(account.value).toEqual(SIGNED_OUT);
  });
});
