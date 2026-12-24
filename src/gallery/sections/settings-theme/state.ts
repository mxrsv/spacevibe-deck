import { computed, signal } from "@preact/signals";
import { BUILT_IN_THEMES, DEFAULT_DARK_ID, DEFAULT_LIGHT_ID, SEED_CUSTOM_THEMES } from "./themes";
import type { Theme } from "./tokens";

/*
 * Settings + theme overhaul mock — shared in-memory state.
 * Spec: docs/specs/2026-10-17-settings-theme-overhaul.md. Gallery only: nothing
 * here touches the owner's settings.json. Pages read `pref()` and write
 * `setPref()`; the registry (registry.ts) drives search, changed marks and
 * page reset (SET-1..4).
 */

// ── pages ──────────────────────────────────────────────────────────────────

export type PageId = "appearance" | "typography" | "notifications" | "shortcuts" | "projects";

export const PAGES: readonly {
  readonly id: PageId;
  readonly label: string;
  readonly lede: string;
}[] = [
  {
    id: "appearance",
    label: "Appearance",
    lede: "Theme, colour mode and the chrome around your work.",
  },
  { id: "typography", label: "Text", lede: "Terminal and editor type, cursor and history." },
  {
    id: "notifications",
    label: "Notifications",
    lede: "When an agent may ask for your attention, and how.",
  },
  { id: "shortcuts", label: "Shortcuts", lede: "Every action and the keys it answers to." },
  { id: "projects", label: "Projects", lede: "Overrides that apply to one repository only." },
];

// ── preferences ────────────────────────────────────────────────────────────

export type PrefValue = string | number | boolean;

export const PREF_DEFAULTS = {
  "theme.id": DEFAULT_DARK_ID,
  "theme.follow": false,
  "theme.light": DEFAULT_LIGHT_ID,
  "theme.dark": DEFAULT_DARK_ID,
  tabBar: "left",
  paneBar: false,
  statusBar: false,
  "t.family": "SF Mono",
  "t.size": 13,
  "t.lineHeight": 1.25,
  "t.letterSpacing": 0,
  "t.weight": 400,
  "t.cursorStyle": "bar",
  "t.cursorBlink": true,
  "t.scrollback": 10000,
  "e.family": "SF Mono",
  "e.size": 13,
  "e.lineHeight": 1.5,
  "e.tabSize": 2,
  "e.wrap": false,
  "n.turnComplete": "background",
  "n.needsInput": true,
  "n.permission": true,
  "n.sound": true,
  "n.volume": 70,
  "n.soundId": "tick",
} as const satisfies Record<string, PrefValue>;

export type PrefId = keyof typeof PREF_DEFAULTS;

export const prefs = signal<Record<PrefId, PrefValue>>({ ...PREF_DEFAULTS });

export function pref<T extends PrefValue = PrefValue>(id: PrefId): T {
  return prefs.value[id] as T;
}

export function isChanged(id: PrefId): boolean {
  return prefs.value[id] !== PREF_DEFAULTS[id];
}

export function setPref(id: PrefId, value: PrefValue): void {
  prefs.value = { ...prefs.value, [id]: value };
  touch();
}

export function resetPrefs(ids: readonly PrefId[]): void {
  const next = { ...prefs.value };
  for (const id of ids) next[id] = PREF_DEFAULTS[id];
  prefs.value = next;
  touch();
}

// ── themes ─────────────────────────────────────────────────────────────────

export const themes = signal<readonly Theme[]>([...BUILT_IN_THEMES, ...SEED_CUSTOM_THEMES]);

export function themeById(id: string): Theme {
  return themes.value.find((t) => t.id === id) ?? BUILT_IN_THEMES[0];
}

export function upsertTheme(theme: Theme): void {
  const exists = themes.value.some((t) => t.id === theme.id);
  themes.value = exists
    ? themes.value.map((t) => (t.id === theme.id ? theme : t))
    : [...themes.value, theme];
  touch();
}

export function removeTheme(id: string): void {
  themes.value = themes.value.filter((t) => t.id !== id);
  const next = { ...prefs.value };
  for (const key of ["theme.id", "theme.light", "theme.dark"] as const) {
    if (next[key] === id) next[key] = PREF_DEFAULTS[key];
  }
  prefs.value = next;
  touch();
}

