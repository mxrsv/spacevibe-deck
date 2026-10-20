// @vitest-environment jsdom
import { render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AccountState } from "../../../host/account-host";

const host = vi.hoisted(() => ({
  available: true,
  accountState: vi.fn(),
  accountSignIn: vi.fn(),
  accountCancelSignIn: vi.fn(),
  accountSignOut: vi.fn(),
  onAccountStateChanged: vi.fn(),
}));
vi.mock("../../../host/account-host", () => host);

import { account, accountBusy, resetAccountStore } from "../../../account/account-store";
import { AccountPage, AccountSection } from "./account-section";

const SIGNED_IN: AccountState = {
  status: "signed-in",
  email: "ada@example.com",
  name: "Ada Lovelace",
  plan: "pro",
};

/** A signal-driven re-render lands on an animation frame, not a microtask. */
const nextFrame = (): Promise<void> =>
  new Promise((resolve) => requestAnimationFrame(() => resolve()));

describe("AccountPage", () => {
  let mount: HTMLDivElement;
  const handlers = { onSignIn: vi.fn(), onCancel: vi.fn(), onSignOut: vi.fn() };

  beforeEach(() => {
    mount = document.createElement("div");
    document.body.appendChild(mount);
    vi.clearAllMocks();
  });

  afterEach(() => {
    act(() => render(null, mount));
    mount.remove();
  });

  const show = (state: AccountState | null, busy = false): void => {
    act(() => render(<AccountPage state={state} busy={busy} {...handlers} />, mount));
  };
  const button = (): HTMLButtonElement => mount.querySelector("button") as HTMLButtonElement;
  const live = (): string => mount.querySelector("[aria-live]")?.textContent ?? "";

  it("signed out: says No account and offers Google sign-in", () => {
    show({ status: "signed-out", reason: null });
    expect(mount.textContent).toContain("No account");
    expect(button().textContent).toBe("Sign in with Google");
    act(() => button().click());
    expect(handlers.onSignIn).toHaveBeenCalledTimes(1);
  });

  it("signed out: prints the reason line when main gave one", () => {
    show({ status: "signed-out", reason: "Sign-in was cancelled." });
    expect(mount.querySelector(".cfg-row__desc")?.textContent).toBe("Sign-in was cancelled.");
    expect(live()).toBe("Sign-in was cancelled.");
  });

  it("signing in: a waiting line and Cancel", () => {
    show({ status: "signing-in" });
    expect(mount.textContent).toContain("Signing in");
    expect(button().textContent).toBe("Cancel");
    act(() => button().click());
    expect(handlers.onCancel).toHaveBeenCalledTimes(1);
  });

  it("signed in: initial, name, email, plan and Sign out — no remote image", () => {
    show(SIGNED_IN);
    expect(mount.querySelector(".account-chip")?.textContent).toBe("A");
    expect(mount.querySelector(".cfg-row__label")?.textContent).toBe("Ada Lovelace");
    expect(mount.querySelector(".cfg-row__desc")?.textContent).toBe("ada@example.com · Pro");
    expect(button().textContent).toBe("Sign out");
    expect(mount.querySelector("img")).toBeNull();
    act(() => button().click());
    expect(handlers.onSignOut).toHaveBeenCalledTimes(1);
  });

  it("signed in without a name: the email is the title and the plan is the line", () => {
    show({ ...SIGNED_IN, name: null, plan: "free" });
    expect(mount.querySelector(".cfg-row__label")?.textContent).toBe("ada@example.com");
    expect(mount.querySelector(".cfg-row__desc")?.textContent).toBe("Free");
  });

  it("announces each state through one polite live region", () => {
    show({ status: "signed-out", reason: null });
    const region = mount.querySelector("[aria-live]");
    expect(region?.getAttribute("aria-live")).toBe("polite");
    expect(live()).toBe("No account");
    show({ status: "signing-in" });
    expect(mount.querySelector("[aria-live]")).toBe(region);
    expect(live()).toBe("Signing in. Finish in your browser.");
    show(SIGNED_IN);
    expect(live()).toBe("Signed in as ada@example.com, Pro plan");
  });

  it("keeps the same focused button from Sign in to Cancel to Sign out", () => {
    show({ status: "signed-out", reason: null });
    const original = button();
    original.focus();
    show({ status: "signing-in" });
    expect(button()).toBe(original);
    expect(document.activeElement).toBe(original);
    show(SIGNED_IN);
    expect(button()).toBe(original);
    expect(document.activeElement).toBe(original);
    show({ status: "signed-out", reason: null });
    expect(document.activeElement).toBe(original);
  });

  it("ignores presses but keeps focus while a call is in flight", () => {
    show({ status: "signed-out", reason: null }, true);
    button().focus();
    expect(button().getAttribute("aria-disabled")).toBe("true");
    expect(button().disabled).toBe(false);
    act(() => button().click());
    expect(handlers.onSignIn).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(button());
  });

  it("leaves Cancel live even while the start is in flight", () => {
    show({ status: "signing-in" }, true);
    act(() => button().click());
    expect(handlers.onCancel).toHaveBeenCalledTimes(1);
  });

  it("says so, without a button, when the host never answered", () => {
    show(null);
    expect(mount.textContent).toContain("Account unavailable");
    expect(mount.querySelector("button")).toBeNull();
  });
});

describe("AccountSection", () => {
  let mount: HTMLDivElement;

  beforeEach(() => {
    resetAccountStore();
    vi.resetAllMocks();
    host.onAccountStateChanged.mockResolvedValue(() => {});
    host.accountState.mockResolvedValue({ status: "signed-out", reason: null });
    mount = document.createElement("div");
    document.body.appendChild(mount);
  });

  afterEach(() => {
    act(() => render(null, mount));
    mount.remove();
  });

  it("follows the store: sign in, then the broadcast of the finished flow", async () => {
    host.accountSignIn.mockResolvedValue({ status: "signing-in" });
    act(() => render(<AccountSection />, mount));
    await vi.waitFor(() => expect(account.value?.status).toBe("signed-out"));
    await act(nextFrame);

    const press = mount.querySelector("button") as HTMLButtonElement;
    expect(press.textContent).toBe("Sign in with Google");
    act(() => press.click());
    await vi.waitFor(() => expect(account.value?.status).toBe("signing-in"));
    await act(nextFrame);
    expect(mount.querySelector("button")?.textContent).toBe("Cancel");

    act(() => {
      account.value = SIGNED_IN;
    });
    await act(nextFrame);
    expect(mount.querySelector("button")?.textContent).toBe("Sign out");
    expect(accountBusy.value).toBe(false);
  });
});
