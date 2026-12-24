import type { ComponentChildren } from "preact";
import { ThemeCards } from "./theme-cards";
import { ThemeList } from "./theme-list";
import { groupThemes } from "./theme-picker-common";
import { pickerView, pref, setPref, themes } from "./state";
import "./page-appearance.css";

/** THM-5: one picker, two candidates (list | cards), switched by the demo toolbar. */
export function ThemePicker({ children }: { readonly children?: ComponentChildren }) {
  const following = pref("theme.follow") === true;
  const selected = following ? null : String(pref("theme.id"));
  const groups = groupThemes(themes.value);
  const choose = (id: string): void => {
    if (!following) setPref("theme.id", id);
  };
  const View = pickerView.value === "cards" ? ThemeCards : ThemeList;
  return (
    <div class={`stm-appearance-picker ${following ? "is-following" : ""}`}>
      <View groups={groups} selected={selected} disabled={following} onChoose={choose} />
      {following && <p class="stm-appearance-note">Following the system. Pick the pair below.</p>}
      {children}
    </div>
  );
}
