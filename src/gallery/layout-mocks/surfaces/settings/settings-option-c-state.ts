import { computed, signal } from "@preact/signals";
import { AREAS, SETTINGS, type AreaId, type MockSetting } from "./settings-data";
import {
  AGENT_CONFIGS,
  HEALTH,
  NOTIFICATION_PERMISSION,
  SHORTCUTS,
  type HealthIssue,
  type MockAgentConfig,
  type MockShortcut,
} from "./settings-setup-data";

/** Option C's local state: nothing here touches the real settings store. */

export type Value = string | number | boolean;

export type Route =
  | { readonly page: "overview" }
  | { readonly page: "changed" }
  | {
      readonly page: "area";
      readonly area: AreaId;
      readonly agent?: string;
      readonly highlight?: string;
    };

const params = new URLSearchParams(window.location.search);

function initialRoute(): Route {
  const area = params.get("area");
  if (area && AREAS.some((item) => item.id === area)) {
    return {
      page: "area",
      area: area as AreaId,
      agent: params.get("agent") ?? undefined,
      highlight: params.get("row") ?? undefined,
    };
  }
  return params.get("view") === "changed" ? { page: "changed" } : { page: "overview" };
}

/** Whether Settings is open; the board shows it open, the rail button and ⌘, toggle it. */
export const settingsOpen = signal(true);
export const route = signal<Route>(initialRoute());
export const query = signal(params.get("q") ?? "");

export const values = signal<Readonly<Record<string, Value>>>(
  Object.fromEntries(SETTINGS.map((setting) => [setting.key, setting.control.value])),
);
export const agents = signal<readonly MockAgentConfig[]>(AGENT_CONFIGS);
export const shortcuts = signal<readonly MockShortcut[]>(SHORTCUTS);
export const notificationPermission = signal<"granted" | "denied" | "not-asked">(
  NOTIFICATION_PERMISSION,
);
export const updateState = signal<"ready" | "restarting" | "done">("ready");

export function go(next: Route): void {
  route.value = next;
  query.value = "";
}

export function valueOf(setting: MockSetting): Value {
  return values.value[setting.key] ?? setting.control.value;
}

export function isChangedNow(setting: MockSetting): boolean {
  return valueOf(setting) !== setting.control.fallback;
}

export function chordText(keys: readonly string[]): string {
  return keys.length === 0 ? "Unassigned" : keys.join("");
}

export function shortcutChanged(shortcut: MockShortcut): boolean {
  return (
    shortcut.fallback !== undefined && chordText(shortcut.keys) !== chordText(shortcut.fallback)
  );
}

export function conflictOf(shortcut: MockShortcut): MockShortcut | undefined {
  if (shortcut.keys.length === 0) return undefined;
  const chord = chordText(shortcut.keys);
  return shortcuts.value.find(
    (other) => other.id !== shortcut.id && chordText(other.keys) === chord,
  );
}

/** Save status (FBK-1): every edit passes through `commit`. */
export type SaveState =
  | { readonly status: "saved" }
  | { readonly status: "saving" }
  | { readonly status: "failed"; readonly retry: () => void };

export const save = signal<SaveState>(
  params.get("save") === "failed" ? { status: "failed", retry: settle } : { status: "saved" },
);

let timer: ReturnType<typeof setTimeout> | undefined;

function settle(): void {
  save.value = { status: "saving" };
  clearTimeout(timer);
  timer = setTimeout(() => {
    save.value = { status: "saved" };
  }, 450);
}

/** Any edit lands here: it shows Saving, then Saved. */
export function touch(): void {
  settle();
}

const URL_KEY = "browserHomeUrl";

export function setValue(setting: MockSetting, next: Value): void {
  values.value = { ...values.value, [setting.key]: next };
  if (setting.key === URL_KEY && !/^https?:\/\/\S+$/.test(String(next))) {
    clearTimeout(timer);
    save.value = {
      status: "failed",
      retry: () => setValue(setting, valueOf(setting)),
    };
    return;
  }
  touch();
}

export function resetSetting(setting: MockSetting): void {
  setValue(setting, setting.control.fallback);
}

export function patchAgent(id: string, patch: Partial<MockAgentConfig>): void {
  agents.value = agents.value.map((agent) => (agent.id === id ? { ...agent, ...patch } : agent));
  touch();
}

