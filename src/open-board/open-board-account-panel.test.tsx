// @vitest-environment jsdom
import { render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

import { account, accountBusy, resetAccountStore } from "../account/account-store";
import { RailAccountControl } from "../ui/rail-account";
import { AccountPage } from "../ui/settings/sections/account-section";
import {
  ACCOUNT_PANEL_FOLD_WIDTH,
  AccountPanel,
  OpenBoardAccountPanel,
} from "./open-board-account-panel";

const SIGNED_OUT: AccountState = { status: "signed-out", reason: null };
const SIGNED_IN: AccountState = {
  status: "signed-in",
  email: "ada@example.com",
  name: "Ada Lovelace",
  plan: "free",
};

describe("AccountPanel", () => {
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

  const show = (state: AccountState, busy = false, folded = false): void => {
    act(() =>
      render(<AccountPanel state={state} busy={busy} folded={folded} {...handlers} />, mount),
    );
  };
  const button = (): HTMLButtonElement => mount.querySelector("button") as HTMLButtonElement;
  const live = (): string => mount.querySelector("[aria-live]")?.textContent ?? "";

  it("signed out: No account and a Google sign-in", () => {
    show(SIGNED_OUT);
    expect(mount.querySelector(".board-account__name")?.textContent).toBe("No account");
    expect(button().textContent).toBe("Sign in with Google");
    expect(mount.querySelector(".board-account__meta")).toBeNull();
    act(() => button().click());
    expect(handlers.onSignIn).toHaveBeenCalledTimes(1);
  });

  it("signed out with a reason: prints the reason line, and announces it", () => {
    show({ status: "signed-out", reason: "Sign-in was cancelled." });
    expect(mount.querySelector(".board-account__meta")?.textContent).toBe("Sign-in was cancelled.");
    expect(live()).toBe("No account. Sign-in was cancelled.");
  });

  it("signing in: the waiting line and Cancel", () => {
    show({ status: "signing-in" });
    expect(mount.querySelector(".board-account__meta")?.textContent).toBe("Finish in your browser");
    expect(button().textContent).toBe("Cancel");
    act(() => button().click());
    expect(handlers.onCancel).toHaveBeenCalledTimes(1);
  });

  it("signed in: initial, name, email, tier and Sign out — no remote image", () => {
    show(SIGNED_IN);
    expect(mount.querySelector(".account-chip")?.textContent).toBe("A");
    expect(mount.querySelector(".board-account__name")?.textContent).toBe("Ada Lovelace");
    expect(mount.querySelector(".board-account__meta")?.textContent).toBe("ada@example.com");
    expect(mount.querySelector(".board-account__tier")?.textContent).toBe("Free");
    expect(mount.querySelector("img")).toBeNull();
    expect(live()).toBe("Signed in as ada@example.com, Free plan");
    act(() => button().click());
    expect(handlers.onSignOut).toHaveBeenCalledTimes(1);
  });

  it("keeps one focused button from Sign in to Cancel to Sign out", () => {
    show(SIGNED_OUT);
    const original = button();
    original.focus();
    for (const state of [{ status: "signing-in" } as const, SIGNED_IN, SIGNED_OUT]) {
      show(state);
      expect(button()).toBe(original);
      expect(document.activeElement).toBe(original);
    }
  });

  it("ignores a press while a call is in flight, but keeps Cancel live", () => {
    show(SIGNED_OUT, true);
    expect(button().getAttribute("aria-disabled")).toBe("true");
    act(() => button().click());
    expect(handlers.onSignIn).not.toHaveBeenCalled();
    show({ status: "signing-in" }, true);
    act(() => button().click());
    expect(handlers.onCancel).toHaveBeenCalledTimes(1);
  });

  it("marks the fold so the stylesheet can turn the column into a row", () => {
    show(SIGNED_OUT, false, false);
    expect(mount.querySelector(".board-account")?.getAttribute("data-fold")).toBe("false");
    show(SIGNED_OUT, false, true);
    expect(mount.querySelector(".board-account")?.getAttribute("data-fold")).toBe("true");
  });
});

describe("OpenBoardAccountPanel", () => {
  let board: HTMLDivElement;
  let observed: (() => void) | null;

  beforeEach(() => {
    resetAccountStore();
    vi.resetAllMocks();
    host.onAccountStateChanged.mockResolvedValue(() => {});
    host.accountState.mockResolvedValue(SIGNED_OUT);
    observed = null;
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          observed = callback;
        }
        observe(): void {}
        disconnect(): void {}
      },
    );
    board = document.createElement("div");
    document.body.appendChild(board);
  });

  afterEach(() => {
    act(() => render(null, board));
    board.remove();
    vi.unstubAllGlobals();
  });

  const width = (value: number): void => {
    Object.defineProperty(board, "clientWidth", { configurable: true, value });
    act(() => observed?.());
  };
  const panel = (): Element | null => board.querySelector(".board-account");

  it("renders nothing until the host has answered", async () => {
    act(() => render(<OpenBoardAccountPanel />, board));
    expect(panel()).toBeNull();
    await vi.waitFor(() => expect(account.value?.status).toBe("signed-out"));
    await vi.waitFor(() => expect(panel()).not.toBeNull());
  });

  it("folds below the board width and unfolds above it", async () => {
    act(() => {
      account.value = SIGNED_OUT;
    });
    act(() => render(<OpenBoardAccountPanel />, board));
    await vi.waitFor(() => expect(panel()).not.toBeNull());
    width(ACCOUNT_PANEL_FOLD_WIDTH - 1);
    await vi.waitFor(() => expect(panel()?.getAttribute("data-fold")).toBe("true"));
    width(ACCOUNT_PANEL_FOLD_WIDTH);
    await vi.waitFor(() => expect(panel()?.getAttribute("data-fold")).toBe("false"));
  });

  it("signs in through the same store the Settings page uses", async () => {
    host.accountSignIn.mockResolvedValue({ status: "signing-in" });
    act(() => {
      account.value = SIGNED_OUT;
    });
    act(() => render(<OpenBoardAccountPanel />, board));
    await vi.waitFor(() => expect(panel()).not.toBeNull());
    act(() => (board.querySelector("button") as HTMLButtonElement).click());
    await vi.waitFor(() => expect(host.accountSignIn).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(account.value?.status).toBe("signing-in"));
    expect(accountBusy.value).toBe(false);
  });
});

