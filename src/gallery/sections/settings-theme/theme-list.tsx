import {
  CheckMark,
  onRadioKeys,
  systemRole,
  themeTag,
  type PickerViewProps,
} from "./theme-picker-common";
import type { Theme } from "./tokens";

const DOTS = ["red", "green", "yellow", "blue", "magenta", "cyan"] as const;

/** A chip painted with the theme's OWN stored colours (the only place another theme's colours appear). */
export function ThemeChip({ theme }: { readonly theme: Theme }) {
  return (
    <span
      class="stm-appearance-chip"
      aria-hidden="true"
      style={{ background: theme.terminal.background }}
    >
      <span class="stm-appearance-chip__band" style={{ background: theme.ui.chrome1 }} />
      <span class="stm-appearance-chip__aa" style={{ color: theme.terminal.foreground }}>
        Aa
      </span>
      <span class="stm-appearance-chip__dots">
        {DOTS.slice(0, 4).map((name) => (
          <i key={name} style={{ background: theme.ansi[name] }} />
        ))}
      </span>
    </span>
  );
}

export function ThemeList({ groups, selected, disabled, onChoose }: PickerViewProps) {
  const all = groups.flatMap((g) => g.items);
  const tabbable = all.some((t) => t.id === selected) ? selected : all[0]?.id;
  return (
    <div
      class="stm-appearance-list"
      role="radiogroup"
      aria-label="Theme"
      aria-disabled={disabled}
      onKeyDown={disabled ? undefined : onRadioKeys}
    >
      {groups.map((group) => (
        <div key={group.label} class="stm-appearance-list__group" role="presentation">
          <span class="stm-appearance-grouplabel">{group.label}</span>
          {group.items.map((theme) => {
            const on = theme.id === selected;
            const role = systemRole(theme);
            return (
              <button
                key={theme.id}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={`${theme.name}, ${themeTag(theme)}`}
                disabled={disabled}
                tabIndex={theme.id === tabbable ? 0 : -1}
                class={`stm-appearance-item ${on ? "is-selected" : ""}`}
                onClick={() => onChoose(theme.id)}
              >
                <ThemeChip theme={theme} />
                <span class="stm-appearance-item__name">{theme.name}</span>
                <span class="stm-appearance-item__tag">{role ?? themeTag(theme)}</span>
                {on && <CheckMark />}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
