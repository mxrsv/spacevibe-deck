import { signal } from "@preact/signals";
import { AREAS, SETTINGS, type AreaId, type Control, type MockSetting } from "./settings-data";
import {
  AGENT_CONFIGS,
  SHORTCUTS,
  type MockAgentConfig,
  type MockShortcut,
} from "./settings-setup-data";

/** Option B's local state. Module-level so the board shows Settings open and chords reach it. */

type Value = boolean | string | number;

const params = new URLSearchParams(window.location.search);
const areaParam = AREAS.find((area) => area.id === params.get("area"))?.id;
const agentParam = AGENT_CONFIGS.find((agent) => agent.id === params.get("agent"))?.id ?? null;

export const settingsOpen = signal(true);
export const areaId = signal<AreaId>(agentParam ? "agents" : (areaParam ?? "appearance"));
export const query = signal(params.get("q") ?? "");
export const agentOpen = signal<string | null>(agentParam);
export const saveState = signal<"saved" | "saving" | "failed">(
  params.get("save") === "failed" ? "failed" : "saved",
);

const SAVE_MS = 600;
let saveTimer: ReturnType<typeof setTimeout> | undefined;

export function commit(): void {
  saveState.value = "saving";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveState.value = "saved";
  }, SAVE_MS);
}

const values = signal<Readonly<Record<string, Value>>>({});

export function valueOf(setting: MockSetting): Value {
  return values.value[setting.key] ?? setting.control.value;
}

export function isChangedNow(setting: MockSetting): boolean {
  return valueOf(setting) !== setting.control.fallback;
}

export function setValue(setting: MockSetting, value: Value): void {
  values.value = { ...values.value, [setting.key]: value };
  commit();
}

export function resetRows(rows: readonly MockSetting[]): void {
  const next = { ...values.value };
  for (const row of rows) next[row.key] = row.control.fallback;
  values.value = next;
  commit();
}

export function showValue(control: Control, value: Value): string {
  if (control.kind === "switch") return value ? "On" : "Off";
  if (control.kind === "choice")
    return control.choices.find((choice) => choice.value === value)?.label ?? String(value);
  if (control.kind === "number")
    return `${typeof value === "number" ? value.toLocaleString("en-US") : value}${control.unit ?? ""}`;
  return String(value);
}

export const agents = signal<readonly MockAgentConfig[]>(AGENT_CONFIGS);

export function patchAgent(id: string, patch: Partial<MockAgentConfig>): void {
  agents.value = agents.value.map((agent) => (agent.id === id ? { ...agent, ...patch } : agent));
  commit();
}

export function removeAgent(id: string): void {
  agents.value = agents.value.filter((agent) => agent.id !== id);
  agentOpen.value = null;
  commit();
}

const chords = signal<Readonly<Record<string, readonly string[]>>>({});
export const recordingId = signal<string | null>(null);

export const keysOf = (shortcut: MockShortcut): readonly string[] =>
  chords.value[shortcut.id] ?? shortcut.keys;
export const defaultKeysOf = (shortcut: MockShortcut): readonly string[] =>
  shortcut.fallback ?? shortcut.keys;
export const isShortcutChanged = (shortcut: MockShortcut): boolean =>
  keysOf(shortcut).join() !== defaultKeysOf(shortcut).join();

export function conflictOf(shortcut: MockShortcut): MockShortcut | undefined {
  const keys = keysOf(shortcut).join();
  return keys === ""
    ? undefined
    : SHORTCUTS.find((other) => other.id !== shortcut.id && keysOf(other).join() === keys);
}

export function setChord(shortcut: MockShortcut, keys: readonly string[]): void {
  chords.value = { ...chords.value, [shortcut.id]: keys };
  commit();
}

/** The chord stays with `winner`; the other action goes back to its default, or unassigned. */
export function reassign(winner: MockShortcut, loser: MockShortcut): void {
  const fallback = defaultKeysOf(loser);
  const free = fallback.join() === keysOf(winner).join() ? [] : fallback;
  chords.value = { ...chords.value, [loser.id]: free };
  commit();
}

export function resetShortcuts(): void {
  chords.value = {};
  commit();
}

/** How many rows an area shows as changed. */
export function changedIn(area: AreaId): number {
  if (area === "shortcuts") return SHORTCUTS.filter(isShortcutChanged).length;
  return SETTINGS.filter((setting) => setting.area === area && isChangedNow(setting)).length;
}
