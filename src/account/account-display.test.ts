import { describe, expect, it } from "vitest";
import { accountInitial, planLabel } from "./account-display";

const base = { status: "signed-in", email: "ada@example.com", name: null, plan: "free" } as const;

describe("accountInitial", () => {
  it("uses the name when there is one", () => {
    expect(accountInitial({ ...base, name: "ada Lovelace" })).toBe("A");
  });

  it("falls back to the email", () => {
    expect(accountInitial(base)).toBe("A");
  });

  it("keeps an astral first character whole", () => {
    expect(accountInitial({ ...base, name: "𝔸da" })).toBe("𝔸");
  });
});

describe("planLabel", () => {
  it("names both tiers", () => {
    expect([planLabel("free"), planLabel("pro")]).toEqual(["Free", "Pro"]);
  });
});
