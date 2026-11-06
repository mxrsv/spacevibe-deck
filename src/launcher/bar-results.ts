import type { AgentOption } from "../lib/agent-catalog";
import type { LaunchCommandChoices } from "../lib/launch-command";
import { filterAgents, matchProjects, type CommandBarProject } from "./command-bar-model";
import { bulkCleanupCandidates, type CleanupWorktree } from "./bar-cleanup";
import type { BarScope } from "./bar-scopes";

/** A branch as the host lists it (structurally the host's BranchRow). */
export interface BarBranch {
  readonly name: string;
  readonly hasWorktree: boolean;
}

/** The marks a worktree row carries (LW-6): the host's status, trimmed to what rows show. */
export interface BarWorktreeStatus {
  readonly isMain: boolean;
  readonly dirtyCount: number;
  readonly merged: boolean;
  readonly ahead: number;
  readonly behind: number;
  readonly added: number;
  readonly removed: number;
  readonly unknown?: boolean;
}

/** L7: an icon on with nothing typed lists this many recent items per scope. */
export const BAR_RECENT_CAP = 8;

export type BarRow =
  | {
      readonly kind: "agent";
      readonly key: string;
      readonly id: string;
      readonly label: string;
      readonly detail?: string;
    }
  | {
      readonly kind: "project";
      readonly key: string;
      readonly path: string;
      readonly label: string;
      readonly detail?: string;
    }
  | {
      readonly kind: "worktree";
      readonly key: string;
      readonly path: string;
      readonly branch: string | null;
      readonly label: string;
      readonly detail?: string;
      readonly status: BarWorktreeStatus;
    }
  | {
      /** LW-6: `Clean up N merged`, the first row of the Worktrees group. */
      readonly kind: "cleanup";
      readonly key: string;
      readonly label: string;
      readonly paths: readonly string[];
    }
  | { readonly kind: "branch"; readonly key: string; readonly name: string; readonly label: string }
  | {
      readonly kind: "create-worktree";
      readonly key: string;
      readonly name: string;
      readonly base: string;
      readonly label: string;
    };

export interface BarResultsInput {
  readonly query: string;
  /** Pass effectiveScopes(active). */
  readonly scopes: readonly BarScope[];
  readonly agents: readonly AgentOption[];
  readonly commands: Readonly<Record<string, LaunchCommandChoices>>;
  /** Most recent first. */
  readonly projects: readonly CommandBarProject[];
  readonly currentPath: string | null;
  /** The checkout the bar is aimed at (never bulk-removed); defaults to currentPath. */
  readonly activePath?: string | null;
  /** The current project's checkouts, most recent first. */
  readonly worktrees: readonly CleanupWorktree[];
  readonly branches: readonly BarBranch[];
  readonly defaultBranch: string;
  /** True when the caller has any scope explicitly on; an empty query then lists recents. */
  readonly explicitScope: boolean;
  /** The repo's `branchPrefix`: a typed new name gets it unless it already starts with it. */
  readonly branchPrefix?: string;
}

const BAD_REF_CHARS = /[~^:?*[\\\s]/;

/** A plausible git branch name (a simple subset of git check-ref-format). */
export function isPlausibleBranchName(name: string): boolean {
  if (name === "" || BAD_REF_CHARS.test(name)) return false;
  if (name.includes("..") || name.includes("//") || name.includes("@{")) return false;
  if (name.startsWith("-") || name.startsWith("/") || name.endsWith("/")) return false;
  if (name.endsWith(".lock") || name.endsWith(".") || name === "@") return false;
  return ![...name].some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127);
}

const baseName = (path: string): string => path.split("/").filter(Boolean).pop() ?? path;
const worktreeLabel = (w: CleanupWorktree): string => w.branch ?? baseName(w.path);

