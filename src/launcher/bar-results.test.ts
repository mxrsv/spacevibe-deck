import { describe, expect, it } from "vitest";
import type { AgentOption } from "../lib/agent-catalog";
import {
  buildBarResults,
  groupLabels,
  isPlausibleBranchName,
  type BarResultsInput,
} from "./bar-results";
import { BAR_SCOPE_ORDER } from "./bar-scopes";

const agent = (id: string, label: string): AgentOption => ({
  id,
  label,
  detail: id,
  missing: false,
});
const base: BarResultsInput = {
  query: "",
  scopes: BAR_SCOPE_ORDER,
  explicitScope: false,
  agents: [agent("claude", "Claude Code"), agent("codex", "Codex")],
  commands: {},
  projects: [
    { path: "/p/deck", name: "deck", branch: "main", age: null },
    { path: "/p/api", name: "api-deck", branch: null, age: null },
  ],
  currentPath: "/p/deck",
  worktrees: [
    {
      path: "/p/deck",
      branch: "main",
      isMain: true,
      dirtyCount: 0,
      merged: true,
      ahead: 0,
      behind: 0,
      added: 0,
      removed: 0,
    },
    {
      path: "/w/deck-fix",
      branch: "fix-deck",
      isMain: false,
      dirtyCount: 0,
      merged: false,
      ahead: 1,
      behind: 0,
      added: 0,
      removed: 0,
    },
  ],
  branches: [
    { name: "main", hasWorktree: true },
    { name: "feat/deck-ui", hasWorktree: false },
  ],
  defaultBranch: "main",
};
const kinds = (input: Partial<BarResultsInput>) =>
  buildBarResults({ ...base, ...input }).map((r) => r.kind);

describe("buildBarResults", () => {
  it("merges all four groups in order when none is on", () => {
    expect(kinds({ query: "deck" })).toEqual(["project", "worktree", "branch", "create-worktree"]); // api-deck, fix-deck, feat/deck-ui; no agent matches
  });
  it("is empty with no query and no icon on", () => {
    expect(kinds({})).toEqual([]);
  });
  it("lists recents for an icon on with no text, capped at 8, without a create row", () => {
    const branches = Array.from({ length: 12 }, (_, i) => ({ name: `b${i}`, hasWorktree: false }));
    const rows = buildBarResults({ ...base, scopes: ["branches"], explicitScope: true, branches });
    expect(rows).toHaveLength(8);
    expect(rows.every((r) => r.kind === "branch")).toBe(true);
  });
  it("offers a create row naming the base, but not for an existing branch or worktree branch", () => {
    const rows = buildBarResults({ ...base, query: "  new-thing " });
    expect(rows.at(-1)).toMatchObject({
      kind: "create-worktree",
      name: "new-thing",
      base: "main",
      label: 'New worktree "new-thing" from main',
    });
    expect(kinds({ query: "feat/deck-ui" })).not.toContain("create-worktree");
    expect(kinds({ query: "fix-deck" })).not.toContain("create-worktree");
    expect(kinds({ query: "main" })).not.toContain("create-worktree");
  });
  describe("with a repo branchPrefix", () => {
    const create = (query: string, branchPrefix = "kt/") =>
      buildBarResults({ ...base, query, branchPrefix }).find((r) => r.kind === "create-worktree");
    it("proposes the prefixed name and shows it in the label", () => {
      expect(create("login")).toMatchObject({
        name: "kt/login",
        label: 'New worktree "kt/login" from main',
      });
    });
    it("leaves a name that already starts with the prefix alone", () => {
      expect(create("kt/login")).toMatchObject({ name: "kt/login" });
    });
    it("never prefixes an existing branch row", () => {
      const rows = buildBarResults({ ...base, query: "feat/deck-ui", branchPrefix: "kt/" });
      expect(rows.find((r) => r.kind === "branch")).toMatchObject({ name: "feat/deck-ui" });
    });
    it("checks the prefixed name against existing branches", () => {
      expect(create("deck-ui", "feat/")).toBeUndefined();
    });
    it("proposes nothing from a bare prefix and nothing special for no prefix", () => {
      expect(create("")).toBeUndefined();
      expect(create("login", "")).toMatchObject({ name: "login" });
    });
  });
  it("shows no create row when only agents or projects are on", () => {
    expect(kinds({ query: "zzz", scopes: ["agents", "projects"] })).toEqual([]);
  });
  it("hides branches that already have a worktree and the current project", () => {
    const rows = buildBarResults({ ...base, query: "main", scopes: ["projects", "branches"] });
    expect(rows).toEqual([]);
  });
});

