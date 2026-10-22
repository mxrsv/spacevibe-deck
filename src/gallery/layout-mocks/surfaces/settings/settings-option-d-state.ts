import { signal } from "@preact/signals";
import {
  AREAS,
  SETTINGS,
  isChanged,
  type AreaId,
  type MockSetting,
  type ShellRegion,
} from "./settings-data";
import { AGENT_CONFIGS, HEALTH, SHORTCUTS } from "./settings-setup-data";

/** Option D: the shell is the menu. Module-level state so the board shows it open. */

export type SettingValue = boolean | string | number;
export type SaveStatus = "saved" | "saving" | "failed";

export type View =
  | { readonly page: "root" }
  | { readonly page: "region"; readonly region: ShellRegion }
  | { readonly page: "area"; readonly area: AreaId }
  | { readonly page: "agent"; readonly id: string };

/** Regions that have a mark on screen, in reading order. */
export const REGIONS: readonly { readonly id: ShellRegion; readonly label: string }[] = [
  { id: "rail", label: "Rail" },
  { id: "terminal", label: "Terminal" },
  { id: "status-bar", label: "Status bar" },
  { id: "browser", label: "Browser" },
];

export function regionLabel(region: ShellRegion): string {
  return REGIONS.find((item) => item.id === region)?.label ?? region;
}

/** Areas with no place on screen. */
export const OFF_SCREEN: readonly AreaId[] = [
  "links-editor",
  "agents",
  "shortcuts",
  "notifications",
  "about",
  "privacy",
  "reset",
];

/** The region an on-screen area's rows mostly live in, for `area=` deep links. */
const AREA_REGION: Readonly<Partial<Record<AreaId, ShellRegion>>> = {
  appearance: "rail",
  terminal: "terminal",
  browser: "browser",
};

function initialView(): View {
  const params = new URLSearchParams(window.location.search);
  const agent = params.get("agent");
  if (agent && AGENT_CONFIGS.some((item) => item.id === agent)) return { page: "agent", id: agent };
  const region = params.get("region");
  if (REGIONS.some((item) => item.id === region)) {
    return { page: "region", region: region as ShellRegion };
  }
  const area = params.get("area") as AreaId | null;
  if (area && AREAS.some((item) => item.id === area)) {
    const mapped = AREA_REGION[area];
    return mapped ? { page: "region", region: mapped } : { page: "area", area };
  }
  return { page: "root" };
}

export const settingsOpen = signal(true);
export const view = signal<View>(initialView());
export const query = signal(new URLSearchParams(window.location.search).get("q") ?? "");
export const save = signal<SaveStatus>("saved");
/** A region the pointer or a search hit points at, drawn stronger on the shell. */
export const hoverRegion = signal<ShellRegion | null>(null);

const initialValues = (): Record<string, SettingValue> =>
  Object.fromEntries(SETTINGS.map((item) => [item.key, item.control.value]));

export const values = signal<Record<string, SettingValue>>(initialValues());

export function valueOf(setting: MockSetting): SettingValue {
  return values.value[setting.key] ?? setting.control.value;
}

/** The setting as the user has it now, for `isChanged` and the live preview. */
export function current(setting: MockSetting): MockSetting {
  return { ...setting, control: { ...setting.control, value: valueOf(setting) } } as MockSetting;
}

export function changed(setting: MockSetting): boolean {
  return isChanged(current(setting));
}

export function setting(key: string): MockSetting {
  const found = SETTINGS.find((item) => item.key === key);
  if (!found) throw new Error(`Unknown setting: ${key}`);
  return found;
}

export function num(key: string): number {
  return Number(valueOf(setting(key)));
}

export function str(key: string): string {
  return String(valueOf(setting(key)));
}

export function flag(key: string): boolean {
  return valueOf(setting(key)) === true;
}

let saveTimer: ReturnType<typeof setTimeout> | undefined;

function settle(ok: boolean) {
  save.value = "saving";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    save.value = ok ? "saved" : "failed";
  }, 450);
}

/** A home URL without a scheme cannot be written: the demo's one failing save. */
export function commit(item: MockSetting, next: SettingValue) {
  values.value = { ...values.value, [item.key]: next };
  settle(!(item.key === "browserHomeUrl" && !/^https?:\/\//.test(String(next))));
}

export function retrySave() {
  settle(true);
}

export function resetOne(item: MockSetting) {
  commit(item, item.control.fallback);
}

export function resetMany(items: readonly MockSetting[]) {
  const next = { ...values.value };
  for (const item of items) next[item.key] = item.control.fallback;
  values.value = next;
  settle(true);
}

export function rowsOf(region: ShellRegion): readonly MockSetting[] {
  return SETTINGS.filter((item) => item.region === region);
}

export function rowsOfArea(area: AreaId): readonly MockSetting[] {
  return SETTINGS.filter((item) => item.area === area);
}

export function regionsOfRow(item: MockSetting): readonly ShellRegion[] {
  return item.region ? [item.region] : [];
}

export function go(next: View) {
  view.value = next;
}

/** The region the current page is about, so the shell outlines it. */
export function activeRegion(): ShellRegion | null {
  const page = view.value;
  return page.page === "region" ? page.region : null;
}

/** Short word beside an off-screen area when the setup has a problem there. */
export const AREA_FLAG: Readonly<Partial<Record<AreaId, string>>> = {
  notifications: "Blocked",
  shortcuts: "Conflict",
  agents: "2 to fix",
  about: "Update",
};

export function areaProblems(area: AreaId): number {
  return HEALTH.filter((item) => item.area === area).length;
}

export function areaSummary(area: AreaId): string {
  if (area === "agents") return `${AGENT_CONFIGS.length} agents`;
  if (area === "shortcuts") return `${SHORTCUTS.length} actions`;
  if (area === "notifications") return `${rowsOfArea("notifications").length} rules`;
  return "";
}
