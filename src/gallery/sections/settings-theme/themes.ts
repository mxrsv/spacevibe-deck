import { deriveChromeColors } from "../../../lib/derive-colors";
import { mixHex, type AnsiName, type Theme, type ThemeType } from "./tokens";

/*
 * Built-in themes for the mock. Each is authored once from a handful of seed
 * colours and frozen as literals (spec THM-1: stored, not derived at run time).
 * The set itself is an open decision (spec, open decision 1); these six exist
 * so the picker, the follow-system pair and the token editor have real data.
 */

interface Seed {
  readonly id: string;
  readonly name: string;
  readonly author: string;
  readonly type: ThemeType;
  readonly builtIn: boolean;
  readonly basedOn?: string;
  readonly bg: string;
  readonly fg: string;
  readonly accent: string;
  readonly red: string;
  readonly green: string;
  readonly yellow: string;
  readonly magenta: string;
  readonly cyan: string;
}

function alphaHex(rgba: string): string {
  const m = /rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/.exec(rgba);
  if (m === null) return rgba;
  const part = (n: number): string => Math.round(n).toString(16).padStart(2, "0");
  return `#${part(+m[1])}${part(+m[2])}${part(+m[3])}${part(+m[4] * 255)}`;
}

function author(seed: Seed): Theme {
  const dark = seed.type === "dark";
  const c = deriveChromeColors(seed.bg, seed.fg);
  const toward = dark ? "#ffffff" : "#000000";
  const bright = (hex: string): string => mixHex(hex, toward, dark ? 0.22 : 0.18);
  const selection = mixHex(seed.bg, seed.accent, 0.3);
  const ansi: Record<AnsiName, string> = {
    black: dark ? mixHex(seed.bg, seed.fg, 0.16) : seed.fg,
    red: seed.red,
    green: seed.green,
    yellow: seed.yellow,
    blue: seed.accent,
    magenta: seed.magenta,
    cyan: seed.cyan,
    white: dark ? mixHex(seed.fg, seed.bg, 0.15) : mixHex(seed.bg, seed.fg, 0.2),
    brightBlack: mixHex(seed.bg, seed.fg, dark ? 0.38 : 0.55),
    brightRed: bright(seed.red),
    brightGreen: bright(seed.green),
    brightYellow: bright(seed.yellow),
    brightBlue: bright(seed.accent),
    brightMagenta: bright(seed.magenta),
    brightCyan: bright(seed.cyan),
    brightWhite: dark ? "#ffffff" : mixHex(seed.fg, "#000000", 0.3),
  };
  return {
    id: seed.id,
    name: seed.name,
    author: seed.author,
    type: seed.type,
    builtIn: seed.builtIn,
    basedOn: seed.basedOn,
    ui: {
      bg: seed.bg,
      sidebarBg: c.sidebarBg,
      sidebarSeam: c.sidebarSeam,
      chrome1: c.chrome1,
      chrome2: c.chrome2,
      tabActiveBg: c.tabActiveBg,
      inputBg: c.inputBg,
      stateHoverBg: alphaHex(c.stateHoverBg),
      hair: alphaHex(c.hair),
      hairStrong: alphaHex(c.hairStrong),
      seamRecessed: alphaHex(c.seamRecessed),
      seamDivider: alphaHex(c.seamDivider),
      seamSplit: alphaHex(c.seamSplit),
      seamRaised: alphaHex(c.seamRaised),
      textPrimary: c.textPrimary,
      textMuted: c.textMuted,
      textFaint: c.textFaint,
      accent: seed.accent,
      red: seed.red,
      green: seed.green,
      yellow: seed.yellow,
      magenta: seed.magenta,
      cyan: seed.cyan,
    },
    terminal: {
      background: seed.bg,
      foreground: seed.fg,
      cursor: seed.accent,
      cursorAccent: seed.bg,
      selection,
    },
    ansi,
    editor: {
      background: seed.bg,
      foreground: seed.fg,
      gutter: mixHex(seed.bg, seed.fg, 0.35),
      activeLine: mixHex(seed.bg, seed.fg, 0.06),
      selection,
      addition: seed.green,
      deletion: seed.red,
      modified: seed.yellow,
    },
    syntax: {
      comment: mixHex(seed.bg, seed.fg, 0.5),
      keyword: seed.magenta,
      string: seed.green,
      number: seed.yellow,
      function: seed.accent,
      type: seed.cyan,
      constant: seed.red,
    },
  };
}