describe("isPlausibleBranchName", () => {
  it.each(["fix", "feat/x-1", "a.b", "v1.0"])("accepts %s", (n) =>
    expect(isPlausibleBranchName(n)).toBe(true),
  );
  it.each([
    "",
    "a b",
    "a..b",
    "-x",
    "/x",
    "x/",
    "x.lock",
    "a~b",
    "a^b",
    "a:b",
    "a?b",
    "a*b",
    "a[b",
    "a\\b",
    "x.",
  ])("rejects %j", (n) => expect(isPlausibleBranchName(n)).toBe(false));
});

describe("worktree rows: status and bulk clean-up (LW-6)", () => {
  const worktrees = [
    {
      path: "/p/deck",
      branch: "main",
      isMain: true,
      dirtyCount: 0,
      merged: true,
      ahead: 0,
      behind: 0,
      added: 0,
      removed: 0,
    },
    {
      path: "/w/a",
      branch: "a",
      isMain: false,
      dirtyCount: 0,
      merged: true,
      ahead: 0,
      behind: 2,
      added: 0,
      removed: 0,
    },
    {
      path: "/w/b",
      branch: "b",
      isMain: false,
      dirtyCount: 2,
      merged: true,
      ahead: 1,
      behind: 3,
      added: 12,
      removed: 4,
    },
  ];
  const input = { ...base, scopes: ["worktrees"] as const, explicitScope: true, worktrees };

  it("carries the host status on each worktree row", () => {
    const row = buildBarResults(input).find((r) => r.kind === "worktree" && r.path === "/w/b");
    expect(row).toMatchObject({
      status: {
        isMain: false,
        dirtyCount: 2,
        merged: true,
        ahead: 1,
        behind: 3,
        added: 12,
        removed: 4,
      },
    });
  });

  it("puts Clean up N first, counting clean merged rows but not the aimed checkout", () => {
    const first = buildBarResults(input)[0];
    expect(first).toMatchObject({ kind: "cleanup", label: "Clean up 1 merged", paths: ["/w/a"] });
    const aimed = buildBarResults({ ...input, activePath: "/w/a" });
    expect(aimed.some((r) => r.kind === "cleanup")).toBe(false);
  });

  it("is not offered while a filter is typed", () => {
    expect(buildBarResults({ ...input, query: "a" }).some((r) => r.kind === "cleanup")).toBe(false);
  });
});

describe("groupLabels (LBX-15)", () => {
  it("names each group once when two or more groups are mixed", () => {
    const rows = buildBarResults({ ...base, query: "deck" });
    const labels = groupLabels(rows);
    const shown = labels.filter((label) => label !== null);
    expect(shown.length).toBeGreaterThanOrEqual(2);
    expect(new Set(shown).size).toBe(shown.length);
    // Each label sits on the first row of its group.
    labels.forEach((label, at) => {
      if (label !== null && at > 0) expect(labels.slice(0, at)).not.toContain(label);
    });
  });

  it("names nothing when the list holds one group, a create row included", () => {
    const rows = buildBarResults({
      ...base,
      query: "fresh-name",
      scopes: ["worktrees"],
      explicitScope: true,
    });
    expect(rows.map((row) => row.kind)).toEqual(["create-worktree"]);
    expect(groupLabels(rows)).toEqual([null]);
    const agentsOnly = buildBarResults({
      ...base,
      query: "cod",
      scopes: ["agents"],
      explicitScope: true,
    });
    expect(groupLabels(agentsOnly).every((label) => label === null)).toBe(true);
  });
});