/** Demo control: what the operating system currently reports, for follow-system (THM-6). */
export const osMode = signal<"dark" | "light">("dark");

/** The theme currently being edited as a draft (THM-9); null when no editor is open. */
export const draft = signal<Theme | null>(null);

/** The theme the frame paints: the draft while editing, else the pref or the OS pair. */
export const activeTheme = computed<Theme>(() => {
  if (draft.value !== null) return draft.value;
  const follow = prefs.value["theme.follow"] === true;
  const id = follow
    ? String(osMode.value === "dark" ? prefs.value["theme.dark"] : prefs.value["theme.light"])
    : String(prefs.value["theme.id"]);
  return themeById(id);
});

// ── navigation, search, deep links ─────────────────────────────────────────

export const activePage = signal<PageId>("appearance");
export const searchQuery = signal("");
/** SET-3: the row the frame scrolled to and flashes; `nonce` re-fires the same id. */
export const focusTarget = signal<{ readonly id: string; readonly nonce: number } | null>(null);

export function jumpTo(id: string, page: PageId): void {
  searchQuery.value = "";
  draft.value = null;
  activePage.value = page;
  focusTarget.value = { id, nonce: Date.now() };
}

// ── save status (FBK-1) ────────────────────────────────────────────────────

export type SaveStatus =
  | { readonly kind: "idle" }
  | { readonly kind: "saving" }
  | { readonly kind: "saved" }
  | { readonly kind: "failed" };

export const saveStatus = signal<SaveStatus>({ kind: "idle" });
/** Demo control: make every save fail so the retry path can be seen. */
export const failSaves = signal(false);

const SAVING_MS = 450;
const SAVED_MS = 1800;
let saveTimer: ReturnType<typeof setTimeout> | undefined;

/** Pages call this after any change. It simulates the patch round trip. */
export function touch(): void {
  clearTimeout(saveTimer);
  saveStatus.value = { kind: "saving" };
  saveTimer = setTimeout(() => {
    saveStatus.value = failSaves.value ? { kind: "failed" } : { kind: "saved" };
    if (!failSaves.value) {
      saveTimer = setTimeout(() => {
        saveStatus.value = { kind: "idle" };
      }, SAVED_MS);
    }
  }, SAVING_MS);
}

export function retrySave(): void {
  touch();
}

// ── toasts and confirmations ───────────────────────────────────────────────

export type ToastKind = "info" | "success" | "warning" | "error";
export interface Toast {
  readonly id: number;
  readonly kind: ToastKind;
  readonly title: string;
  readonly body?: string;
}

export const toasts = signal<readonly Toast[]>([]);
let toastId = 0;
const TOAST_MS = 5200;

export function pushToast(kind: ToastKind, title: string, body?: string): void {
  toastId += 1;
  const id = toastId;
  toasts.value = [...toasts.value, { id, kind, title, body }];
  setTimeout(() => dismissToast(id), TOAST_MS);
}

export function dismissToast(id: number): void {
  toasts.value = toasts.value.filter((t) => t.id !== id);
}

/** FBK-4: one confirmation dialog, rendered by the frame. */
export interface ConfirmRequest {
  readonly title: string;
  readonly body: string;
  /** What the action loses, one line each (FBK-3/4: name what is lost). */
  readonly lists?: readonly string[];
  readonly confirmLabel: string;
  readonly danger?: boolean;
  readonly onConfirm: () => void;
}

export const confirmRequest = signal<ConfirmRequest | null>(null);

// ── demo switches (toolbar) ────────────────────────────────────────────────

/** Whether the chosen terminal font is installed (TYP-4 banner). */
export const fontInstalled = signal(true);
export type PermissionState = "granted" | "denied" | "prompt";
/** The OS notification permission (NTF-3). */
export const notifPermission = signal<PermissionState>("granted");
export type PickerView = "list" | "cards";
export const pickerView = signal<PickerView>("list");
export type FrameWidth = "wide" | "narrow";
export const frameWidth = signal<FrameWidth>("wide");

/**
 * Demo control: `deck` is today's Settings chrome (DL-11); `reference` re-skins the same frame toward the
 * reference app's layout, spacing and type scale so the two can be compared by eye.
 */
export type Look = "deck" | "reference";
export const look = signal<Look>("deck");