/** Gives `id` the chord; whoever held it falls back to its default, else goes unassigned. */
export function assignChord(id: string, keys: readonly string[]): void {
  const chord = chordText(keys);
  shortcuts.value = shortcuts.value.map((shortcut) => {
    if (shortcut.id === id) return { ...shortcut, keys };
    if (chordText(shortcut.keys) === chord) return { ...shortcut, keys: shortcut.fallback ?? [] };
    return shortcut;
  });
  touch();
}

export function resetShortcut(shortcut: MockShortcut): void {
  if (shortcut.fallback) assignChord(shortcut.id, shortcut.fallback);
}

export interface ChangedItem {
  readonly kind: "setting" | "shortcut";
  readonly id: string;
  readonly area: AreaId;
  readonly label: string;
  readonly from: string;
  readonly to: string;
}

export function formatValue(setting: MockSetting, value: Value): string {
  const control = setting.control;
  if (control.kind === "switch") return value ? "On" : "Off";
  if (control.kind === "choice") {
    return control.choices.find((choice) => choice.value === value)?.label ?? String(value);
  }
  if (control.kind === "number") {
    const text = Number(value).toLocaleString("en-US");
    return control.unit ? `${text}${control.unit}` : text;
  }
  return String(value);
}

export const changedItems = computed<readonly ChangedItem[]>(() => [
  ...SETTINGS.filter(isChangedNow).map((setting): ChangedItem => ({
    kind: "setting",
    id: setting.key,
    area: setting.area,
    label: setting.label,
    from: formatValue(setting, setting.control.fallback),
    to: formatValue(setting, valueOf(setting)),
  })),
  ...shortcuts.value.filter(shortcutChanged).map((shortcut): ChangedItem => ({
    kind: "shortcut",
    id: shortcut.id,
    area: "shortcuts",
    label: shortcut.label,
    from: chordText(shortcut.fallback ?? []),
    to: chordText(shortcut.keys),
  })),
]);

export function resetItem(item: ChangedItem): void {
  if (item.kind === "setting") {
    const setting = SETTINGS.find((candidate) => candidate.key === item.id);
    if (setting) resetSetting(setting);
    return;
  }
  const shortcut = shortcuts.value.find((candidate) => candidate.id === item.id);
  if (shortcut) resetShortcut(shortcut);
}

export function resetItems(items: readonly ChangedItem[]): void {
  for (const item of items) resetItem(item);
}

export function changedIn(area: AreaId): readonly ChangedItem[] {
  return changedItems.value.filter((item) => item.area === area);
}

export interface LiveIssue extends HealthIssue {
  readonly open: boolean;
}

function isOpen(id: string): boolean {
  switch (id) {
    case "notifications-blocked":
      return notificationPermission.value === "denied";
    case "shortcut-conflict":
      return shortcuts.value.some((shortcut) => conflictOf(shortcut));
    case "opencode-signals":
      return agents.value.some((agent) => agent.id === "opencode" && agent.signalsOn === false);
    case "update":
      return updateState.value !== "done";
    case "droid-missing":
      return agents.value.some((agent) => agent.id === "droid" && !agent.installed);
    default:
      return false;
  }
}

export const issues = computed<readonly LiveIssue[]>(() =>
  HEALTH.map((issue) => ({ ...issue, open: isOpen(issue.id) })),
);

/** Runs a health issue's one action; the issue closes when the state it reads changes. */
export function runIssue(issue: HealthIssue): void {
  switch (issue.id) {
    case "notifications-blocked":
      // Stands in for the user allowing Deck in System Settings.
      notificationPermission.value = "granted";
      break;
    case "shortcut-conflict":
      go({
        page: "area",
        area: "shortcuts",
        highlight: shortcuts.value.find((shortcut) => conflictOf(shortcut))?.id,
      });
      break;
    case "opencode-signals":
      patchAgent("opencode", { signalsOn: true });
      break;
    case "update":
      updateState.value = "restarting";
      setTimeout(() => {
        updateState.value = "done";
      }, 900);
      break;
    case "droid-missing":
      patchAgent("droid", { installed: true, version: "0.7.1" });
      break;
  }
}

/** Ready agents are installed and enabled. */
export type AgentStatus = "ready" | "missing" | "disabled";

export function agentStatus(agent: MockAgentConfig): AgentStatus {
  if (!agent.installed) return "missing";
  return agent.enabled ? "ready" : "disabled";
}

export const SOURCE_LABEL = {
  hooks: "Hooks",
  plugin: "Plugin",
  inferred: "Inferred",
} as const;