/** The flat, grouped list under the bar: agents, projects, worktrees, branches (+ create row). */
export function buildBarResults(input: BarResultsInput): readonly BarRow[] {
  const query = input.query.trim();
  const needle = query.toLowerCase();
  if (query === "" && !input.explicitScope) return [];
  const recent = query === "";
  const cap = <T>(list: readonly T[]): readonly T[] =>
    recent ? list.slice(0, BAR_RECENT_CAP) : list;
  const activePath = input.activePath === undefined ? input.currentPath : input.activePath;
  const has = (scope: BarScope): boolean => input.scopes.includes(scope);
  const rows: BarRow[] = [];

  if (has("agents")) {
    for (const a of cap(filterAgents(input.agents, input.commands, query))) {
      rows.push({
        kind: "agent",
        key: `agent:${a.id}`,
        id: a.id,
        label: a.label,
        detail: a.missing ? "not installed" : undefined,
      });
    }
  }
  if (has("projects")) {
    const hits = matchProjects(input.projects, query).filter((p) => p.path !== input.currentPath);
    for (const p of cap(hits)) {
      rows.push({
        kind: "project",
        key: `project:${p.path}`,
        path: p.path,
        label: p.name,
        detail: p.branch ?? undefined,
      });
    }
  }
  if (has("worktrees")) {
    // Bulk clean-up is offered with nothing typed, so a filter never hides what it would remove.
    const stale = recent ? bulkCleanupCandidates(input.worktrees, activePath) : [];
    if (stale.length > 0) {
      rows.push({
        kind: "cleanup",
        key: "cleanup:merged",
        label: `Clean up ${stale.length} merged`,
        paths: stale.map((w) => w.path),
      });
    }
    const hits = input.worktrees.filter((w) => worktreeLabel(w).toLowerCase().includes(needle));
    for (const w of cap(hits)) {
      rows.push({
        kind: "worktree",
        key: `worktree:${w.path}`,
        path: w.path,
        branch: w.branch,
        label: worktreeLabel(w),
        detail: w.isMain ? "main checkout" : undefined,
        status: {
          isMain: w.isMain,
          dirtyCount: w.dirtyCount,
          merged: w.merged,
          ahead: w.ahead,
          behind: w.behind,
          added: w.added,
          removed: w.removed,
          unknown: w.unknown,
        },
      });
    }
  }
  if (has("branches")) {
    const hits = input.branches.filter(
      (b) => !b.hasWorktree && b.name.toLowerCase().includes(needle),
    );
    for (const b of cap(hits))
      rows.push({ kind: "branch", key: `branch:${b.name}`, name: b.name, label: b.name });
  }
  // The proposed name carries the prefix; an existing branch row is never prefixed.
  const prefix = input.branchPrefix ?? "";
  const proposed = query.startsWith(prefix) ? query : `${prefix}${query}`;
  if ((has("worktrees") || has("branches")) && isNewBranchName(proposed, input)) {
    rows.push({
      kind: "create-worktree",
      key: `create:${proposed}`,
      name: proposed,
      base: input.defaultBranch,
      label: `New worktree "${proposed}" from ${input.defaultBranch}`,
    });
  }
  return rows;
}

const GROUP_OF: Readonly<Record<BarRow["kind"], string | null>> = {
  agent: "Agents",
  project: "Projects",
  cleanup: "Worktrees",
  worktree: "Worktrees",
  branch: "Branches",
  // The create row offers what the group above it lists, so it opens no group of its own.
  "create-worktree": null,
};

/**
 * LBX-15: the label to draw before each row, or null. A list that holds a single group needs no
 * names, so labels appear only once rows from two groups or more are mixed.
 */
export function groupLabels(rows: readonly BarRow[]): readonly (string | null)[] {
  const named = rows.map((row) => GROUP_OF[row.kind]);
  if (new Set(named.filter((group) => group !== null)).size < 2) return rows.map(() => null);
  let current: string | null = null;
  return named.map((group) => {
    if (group === null || group === current) return null;
    current = group;
    return group;
  });
}

function isNewBranchName(name: string, input: BarResultsInput): boolean {
  if (!isPlausibleBranchName(name)) return false;
  const taken =
    input.worktrees.some((w) => w.branch === name) || input.branches.some((b) => b.name === name);
  return !taken;
}
