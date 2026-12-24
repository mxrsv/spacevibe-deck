import { contrastRatio, mixHex } from "../../../lib/derive-colors";

/*
 * Settings + theme overhaul mock — the explicit token model.
 *
 * Spec: docs/specs/2026-10-17-settings-theme-overhaul.md (THM-1). Gallery only.
 * A theme here is a literal document: every chrome, terminal and editor value is
 * stored, none is derived at run time. (The built-ins in `themes.ts` are
 * authored with the derivation helpers once, then frozen as literals.)
 */

export { contrastRatio, mixHex };

export type ThemeType = "dark" | "light";

/** Chrome tokens, named after the `:root` custom properties DL §2 declares today. */
export const UI_KEYS = [
  "bg",
  "sidebarBg",
  "sidebarSeam",
  "chrome1",
  "chrome2",
  "tabActiveBg",
  "inputBg",
  "stateHoverBg",
  "hair",
  "hairStrong",
  "seamRecessed",
  "seamDivider",
  "seamSplit",
  "seamRaised",
  "textPrimary",
  "textMuted",
  "textFaint",
  "accent",
  "red",
  "green",
  "yellow",
  "magenta",
  "cyan",
] as const;
export type UiKey = (typeof UI_KEYS)[number];

export const TERMINAL_KEYS = [
  "background",
  "foreground",
  "cursor",
  "cursorAccent",
  "selection",
] as const;
export type TerminalKey = (typeof TERMINAL_KEYS)[number];

export const ANSI_NAMES = [
  "black",
  "red",
  "green",
  "yellow",
  "blue",
  "magenta",
  "cyan",
  "white",
  "brightBlack",
  "brightRed",
  "brightGreen",
  "brightYellow",
  "brightBlue",
  "brightMagenta",
  "brightCyan",
  "brightWhite",
] as const;
export type AnsiName = (typeof ANSI_NAMES)[number];

export const EDITOR_KEYS = [
  "background",
  "foreground",
  "gutter",
  "activeLine",
  "selection",
  "addition",
  "deletion",
  "modified",
] as const;
export type EditorKey = (typeof EDITOR_KEYS)[number];

export const SYNTAX_KEYS = [
  "comment",
  "keyword",
  "string",
  "number",
  "function",
  "type",
  "constant",
] as const;
export type SyntaxKey = (typeof SYNTAX_KEYS)[number];

export interface Theme {
  readonly id: string;
  readonly name: string;
  readonly author: string;
  readonly type: ThemeType;
  readonly builtIn: boolean;
  /** Custom copy: the id of the theme it was made from. */
  readonly basedOn?: string;
  readonly ui: Readonly<Record<UiKey, string>>;
  readonly terminal: Readonly<Record<TerminalKey, string>>;
  readonly ansi: Readonly<Record<AnsiName, string>>;
  readonly editor: Readonly<Record<EditorKey, string>>;
  readonly syntax: Readonly<Record<SyntaxKey, string>>;
}

/** A token address inside a theme: group + key. Used by the editor and by diffs against a base. */
export type TokenGroup = "ui" | "terminal" | "ansi" | "editor" | "syntax";
export interface TokenRef {
  readonly group: TokenGroup;
  readonly key: string;
}

export function readToken(theme: Theme, ref: TokenRef): string {
  return (theme[ref.group] as Readonly<Record<string, string>>)[ref.key];
}

export function withToken(theme: Theme, ref: TokenRef, value: string): Theme {
  const next = { ...(theme[ref.group] as Readonly<Record<string, string>>), [ref.key]: value };
  return { ...theme, [ref.group]: next } as Theme;
}

/** Display labels for the editor, grouped the way a person thinks about them. */
export const UI_GROUPS: readonly { readonly label: string; readonly keys: readonly UiKey[] }[] = [
  { label: "Surfaces", keys: ["bg", "sidebarBg", "chrome1", "chrome2", "tabActiveBg", "inputBg"] },
  {
    label: "Lines",
    keys: [
      "hair",
      "hairStrong",
      "sidebarSeam",
      "seamRecessed",
      "seamDivider",
      "seamSplit",
      "seamRaised",
    ],
  },
  { label: "Text", keys: ["textPrimary", "textMuted", "textFaint"] },
  { label: "Roles", keys: ["accent", "green", "yellow", "red", "magenta", "cyan"] },
  { label: "State", keys: ["stateHoverBg"] },
];

