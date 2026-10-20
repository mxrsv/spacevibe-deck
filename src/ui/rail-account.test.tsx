// @vitest-environment jsdom
import { render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AccountState } from "../host/account-host";

vi.mock("../host/account-host", () => ({
  available: true,
  accountState: vi.fn(() => Promise.resolve(null)),
  onAccountStateChanged: vi.fn(() => Promise.resolve(() => {})),
}));

import { account, resetAccountStore } from "../account/account-store";
import { RailAccount, RailAccountControl } from "./rail-account";

const SIGNED_OUT: AccountState = { status: "signed-out", reason: null };
const SIGNED_IN: AccountState = {
  status: "signed-in",
  email: "ada@example.com",
  name: "Ada",
  plan: "free",
};

describe("RailAccountControl", () => {
  let mount: HTMLDivElement;
  const onOpen = vi.fn();

  beforeEach(() => {
    mount = document.createElement("div");
    document.body.appendChild(mount);
    vi.clearAllMocks();
  });

  afterEach(() => {
    act(() => render(null, mount));
    mount.remove();
  });

  const show = (state: AccountState, collapsed = false): void => {
    act(() =>
      render(<RailAccountControl state={state} collapsed={collapsed} onOpen={onOpen} />, mount),
    );
  };
  const button = (): HTMLButtonElement => mount.querySelector("button") as HTMLButtonElement;

  it("signed out: reads No account and opens Settings on press", () => {
    show(SIGNED_OUT);
    expect(button().textContent).toBe("No account");
    expect(button().getAttribute("aria-label")).toBe("Account: No account");
    act(() => button().click());
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("signed in: the initial and the plan, the email in the tooltip", () => {
    show(SIGNED_IN);
    expect(mount.querySelector(".account-chip")?.textContent).toBe("A");
    expect(button().textContent).toBe("AFree");
    expect(button().getAttribute("aria-label")).toBe("Account: ada@example.com, Free");
    act(() => {
      button().dispatchEvent(new Event("pointerover", { bubbles: true }));
      button().focus();
    });
    expect(document.querySelector("[role=tooltip]")?.textContent).toBe("ada@example.com");
  });

  it("keeps the visible word inside the accessible name", () => {
    for (const state of [SIGNED_OUT, SIGNED_IN, { status: "signing-in" } as const]) {
      show(state);
      expect(button().getAttribute("aria-label")).toContain(
        mount.querySelector(".rail-account__word")?.textContent,
      );
    }
  });

  it("collapsed: a mark only, the email in a native title, no tooltip surface", () => {
    show(SIGNED_IN, true);
    expect(button().textContent).toBe("A");
    expect(button().title).toBe("ada@example.com");
    expect(button().getAttribute("aria-label")).toBe("Account: ada@example.com, Free");
    expect(mount.querySelector(".rail-account--collapsed")).not.toBeNull();
    show(SIGNED_OUT, true);
    expect(button().textContent).toBe("");
    expect(button().querySelector("svg")).not.toBeNull();
  });

  it("is a sibling control, not a tool: it carries no tools-row class", () => {
    show(SIGNED_OUT);
    expect(mount.querySelector(".sidebar-actions__tool")).toBeNull();
    expect(mount.querySelector(".sidebar-actions")).toBeNull();
  });
});

describe("RailAccount", () => {
  let mount: HTMLDivElement;

  beforeEach(() => {
    resetAccountStore();
    mount = document.createElement("div");
    document.body.appendChild(mount);
  });

  afterEach(() => {
    act(() => render(null, mount));
    mount.remove();
  });

  it("renders nothing until the host has answered", async () => {
    act(() => render(<RailAccount collapsed={false} onOpen={vi.fn()} />, mount));
    expect(mount.querySelector("button")).toBeNull();
    act(() => {
      account.value = SIGNED_OUT;
    });
    await vi.waitFor(() => expect(mount.querySelector("button")?.textContent).toBe("No account"));
  });
});
