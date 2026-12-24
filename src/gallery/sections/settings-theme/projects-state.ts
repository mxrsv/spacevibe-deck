import { signal } from "@preact/signals";

/* Local state for the Projects page (PRJ-1..3). Nothing is persisted. */

export type OverrideField = "worktreeDir" | "agent" | "setup";

export interface Project {
  readonly id: string;
  /** Present key = overridden; absent = inherited. */
  readonly overrides: Readonly<Partial<Record<OverrideField, string>>>;
  readonly trusted: boolean;
}

export const GLOBALS: Readonly<Record<OverrideField, string>> = {
  worktreeDir: "~/worktrees",
  agent: "Claude Code",
  setup: "",
};

export const FIELD_LABELS: Readonly<Record<OverrideField, string>> = {
  worktreeDir: "Worktree folder",
  agent: "Default agent",
  setup: "Setup command",
};

export const AGENTS = ["Claude Code", "Codex", "Gemini", "opencode"] as const;

export const projects = signal<readonly Project[]>([
  {
    id: "spacevibe-deck",
    overrides: { worktreeDir: "~/Development/spacevibe-deck-worktrees", agent: "Codex" },
    trusted: true,
  },
  { id: "spacevibe-api", overrides: { setup: "pnpm install && pnpm db:generate" }, trusted: false },
  { id: "notes-site", overrides: {}, trusted: false },
]);
export const selectedId = signal("spacevibe-deck");

export const overrideCount = (p: Project): number => Object.keys(p.overrides).length;

function update(id: string, fn: (p: Project) => Project): void {
  projects.value = projects.value.map((p) => (p.id === id ? fn(p) : p));
}

export function setOverride(id: string, field: OverrideField, value: string): void {
  update(id, (p) => ({ ...p, overrides: { ...p.overrides, [field]: value } }));
}

export function clearOverride(id: string, field: OverrideField): void {
  update(id, (p) => {
    const { [field]: _gone, ...rest } = p.overrides;
    return { ...p, overrides: rest };
  });
}

export const clearAll = (id: string): void => update(id, (p) => ({ ...p, overrides: {} }));
export const setTrusted = (id: string, trusted: boolean): void =>
  update(id, (p) => ({ ...p, trusted }));
