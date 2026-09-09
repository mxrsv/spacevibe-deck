import { countLeaves, type SerializedNode } from "./split-tree";
import { validateLayout } from "./layout-validation";
import { isTabDotColor, type TabDotColor } from "./tab-colors";
import { isLaunchCommand } from "./launch-profile";

export const SESSION_VERSION = 1;
// Sanity bounds so a corrupt file cannot flood the rail or a boot restore.
export const MAX_ARCHIVE_WORKSPACES = 24;
export const MAX_JOURNAL_TABS = 32;

export interface SessionPane {
  /** Polled cwd at capture time; null = unknown (spawn falls back to $HOME). */
  readonly cwd: string | null;
  /** PaneAgent string as classified (built-in id, or custom agent label); null = plain shell. */
  readonly agent: string | null;
  /**
   * The command this pane launched with, or null. Stored as the STRING rather
   * than a profile id: editing or removing the preset must not rewrite a
   * session that is already running under the old one. Classification cannot
   * recover this — it reports the binary, never its flags.
   */
  readonly launchCommand: string | null;
  /**
   * The session the pane's agent was CONFIRMED to be running at capture — the
   * Claude registry's word (agent-signal contract layer, stage 1) — so restore
   * reopens that conversation rather than the nearest by mtime. Absent on a
   * file written before the field existed; null when no source confirmed one.
   */
  readonly sessionId?: string | null;
}

export interface SessionTab {
  readonly workspacePath: string | null;
  readonly layout: SerializedNode;
  /** Zipped to leafIds() left-to-right — same ordering contract as Preset.cwds. */
  readonly panes: readonly SessionPane[];
  readonly name: string | null;
  readonly dotColor: TabDotColor | null;
}

export interface SessionFileTab {
  readonly path: string;
  readonly preview: boolean;
}

export interface SessionFileSurface {
  readonly workspacePath: string;
  readonly tabs: readonly SessionFileTab[];
  readonly activePath: string | null;
}

/** One window's live state; key `window:<label>` in session.json. */
export interface WindowRecord {
  readonly savedAt: number;
  readonly activeTabIndex: number;
  readonly tabs: readonly SessionTab[];
  /** Main window only; secondary windows write []. */
  readonly files: readonly SessionFileSurface[];
  readonly activeFileTab: string | null;
}

/** Last known session per workspace; key `archive`. Survives restore. */
export interface ArchiveEntry {
  readonly savedAt: number;
  readonly tabs: readonly SessionTab[];
}

/** Malformed field → default null; never rejects the pane (drop is by the caller's array). */
function validateSessionPane(raw: unknown): SessionPane {
  if (typeof raw !== "object" || raw === null) {
    return { cwd: null, agent: null, launchCommand: null };
  }
  const source = raw as Record<string, unknown>;
  return {
    cwd: typeof source.cwd === "string" ? source.cwd : null,
    agent: typeof source.agent === "string" ? source.agent : null,
    // Drop-not-repair, and the pane survives it: a command nobody vetted would
    // be typed into a live shell, but the pane's cwd and agent are still worth
    // restoring. No SESSION_VERSION bump — the field is optional and a file
    // written before it existed validates to null unchanged.
    launchCommand: isLaunchCommand(source.launchCommand) ? source.launchCommand : null,
    // Same shape `agent-resume.ts` demands before an id may reach a PTY
    // write; a malformed id is dropped, not the pane. Emitted only when
    // present so a journal written before the field validates unchanged.
    ...(typeof source.sessionId === "string" && SESSION_ID_SAFE.test(source.sessionId)
      ? { sessionId: source.sessionId }
      : {}),
  };
}

const SESSION_ID_SAFE = /^[A-Za-z0-9._-]{1,128}$/;

function validateSessionTab(raw: unknown): SessionTab | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }
  const source = raw as Record<string, unknown>;
  const layout = validateLayout(source.layout);
  if (layout === null) {
    return null;
  }
  if (!Array.isArray(source.panes) || source.panes.length !== countLeaves(layout)) {
    return null;
  }
  return {
    workspacePath: typeof source.workspacePath === "string" ? source.workspacePath : null,
    layout,
    panes: source.panes.map(validateSessionPane),
    name: typeof source.name === "string" ? source.name : null,
    dotColor: isTabDotColor(source.dotColor) ? source.dotColor : null,
  };
}

function validateSessionFileTab(raw: unknown): SessionFileTab | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }
  const source = raw as Record<string, unknown>;
  if (typeof source.path !== "string" || source.path === "") {
    return null;
  }
  if (typeof source.preview !== "boolean") {
    return null;
  }
  return { path: source.path, preview: source.preview };
}

