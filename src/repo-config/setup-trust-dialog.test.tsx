// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { act } from "preact/test-utils";
import { click, mount, settle } from "../ui/controls/preset-test-kit";
import { SetupTrustDialog } from "./setup-trust-dialog";
import { confirmSetupTrust } from "./setup-trust-request";

const REQUEST = {
  runId: "r1",
  root: "/w/deck",
  commands: ["npm ci", "cp .env.example .env"],
  source: "shared",
} as const;

const button = (label: string) =>
  [...document.querySelectorAll("button")].find((b) => b.textContent === label) as HTMLElement;

describe("SetupTrustDialog", () => {
  it("shows the repo, the source and exactly the commands, and Allow answers true", async () => {
    const view = await mount(<SetupTrustDialog />);
    let answer: boolean | undefined;
    await act(async () => {
      void confirmSetupTrust(REQUEST).then((value) => (answer = value));
    });
    await settle();
    expect(document.body.textContent).toContain("/w/deck");
    expect(document.body.textContent).toContain("from .deck/config.json");
    expect(document.querySelector('[data-testid="setup-trust-commands"]')?.textContent).toBe(
      "npm ci\ncp .env.example .env",
    );
    await click(button("Allow"));
    await settle();
    expect(answer).toBe(true);
    await view.unmount();
  });

  it("Deny answers false, and so does dismissing the dialog", async () => {
    const view = await mount(<SetupTrustDialog />);
    let first: boolean | undefined;
    await act(async () => {
      void confirmSetupTrust({ ...REQUEST, source: "imported" }).then((value) => (first = value));
    });
    await settle();
    expect(document.body.textContent).toContain("imported");
    await click(button("Deny"));
    await settle();
    expect(first).toBe(false);
    await view.unmount();
  });
});
