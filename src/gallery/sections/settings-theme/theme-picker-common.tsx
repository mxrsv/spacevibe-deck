import { Check } from "@phosphor-icons/react";
import { DeckIcon, ROW_ICON } from "../../../ui/controls/deck-icon";
import { pref } from "./state";
import type { Theme } from "./tokens";

export interface ThemeGroup {
  readonly label: string;
  readonly items: readonly Theme[];
}

export function groupThemes(all: readonly Theme[]): readonly ThemeGroup[] {
  return [
    { label: "Light", items: all.filter((t) => t.builtIn && t.type === "light") },
    { label: "Dark", items: all.filter((t) => t.builtIn && t.type === "dark") },
    { label: "Custom", items: all.filter((t) => !t.builtIn) },
  ].filter((g) => g.items.length > 0);
}

export function themeTag(theme: Theme): string {
  return theme.builtIn ? "built-in" : theme.author;
}

/** Which OS mode a theme serves while follow-system is on (null when neither). */
export function systemRole(theme: Theme): string | null {
  if (pref("theme.follow") !== true) return null;
  const dark = pref("theme.dark") === theme.id;
  const light = pref("theme.light") === theme.id;
  if (dark && light) return "system light + dark";
  if (dark) return "system dark";
  return light ? "system light" : null;
}

export function CheckMark() {
  return <DeckIcon icon={Check} size={ROW_ICON} />;
}

/** Arrow keys move focus and select inside a radiogroup (roving tabindex). */
export function onRadioKeys(event: KeyboardEvent): void {
  const keys = ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Home", "End"];
  if (!keys.includes(event.key)) return;
  const root = event.currentTarget as HTMLElement;
  const radios = [...root.querySelectorAll<HTMLElement>('[role="radio"]')];
  const at = radios.indexOf(document.activeElement as HTMLElement);
  if (at < 0) return;
  event.preventDefault();
  const forward = event.key === "ArrowDown" || event.key === "ArrowRight";
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? radios.length - 1
        : (at + (forward ? 1 : -1) + radios.length) % radios.length;
  radios[next].focus();
  radios[next].click();
}

export interface PickerViewProps {
  readonly groups: readonly ThemeGroup[];
  readonly selected: string | null;
  readonly disabled: boolean;
  readonly onChoose: (id: string) => void;
}