function validateSessionFileSurface(raw: unknown): SessionFileSurface | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }
  const source = raw as Record<string, unknown>;
  if (typeof source.workspacePath !== "string" || source.workspacePath === "") {
    return null;
  }
  if (!Array.isArray(source.tabs)) {
    return null;
  }
  const tabs = source.tabs
    .map(validateSessionFileTab)
    .filter((tab): tab is SessionFileTab => tab !== null);
  return {
    workspacePath: source.workspacePath,
    tabs,
    activePath: typeof source.activePath === "string" ? source.activePath : null,
  };
}

function clampActiveTabIndex(raw: unknown, tabCount: number): number {
  if (tabCount === 0) {
    return 0;
  }
  const requested = typeof raw === "number" && Number.isFinite(raw) ? Math.trunc(raw) : 0;
  return Math.min(Math.max(requested, 0), tabCount - 1);
}

/**
 * The envelope both journal records share: an object carrying a finite
 * `savedAt` and an array of tabs, capped and with invalid tabs dropped one by
 * one. Written once so the cap and the drop rule — the two guarantees this
 * module exists for — cannot diverge between the two callers.
 */
function validateTabEnvelope(
  raw: unknown,
): { source: Record<string, unknown>; savedAt: number; tabs: SessionTab[] } | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }
  const source = raw as Record<string, unknown>;
  if (typeof source.savedAt !== "number" || !Number.isFinite(source.savedAt)) {
    return null;
  }
  if (!Array.isArray(source.tabs)) {
    return null;
  }
  const tabs = source.tabs
    .slice(0, MAX_JOURNAL_TABS)
    .map(validateSessionTab)
    .filter((tab): tab is SessionTab => tab !== null);
  return { source, savedAt: source.savedAt, tabs };
}

/** Invalid envelope → null; invalid tabs/files are dropped one by one. */
export function validateWindowRecord(raw: unknown): WindowRecord | null {
  const envelope = validateTabEnvelope(raw);
  if (envelope === null) {
    return null;
  }
  const { source, savedAt, tabs } = envelope;
  const filesRaw = Array.isArray(source.files) ? source.files : [];
  const files = filesRaw
    .map(validateSessionFileSurface)
    .filter((surface): surface is SessionFileSurface => surface !== null);
  return {
    savedAt,
    activeTabIndex: clampActiveTabIndex(source.activeTabIndex, tabs.length),
    tabs,
    files,
    activeFileTab: typeof source.activeFileTab === "string" ? source.activeFileTab : null,
  };
}

function validateArchiveEntry(raw: unknown): ArchiveEntry | null {
  const envelope = validateTabEnvelope(raw);
  return envelope === null ? null : { savedAt: envelope.savedAt, tabs: envelope.tabs };
}

/** Invalid envelope → empty archive; invalid entries are dropped one by one.
 *  Over the cap, keeps the newest entries by validated `savedAt` — consistent
 *  with `pushArchiveEntry`'s drop-oldest-savedAt, rather than a first-N slice
 *  in raw key order (which would discard the newest entries, since writes
 *  append last). */
export function validateArchive(raw: unknown): Readonly<Record<string, ArchiveEntry>> {
  if (typeof raw !== "object" || raw === null) {
    return {};
  }
  const source = raw as Record<string, unknown>;
  const validated: [string, ArchiveEntry][] = [];
  for (const [key, value] of Object.entries(source)) {
    const entry = validateArchiveEntry(value);
    if (entry !== null) {
      validated.push([key, entry]);
    }
  }
  const newest = validated
    .sort(([, a], [, b]) => b.savedAt - a.savedAt)
    .slice(0, MAX_ARCHIVE_WORKSPACES);
  return Object.fromEntries(newest);
}

/** New archive with `entry` set and the oldest entries dropped past the cap. */
export function pushArchiveEntry(
  archive: Readonly<Record<string, ArchiveEntry>>,
  workspacePath: string,
  entry: ArchiveEntry,
): Readonly<Record<string, ArchiveEntry>> {
  const next: Readonly<Record<string, ArchiveEntry>> = {
    ...archive,
    [workspacePath]: entry,
  };
  const overflow = Object.keys(next).length - MAX_ARCHIVE_WORKSPACES;
  if (overflow <= 0) {
    return next;
  }
  const oldestFirst = Object.entries(next).sort(([, a], [, b]) => a.savedAt - b.savedAt);
  const drop = new Set(oldestFirst.slice(0, overflow).map(([key]) => key));
  return Object.fromEntries(Object.entries(next).filter(([key]) => !drop.has(key)));
}
