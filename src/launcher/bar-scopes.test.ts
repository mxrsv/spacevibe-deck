import { describe, expect, it } from "vitest";
import { effectiveScopes, isListOpen, toggleScope } from "./bar-scopes";

describe("bar scopes", () => {
  it("toggles scopes independently", () => {
    const one = toggleScope([], "worktrees");
    const two = toggleScope(one, "agents");
    expect(two).toEqual(["worktrees", "agents"]);
    expect(toggleScope(two, "worktrees")).toEqual(["agents"]);
  });
  it("none active means all four, in group order", () => {
    expect(effectiveScopes([])).toEqual(["agents", "projects", "worktrees", "branches"]);
    expect(effectiveScopes(["branches", "agents"])).toEqual(["agents", "branches"]);
  });
  it("the list opens on text or any icon", () => {
    expect(isListOpen("", [])).toBe(false);
    expect(isListOpen("  ", [])).toBe(false);
    expect(isListOpen("x", [])).toBe(true);
    expect(isListOpen("", ["agents"])).toBe(true);
  });
});