export const TOKEN_LABEL: Readonly<Record<string, string>> = {
  bg: "Stage",
  sidebarBg: "Sidebar",
  sidebarSeam: "Sidebar seam",
  chrome1: "Chrome 1",
  chrome2: "Chrome 2",
  tabActiveBg: "Active row",
  inputBg: "Input",
  stateHoverBg: "Hover wash",
  hair: "Hairline",
  hairStrong: "Hairline strong",
  seamRecessed: "Seam recessed",
  seamDivider: "Seam divider",
  seamSplit: "Seam split",
  seamRaised: "Seam raised",
  textPrimary: "Text primary",
  textMuted: "Text muted",
  textFaint: "Text faint",
  accent: "Accent",
  red: "Red",
  green: "Green",
  yellow: "Yellow",
  magenta: "Magenta",
  cyan: "Cyan",
  background: "Background",
  foreground: "Foreground",
  cursor: "Cursor",
  cursorAccent: "Cursor text",
  selection: "Selection",
  gutter: "Gutter",
  activeLine: "Active line",
  addition: "Added",
  deletion: "Removed",
  modified: "Modified",
  comment: "Comment",
  keyword: "Keyword",
  string: "String",
  number: "Number",
  function: "Function",
  type: "Type",
  constant: "Constant",
  black: "Black",
  white: "White",
  blue: "Blue",
  brightBlack: "Bright black",
  brightRed: "Bright red",
  brightGreen: "Bright green",
  brightYellow: "Bright yellow",
  brightBlue: "Bright blue",
  brightMagenta: "Bright magenta",
  brightCyan: "Bright cyan",
  brightWhite: "Bright white",
};

export function tokenLabel(key: string): string {
  return TOKEN_LABEL[key] ?? key;
}

const UI_VAR: Readonly<Record<UiKey, string>> = {
  bg: "--bg",
  sidebarBg: "--sidebar-bg",
  sidebarSeam: "--sidebar-seam",
  chrome1: "--chrome-1",
  chrome2: "--chrome-2",
  tabActiveBg: "--tab-active-bg",
  inputBg: "--input-bg",
  stateHoverBg: "--state-hover-bg",
  hair: "--hair",
  hairStrong: "--hair-strong",
  seamRecessed: "--seam-recessed",
  seamDivider: "--seam-divider",
  seamSplit: "--seam-split",
  seamRaised: "--seam-raised",
  textPrimary: "--text-primary",
  textMuted: "--text-muted",
  textFaint: "--text-faint",
  accent: "--accent",
  red: "--red",
  green: "--green",
  yellow: "--yellow",
  magenta: "--magenta",
  cyan: "--cyan",
};

/**
 * Publishes every stored value on an element. No derivation: switching a theme
 * swaps literals. Terminal, ANSI, editor and syntax values are published under
 * `--term-*`, `--ansi-<name>`, `--ed-*` and `--syn-*` for the previews.
 */
export function applyTheme(style: CSSStyleDeclaration, theme: Theme): void {
  for (const key of UI_KEYS) style.setProperty(UI_VAR[key], theme.ui[key]);
  style.setProperty("--fg", theme.terminal.foreground);
  style.setProperty("--tone", theme.type === "dark" ? "#ffffff" : "#000000");
  style.setProperty("--status-unread", theme.ui.yellow);
  for (const key of TERMINAL_KEYS) style.setProperty(`--term-${key}`, theme.terminal[key]);
  for (const key of ANSI_NAMES) style.setProperty(`--ansi-${key}`, theme.ansi[key]);
  for (const key of EDITOR_KEYS) style.setProperty(`--ed-${key}`, theme.editor[key]);
  for (const key of SYNTAX_KEYS) style.setProperty(`--syn-${key}`, theme.syntax[key]);
  style.setProperty("color-scheme", theme.type);
}

// ── contrast (THM-10) ───────────────────────────────────────────────────────

export const TEXT_FLOORS = { textPrimary: 8, textMuted: 6, textFaint: 4.5 } as const;

export interface ContrastWarning {
  readonly key: UiKey;
  readonly ratio: number;
  readonly floor: number;
  /** The surface it fails on. */
  readonly on: UiKey;
}

const TEXT_SURFACES: readonly UiKey[] = ["sidebarBg", "chrome1", "chrome2", "tabActiveBg"];

/** Every text tone against every surface it may sit on; one warning per failing tone, worst surface. */
export function contrastWarnings(theme: Theme): readonly ContrastWarning[] {
  const found: ContrastWarning[] = [];
  for (const key of ["textPrimary", "textMuted", "textFaint"] as const) {
    let worst: ContrastWarning | null = null;
    for (const on of TEXT_SURFACES) {
      const ratio = contrastRatio(theme.ui[key], theme.ui[on]);
      if (ratio < TEXT_FLOORS[key] && (worst === null || ratio < worst.ratio)) {
        worst = { key, ratio, floor: TEXT_FLOORS[key], on };
      }
    }
    if (worst !== null) found.push(worst);
  }
  return found;
}

/** `#rrggbb` or `#rrggbbaa`; alpha tokens (hairlines, hover wash) are stored as the 8-digit form. */
export function isHex(value: string): boolean {
  return /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(value);
}

export function hasAlpha(value: string): boolean {
  return /^#[0-9a-fA-F]{8}$/.test(value);
}

/** The opaque part of a stored colour, for a native colour input. */
export function opaque(value: string): string {
  return value.slice(0, 7);
}
