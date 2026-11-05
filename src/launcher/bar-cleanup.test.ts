import { describe, expect, it } from "vitest";
import {
  bulkCleanupCandidates,
  classifyWorktree,
  removalConfirm,
  type CleanupWorktree,
} from "./bar-cleanup";

const wt = (over: Partial<CleanupWorktree>): CleanupWorktree => ({
  path: "/r/x",
  branch: "x",
  isMain: false,
  dirtyCount: 0,
  merged: true,
  ahead: 0,
  behind: 0,
  ...over,
});

describe("clean-up", () => {
  it("classifies rows", () => {
    expect(classifyWorktree(wt({ isMain: true, dirtyCount: 3 }))).toBe("protected");
    expect(classifyWorktree(wt({}))).toBe("clean-merged");
    expect(classifyWorktree(wt({ dirtyCount: 2 }))).toBe("dirty");
    expect(classifyWorktree(wt({ dirtyCount: 2, merged: false }))).toBe("dirty");
    expect(classifyWorktree(wt({ merged: false }))).toBe("unmerged");
  });
  it("picks the confirm severity and never offers removal of main", () => {
    expect(removalConfirm(wt({}))).toEqual({ severity: "simple", dirtyCount: 0 });
    expect(removalConfirm(wt({ dirtyCount: 4 }))).toEqual({ severity: "strong", dirtyCount: 4 });
    expect(removalConfirm(wt({ merged: false }))).toEqual({ severity: "strong", dirtyCount: 0 });
    expect(removalConfirm(wt({ isMain: true }))).toBeNull();
  });
  it("bulk keeps only clean merged non-main non-active rows", () => {
    const rows = [
      wt({ path: "/a" }),
      wt({ path: "/b", dirtyCount: 1 }),
      wt({ path: "/c", merged: false }),
      wt({ path: "/d", isMain: true }),
      wt({ path: "/e" }),
    ];
    expect(bulkCleanupCandidates(rows).map((r) => r.path)).toEqual(["/a", "/e"]);
    expect(bulkCleanupCandidates(rows, "/e").map((r) => r.path)).toEqual(["/a"]);
  });
});