describe("every account surface reads one store", () => {
  let mount: HTMLDivElement;

  beforeEach(() => {
    resetAccountStore();
    vi.resetAllMocks();
    host.onAccountStateChanged.mockResolvedValue(() => {});
    host.accountState.mockResolvedValue(null);
    mount = document.createElement("div");
    document.body.appendChild(mount);
  });

  afterEach(() => {
    act(() => render(null, mount));
    mount.remove();
  });

  it("shows one state on the page, the rail label and the board column", async () => {
    for (const state of [SIGNED_OUT, SIGNED_IN] as const) {
      act(() => {
        account.value = state;
      });
      act(() =>
        render(
          <>
            <AccountPage
              state={account.value}
              busy={false}
              onSignIn={vi.fn()}
              onCancel={vi.fn()}
              onSignOut={vi.fn()}
            />
            <RailAccountControl state={state} collapsed={false} onOpen={vi.fn()} />
            <AccountPanel
              state={state}
              busy={false}
              onSignIn={vi.fn()}
              onCancel={vi.fn()}
              onSignOut={vi.fn()}
            />
          </>,
          mount,
        ),
      );
      const text = state.status === "signed-in" ? "ada@example.com" : "No account";
      expect(mount.querySelector(".cfg-row")?.textContent).toContain(
        state.status === "signed-in" ? "Ada Lovelace" : "No account",
      );
      expect(
        mount.querySelector(".rail-account__button")?.getAttribute("aria-label") ?? "",
      ).toContain(text);
      expect(mount.querySelector(".board-account")?.textContent).toContain(
        state.status === "signed-in" ? "Free" : text,
      );
    }
  });
});
