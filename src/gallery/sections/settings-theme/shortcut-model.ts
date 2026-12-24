import { signal } from "@preact/signals";
import { confirmRequest, pushToast } from "./state";

/*
 * Shortcut keymap for the mock (FBK-2). Local state: nothing is persisted.
 * Chords are spelled ⌃⌥⇧⌘ + key, so string equality finds conflicts.
 */

export interface ShortcutAction {
  readonly id: string;
  readonly label: string;
  readonly chord: string;
}

export const ACTIONS: readonly ShortcutAction[] = [
  { id: "newTab", label: "New tab", chord: "⌘T" },
  { id: "closePane", label: "Close pane", chord: "⌘W" },
  { id: "splitRight", label: "Split right", chord: "⌘D" },
  { id: "splitDown", label: "Split down", chord: "⇧⌘D" },
  { id: "nextTab", label: "Next tab", chord: "⌃Tab" },
  { id: "find", label: "Find", chord: "⌘F" },
  { id: "sidebar", label: "Toggle sidebar", chord: "⌘B" },
  { id: "settings", label: "Open settings", chord: "⌘," },
  { id: "zoomIn", label: "Zoom in", chord: "⌘=" },
  { id: "clear", label: "Clear buffer", chord: "⌘K" },
];

/** Chords the running shell needs; refused with the reason. */
const TERMINAL_RESERVED: Readonly<Record<string, string>> = {
  "⌃C": "Ctrl+C interrupts the running process, so terminals need it.",
  "⌃D": "Ctrl+D ends input and closes the shell, so terminals need it.",
  "⌃Z": "Ctrl+Z suspends the running process, so terminals need it.",
  "⌃L": "Ctrl+L clears the screen in most shells, so terminals need it.",
  "⌃R": "Ctrl+R searches shell history, so terminals need it.",
};

/** Chords macOS takes first; saved with a warning. */
const OS_RESERVED: ReadonlySet<string> = new Set(["⌘Q", "⌘H", "⌘Space", "⌘Tab"]);

export const bindings = signal<Readonly<Record<string, string>>>(
  Object.fromEntries(ACTIONS.map((a) => [a.id, a.chord])),
);
/** Rows whose chord macOS also uses. */
export const osWarned = signal<ReadonlySet<string>>(new Set());
/** The action being recorded, or null. */
export const armedId = signal<string | null>(null);
export interface Note {
  readonly kind: "hint" | "error" | "info";
  readonly text: string;
}
export const HINT: Note = { kind: "hint", text: "Esc cancels · Backspace unbinds" };
export const note = signal<Note>(HINT);

const KEY_GLYPHS: Readonly<Record<string, string>> = {
  Tab: "Tab",
  Space: "Space",
  Enter: "⏎",
  Minus: "-",
  Equal: "=",
  Comma: ",",
  Period: ".",
  Slash: "/",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Backquote: "`",
  BracketLeft: "[",
  BracketRight: "]",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
};

export function formatChord(e: KeyboardEvent): string {
  const mods = `${e.ctrlKey ? "⌃" : ""}${e.altKey ? "⌥" : ""}${e.shiftKey ? "⇧" : ""}${e.metaKey ? "⌘" : ""}`;
  const c = e.code;
  const key = c.startsWith("Key")
    ? c.slice(3)
    : c.startsWith("Digit")
      ? c.slice(5)
      : (KEY_GLYPHS[c] ?? (e.key.length === 1 ? e.key.toUpperCase() : e.key));
  return `${mods}${key}`;
}

export const labelOf = (id: string): string => ACTIONS.find((a) => a.id === id)?.label ?? id;
export const isChangedAction = (id: string): boolean =>
  bindings.value[id] !== ACTIONS.find((a) => a.id === id)?.chord;
export const changedActions = (): readonly ShortcutAction[] =>
  ACTIONS.filter((a) => isChangedAction(a.id));

function assign(id: string, chord: string, clear: readonly string[] = []): void {
  const next = { ...bindings.value, [id]: chord };
  for (const other of clear) next[other] = "";
  bindings.value = next;
  const warned = new Set(osWarned.value);
  for (const gone of [id, ...clear]) warned.delete(gone);
  osWarned.value = warned;
}

export function resetAction(id: string): void {
  assign(id, ACTIONS.find((a) => a.id === id)?.chord ?? "");
}

export function resetAll(): void {
  bindings.value = Object.fromEntries(ACTIONS.map((a) => [a.id, a.chord]));
  osWarned.value = new Set();
  note.value = { kind: "info", text: "Shortcuts are back to defaults." };
}

/** Apply a recorded (or simulated) chord to an action. "" unbinds. Stays armed on refusal. */
export function attempt(id: string, chord: string): void {
  if (chord === "") {
    assign(id, "");
    armedId.value = null;
    note.value = { kind: "info", text: `${labelOf(id)} is unassigned.` };
    return;
  }
  const refusal = TERMINAL_RESERVED[chord];
  if (refusal !== undefined) {
    note.value = { kind: "error", text: refusal };
    return;
  }
  const other = ACTIONS.find((a) => a.id !== id && bindings.value[a.id] === chord);
  if (other !== undefined) {
    armedId.value = null;
    confirmRequest.value = {
      title: "Shortcut already in use",
      body: `${chord} is bound to ${other.label}. Reassign it to ${labelOf(id)}?`,
      confirmLabel: "Reassign",
      onConfirm: () => {
        assign(id, chord, [other.id]);
        note.value = { kind: "info", text: `${other.label} is now unassigned.` };
      },
    };
    return;
  }
  assign(id, chord);
  armedId.value = null;
  note.value = { kind: "info", text: `${labelOf(id)} is ${chord}.` };
  if (OS_RESERVED.has(chord)) {
    osWarned.value = new Set([...osWarned.value, id]);
    pushToast("warning", `${chord} is also used by macOS`, "It may not reach Deck.");
  }
}

export function arm(id: string): void {
  armedId.value = id;
  note.value = HINT;
}

export function disarm(): void {
  armedId.value = null;
  note.value = HINT;
}
