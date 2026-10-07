import { clampFontSize, FONT_SIZE_MAX, FONT_SIZE_MIN } from "../../settings/settings-schema";
import { type ControlsProps, FONTS } from "./settings-direction-controls";

// One row model for the variants that list every setting as a key → value row
// (Config, Palette). A row has exactly one interactive value (DL-5): adjust(±1)
// cycles a choice, flips a toggle or steps a number.
export type RowKind = "cycle" | "toggle" | "step";
export interface SettingRow {
  id: string;
  group: string;
  label: string;
  hint: string;
  kind: RowKind;
  display: string;
  canDec: boolean;
  canInc: boolean;
  adjust: (delta: 1 | -1) => void;
}

const MODES = ["light", "dark"] as const;
const POSITIONS = ["Left", "Top"] as const;
const SCROLLBACK = ["5,000 lines", "10,000 lines", "50,000 lines"] as const;

function cycleOf<T>(options: readonly T[], current: T, delta: number): T {
  const index = options.indexOf(current);
  return options[(index + delta + options.length) % options.length];
}

export function buildRows({ draft, update }: ControlsProps): SettingRow[] {
  const choice = (
    id: string,
    group: string,
    label: string,
    hint: string,
    options: readonly string[],
    current: string,
    set: (value: string) => void,
  ): SettingRow => ({
    id,
    group,
    label,
    hint,
    kind: "cycle",
    display: current.toLowerCase(),
    canDec: true,
    canInc: true,
    adjust: (delta) => set(cycleOf(options, current, delta)),
  });
  const toggle = (
    id: string,
    group: string,
    label: string,
    hint: string,
    current: boolean,
    set: (value: boolean) => void,
  ): SettingRow => ({
    id,
    group,
    label,
    hint,
    kind: "toggle",
    display: current ? "on" : "off",
    canDec: true,
    canInc: true,
    adjust: () => set(!current),
  });
  return [
    choice("mode", "appearance", "color mode", "Light or dark canvas", MODES, draft.mode, (mode) =>
      update({ mode }),
    ),
    choice("font", "appearance", "typeface", "Font used in terminals", FONTS, draft.font, (font) =>
      update({ font }),
    ),
    {
      id: "size",
      group: "appearance",
      label: "text size",
      hint: "Terminal text size in px",
      kind: "step",
      display: `${draft.size}px`,
      canDec: draft.size > FONT_SIZE_MIN,
      canInc: draft.size < FONT_SIZE_MAX,
      adjust: (delta) => update({ size: clampFontSize(draft.size + delta) }),
    },
    choice(
      "position",
      "workspace",
      "tab position",
      "Where your spaces sit",
      POSITIONS,
      draft.position,
      (position) => update({ position }),
    ),
    toggle("pane", "workspace", "pane headers", "A name above each terminal", draft.pane, (pane) =>
      update({ pane }),
    ),
    toggle(
      "status",
      "workspace",
      "status bar",
      "Branch and directory at a glance",
      draft.status,
      (status) => update({ status }),
    ),
    choice(
      "scrollback",
      "terminal",
      "scrollback",
      "History kept in each pane",
      SCROLLBACK,
      draft.scrollback,
      (scrollback) => update({ scrollback }),
    ),
    toggle(
      "notifications",
      "agents",
      "notifications",
      "Know when an agent needs you",
      draft.notifications,
      (notifications) => update({ notifications }),
    ),
  ];
}

export function RowValue({ row }: { row: SettingRow }) {
  if (row.kind === "step")
    return (
      <span class="gsr-step">
        <button
          type="button"
          aria-label={`Decrease ${row.label}`}
          disabled={!row.canDec}
          onClick={() => row.adjust(-1)}
        >
          −
        </button>
        <output aria-live="polite">{row.display}</output>
        <button
          type="button"
          aria-label={`Increase ${row.label}`}
          disabled={!row.canInc}
          onClick={() => row.adjust(1)}
        >
          +
        </button>
      </span>
    );
  return (
    <button
      type="button"
      class="gsr-pill"
      data-kind={row.kind}
      data-value={row.display}
      aria-label={`${row.label}: ${row.display}`}
      onClick={() => row.adjust(1)}
    >
      {row.display}
      {row.kind === "cycle" && <i aria-hidden="true">↹</i>}
    </button>
  );
}
