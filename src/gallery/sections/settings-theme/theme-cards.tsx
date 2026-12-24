import {
  CheckMark,
  onRadioKeys,
  systemRole,
  themeTag,
  type PickerViewProps,
} from "./theme-picker-common";
import type { Theme } from "./tokens";

const LINES = [
  { color: "green", width: "62%" },
  { color: "blue", width: "44%" },
  { color: "yellow", width: "54%" },
  { color: "magenta", width: "30%" },
] as const;

/** A tiny Deck window drawn with the theme's own stored tokens (inline: it shows ANOTHER theme). */
function MiniWindow({ theme }: { readonly theme: Theme }) {
  return (
    <span
      class="stm-appearance-mini"
      aria-hidden="true"
      style={{ background: theme.ui.bg, borderColor: theme.ui.hair }}
    >
      <span
        class="stm-appearance-mini__rail"
        style={{ background: theme.ui.sidebarBg, borderColor: theme.ui.sidebarSeam }}
      >
        <i style={{ background: theme.ui.tabActiveBg }} />
        <i style={{ background: theme.ui.textFaint }} />
        <i style={{ background: theme.ui.textFaint }} />
      </span>
      <span class="stm-appearance-mini__main">
        <span class="stm-appearance-mini__tab" style={{ background: theme.ui.chrome1 }}>
          <i style={{ background: theme.ui.textMuted }} />
          <i style={{ background: theme.ui.accent }} />
        </span>
        <span class="stm-appearance-mini__term" style={{ background: theme.terminal.background }}>
          {LINES.map((line) => (
            <i key={line.color} style={{ background: theme.ansi[line.color], width: line.width }} />
          ))}
          <i style={{ background: theme.terminal.cursor, width: "6px", height: "7px" }} />
        </span>
      </span>
    </span>
  );
}

export function ThemeCards({ groups, selected, disabled, onChoose }: PickerViewProps) {
  const all = groups.flatMap((g) => g.items);
  const tabbable = all.some((t) => t.id === selected) ? selected : all[0]?.id;
  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      aria-disabled={disabled}
      onKeyDown={disabled ? undefined : onRadioKeys}
    >
      {groups.map((group) => (
        <div key={group.label} role="presentation">
          <span class="stm-appearance-grouplabel">{group.label}</span>
          <div class="stm-appearance-grid" role="presentation">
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
                  title={role ?? themeTag(theme)}
                  disabled={disabled}
                  tabIndex={theme.id === tabbable ? 0 : -1}
                  class={`stm-appearance-card ${on ? "is-selected" : ""}`}
                  onClick={() => onChoose(theme.id)}
                >
                  <MiniWindow theme={theme} />
                  <span class="stm-appearance-card__name">
                    {theme.name}
                    {role !== null && <em>{role.replace("system ", "")}</em>}
                    {on && <CheckMark />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
