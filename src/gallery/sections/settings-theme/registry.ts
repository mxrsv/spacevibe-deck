import type { PageId, PrefId } from "./state";

/*
 * SET-1: one registry for search, changed marks, page reset and deep links.
 * `pref` ties a row to a stored preference; rows without one (actions, the
 * theme list) are still searchable and linkable. A real build adds a test that
 * every Settings key has an entry and every entry a key.
 */

export interface SettingEntry {
  readonly id: string;
  readonly page: PageId;
  readonly label: string;
  readonly keywords: readonly string[];
  readonly prefs?: readonly PrefId[];
}

export const REGISTRY: readonly SettingEntry[] = [
  {
    id: "theme",
    page: "appearance",
    label: "Theme",
    keywords: ["color", "colour", "dark", "light", "palette", "mode"],
    prefs: ["theme.id"],
  },
  {
    id: "theme.follow",
    page: "appearance",
    label: "Follow system",
    keywords: ["os", "automatic", "appearance", "light", "dark"],
    prefs: ["theme.follow", "theme.light", "theme.dark"],
  },
  {
    id: "theme.import",
    page: "appearance",
    label: "Import theme",
    keywords: ["json", "file", "starter", "download"],
  },
  {
    id: "theme.export",
    page: "appearance",
    label: "Export theme",
    keywords: ["json", "file", "share"],
  },
  {
    id: "theme.editor",
    page: "appearance",
    label: "Edit theme tokens",
    keywords: ["customize", "colors", "tokens", "duplicate"],
  },
  {
    id: "tabBar",
    page: "appearance",
    label: "Tab bar position",
    keywords: ["tabs", "sidebar", "top"],
    prefs: ["tabBar"],
  },
  {
    id: "paneBar",
    page: "appearance",
    label: "Pane bar",
    keywords: ["split", "name"],
    prefs: ["paneBar"],
  },
  {
    id: "statusBar",
    page: "appearance",
    label: "Status bar",
    keywords: ["branch", "path", "bottom"],
    prefs: ["statusBar"],
  },

  {
    id: "t.family",
    page: "typography",
    label: "Terminal font",
    keywords: ["typeface", "mono", "font family"],
    prefs: ["t.family"],
  },
  {
    id: "t.size",
    page: "typography",
    label: "Terminal font size",
    keywords: ["zoom", "px"],
    prefs: ["t.size"],
  },
  {
    id: "t.lineHeight",
    page: "typography",
    label: "Terminal line height",
    keywords: ["leading", "spacing"],
    prefs: ["t.lineHeight"],
  },
  {
    id: "t.letterSpacing",
    page: "typography",
    label: "Terminal letter spacing",
    keywords: ["tracking", "kerning"],
    prefs: ["t.letterSpacing"],
  },
  {
    id: "t.weight",
    page: "typography",
    label: "Terminal font weight",
    keywords: ["bold", "thin"],
    prefs: ["t.weight"],
  },
  {
    id: "t.cursorStyle",
    page: "typography",
    label: "Cursor style",
    keywords: ["bar", "block", "underline", "caret"],
    prefs: ["t.cursorStyle"],
  },
  {
    id: "t.cursorBlink",
    page: "typography",
    label: "Cursor blink",
    keywords: ["caret", "flash"],
    prefs: ["t.cursorBlink"],
  },
  {
    id: "t.scrollback",
    page: "typography",
    label: "Scrollback",
    keywords: ["history", "lines", "buffer"],
    prefs: ["t.scrollback"],
  },
  {
    id: "e.family",
    page: "typography",
    label: "Editor font",
    keywords: ["typeface", "mono", "font family"],
    prefs: ["e.family"],
  },
  {
    id: "e.size",
    page: "typography",
    label: "Editor font size",
    keywords: ["zoom", "px"],
    prefs: ["e.size"],
  },
  {
    id: "e.lineHeight",
    page: "typography",
    label: "Editor line height",
    keywords: ["leading", "spacing"],
    prefs: ["e.lineHeight"],
  },
  {
    id: "e.tabSize",
    page: "typography",
    label: "Tab size",
    keywords: ["indent", "spaces"],
    prefs: ["e.tabSize"],
  },
  {
    id: "e.wrap",
    page: "typography",
    label: "Word wrap",
    keywords: ["wrap", "long lines"],
    prefs: ["e.wrap"],
  },

  {
    id: "n.turnComplete",
    page: "notifications",
    label: "When a turn finishes",
    keywords: ["complete", "done", "alert", "background"],
    prefs: ["n.turnComplete"],
  },
  {
    id: "n.needsInput",
    page: "notifications",
    label: "Needs your input",
    keywords: ["question", "attention"],
    prefs: ["n.needsInput"],
  },
  {
    id: "n.permission",
    page: "notifications",
    label: "Permission requests",
    keywords: ["allow", "approve", "attention"],
    prefs: ["n.permission"],
  },
  {
    id: "n.sound",
    page: "notifications",
    label: "Sound",
    keywords: ["audio", "chime", "mute"],
    prefs: ["n.sound"],
  },
  {
    id: "n.volume",
    page: "notifications",
    label: "Volume",
    keywords: ["loudness", "audio"],
    prefs: ["n.volume"],
  },
  {
    id: "n.soundId",
    page: "notifications",
    label: "Notification sound",
    keywords: ["tone", "chime", "ringtone"],
    prefs: ["n.soundId"],
  },
  {
    id: "n.os",
    page: "notifications",
    label: "System permission",
    keywords: ["macos", "windows", "allowed", "denied", "test"],
  },

  {
    id: "sc.record",
    page: "shortcuts",
    label: "Record a shortcut",
    keywords: ["keybinding", "chord", "hotkey", "conflict"],
  },
  {
    id: "sc.resetAll",
    page: "shortcuts",
    label: "Reset all shortcuts",
    keywords: ["defaults", "keymap"],
  },

  {
    id: "pr.worktreeDir",
    page: "projects",
    label: "Worktree folder",
    keywords: ["directory", "checkout", "path"],
  },
  {
    id: "pr.defaultAgent",
    page: "projects",
    label: "Default agent",
    keywords: ["cli", "claude", "codex"],
  },
  {
    id: "pr.setup",
    page: "projects",
    label: "Setup command",
    keywords: ["install", "script", "trust"],
  },
];

export function entry(id: string): SettingEntry | undefined {
  return REGISTRY.find((e) => e.id === id);
}

export function searchRegistry(query: string): readonly SettingEntry[] {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 0);
  if (terms.length === 0) return [];
  return REGISTRY.filter((e) => {
    const hay = `${e.label} ${e.keywords.join(" ")}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  });
}

export function entriesOnPage(page: PageId): readonly SettingEntry[] {
  return REGISTRY.filter((e) => e.page === page);
}