const GRAPHITE: Seed = {
  id: "graphite",
  name: "Graphite",
  author: "Deck",
  type: "dark",
  builtIn: true,
  bg: "#101114",
  fg: "#e6e7ea",
  accent: "#7aa7ff",
  red: "#ff7a85",
  green: "#8fd694",
  yellow: "#e9c46a",
  magenta: "#c39bff",
  cyan: "#6fd3e0",
};
const PAPER: Seed = {
  id: "paper",
  name: "Paper",
  author: "Deck",
  type: "light",
  builtIn: true,
  bg: "#f7f5f0",
  fg: "#26272b",
  accent: "#2d6bd6",
  red: "#c93a46",
  green: "#2f8a4a",
  yellow: "#a8730c",
  magenta: "#8a4fc7",
  cyan: "#137f93",
};
const INK: Seed = {
  id: "ink",
  name: "Ink",
  author: "Deck",
  type: "dark",
  builtIn: true,
  bg: "#0a1322",
  fg: "#d6e0f2",
  accent: "#58b2ff",
  red: "#ff7b8f",
  green: "#6fdcb0",
  yellow: "#f0c674",
  magenta: "#b39bff",
  cyan: "#57d6ee",
};
const MOSS: Seed = {
  id: "moss",
  name: "Moss",
  author: "Deck",
  type: "dark",
  builtIn: true,
  bg: "#0d1511",
  fg: "#d8e5dc",
  accent: "#6fd19a",
  red: "#f27d72",
  green: "#8fe39a",
  yellow: "#e8cf73",
  magenta: "#c59be0",
  cyan: "#6ed3c2",
};
const DUNE: Seed = {
  id: "dune",
  name: "Dune",
  author: "Deck",
  type: "light",
  builtIn: true,
  bg: "#f2ead9",
  fg: "#3b3027",
  accent: "#b4531f",
  red: "#b83a2e",
  green: "#5b7d2a",
  yellow: "#9a6a00",
  magenta: "#8c4a8f",
  cyan: "#2c7a78",
};
const SIGNAL: Seed = {
  id: "signal",
  name: "Signal",
  author: "Deck",
  type: "dark",
  builtIn: true,
  bg: "#000000",
  fg: "#ffffff",
  accent: "#ffd400",
  red: "#ff5c5c",
  green: "#47ff7a",
  yellow: "#ffe14d",
  magenta: "#ff7bff",
  cyan: "#4de8ff",
};
/** An imported theme, so the Custom group has a row on first paint. */
const NOCTURNE: Seed = {
  ...INK,
  id: "nocturne",
  name: "Nocturne",
  author: "ana",
  builtIn: false,
  basedOn: "ink",
  accent: "#b28dff",
  cyan: "#8fe0ff",
};

export const BUILT_IN_THEMES: readonly Theme[] = [GRAPHITE, PAPER, INK, MOSS, DUNE, SIGNAL].map(
  author,
);
export const SEED_CUSTOM_THEMES: readonly Theme[] = [author(NOCTURNE)];

export const DEFAULT_DARK_ID = "graphite";
export const DEFAULT_LIGHT_ID = "paper";

let copyCounter = 0;
/** A custom, editable copy of any theme (spec THM-9: built-ins are read-only). */
export function duplicateTheme(source: Theme): Theme {
  copyCounter += 1;
  return {
    ...source,
    id: `${source.id}-copy-${copyCounter}`,
    name: `${source.name} copy`,
    author: "you",
    builtIn: false,
    basedOn: source.basedOn ?? source.id,
  };
}
