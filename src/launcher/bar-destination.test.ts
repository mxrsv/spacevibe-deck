import { describe, expect, it } from "vitest";
import {
  describeDestinationChip,
  destinationFromRow,
  planRun,
  type Destination,
} from "./bar-destination";

const existing: Destination = { kind: "existing", path: "/w/a" };
const fresh: Destination = {
  kind: "new-worktree",
  repoPath: "/r",
  branch: "x",
  base: "main",
  checkoutExisting: false,
};

describe("destinationFromRow", () => {
  it("maps each row kind (L8)", () => {
    expect(
      destinationFromRow({ kind: "agent", key: "k", id: "codex", label: "Codex" }, "/r"),
    ).toEqual({ type: "pick-agent", id: "codex" });
    expect(destinationFromRow({ kind: "project", key: "k", path: "/p", label: "p" }, "/r")).toEqual(
      { type: "pick-project", path: "/p" },
    );
    expect(
      destinationFromRow(
        {
          kind: "worktree",
          key: "k",
          path: "/w",
          branch: "b",
          label: "b",
          status: {
            isMain: false,
            dirtyCount: 0,
            merged: true,
            ahead: 0,
            behind: 0,
            added: 0,
            removed: 0,
          },
        },
        "/r",
      ),
    ).toEqual({
      type: "set-destination",
      destination: { kind: "existing", path: "/w" },
    });
    expect(
      destinationFromRow({ kind: "branch", key: "k", name: "feat", label: "feat" }, "/r"),
    ).toEqual({
      type: "set-destination",
      destination: {
        kind: "new-worktree",
        repoPath: "/r",
        branch: "feat",
        base: null,
        checkoutExisting: true,
      },
    });
    expect(
      destinationFromRow(
        { kind: "create-worktree", key: "k", name: "n", base: "main", label: "l" },
        "/r",
      ),
    ).toEqual({
      type: "set-destination",
      destination: fresh && {
        kind: "new-worktree",
        repoPath: "/r",
        branch: "n",
        base: "main",
        checkoutExisting: false,
      },
    });
  });
});

describe("describeDestinationChip", () => {
  it("marks a new worktree and reads the live branch otherwise", () => {
    expect(describeDestinationChip(fresh, { branch: "main" })).toEqual({
      branchLabel: "x",
      isNew: true,
    });
    expect(describeDestinationChip(existing, { branch: "dev" })).toEqual({
      branchLabel: "dev",
      isNew: false,
    });
    expect(describeDestinationChip(existing, { branch: null }).branchLabel).toBe("detached");
  });

  it("reads New worktree… for a worktree whose name is not typed yet", () => {
    const pending: Destination = { kind: "pending-worktree", repoPath: "/r" };
    expect(describeDestinationChip(pending, { branch: "main" })).toEqual({
      branchLabel: "New worktree…",
      isNew: false,
      pending: true,
    });
  });
});

describe("planRun", () => {
  it("covers the destination x mode matrix", () => {
    expect(planRun(existing, "run", ["claude"]).steps).toEqual(["launch"]);
    expect(planRun(existing, "create-only", ["claude"]).steps).toEqual([]);
    expect(planRun(fresh, "run", ["claude"]).steps).toEqual(["create-worktree", "launch"]);
    expect(planRun(fresh, "create-only", ["claude"]).steps).toEqual(["create-worktree"]);
    expect(planRun(fresh, "create-only", []).steps).toEqual(["create-worktree"]);
    const pending: Destination = { kind: "pending-worktree", repoPath: "/r" };
    expect(planRun(pending, "run", ["claude"]).steps).toEqual([]);
    expect(planRun(pending, "create-only", ["claude"]).steps).toEqual([]);
  });
  it("does not launch with no agent picked", () => {
    expect(planRun(existing, "run", []).steps).toEqual([]);
    expect(planRun(fresh, "run", []).steps).toEqual([]);
  });
});
