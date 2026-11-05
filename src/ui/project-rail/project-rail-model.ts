/**
 * Pure helpers of the project-first rail's markup: what a row says in words, how a project
 * is initialled, and which host callback a row's press raises.
 */
import { stateWord } from "../agent-rail-card-model";
import type { RailItem, RailStatus } from "../rail-view-model";

/**
 * DL-27.2: the mark is the fast read and never the only read, so every state also has a
 * word. `needs-input` says "needs you" as the shipped rail's `asked` does.
 */
const STATUS_WORD: Readonly<Record<RailStatus, string>> = {
  failed: "failed",
  "needs-input": "needs you",
  unread: "unread",
  ended: "ended",
  working: "working",
  done: "done",
  idle: "idle",
};

/** The states whose mark is drawn hollow when Deck inferred them (`AgentStateMark`). */
const INFERRABLE: ReadonlySet<RailStatus> = new Set(["needs-input", "unread", "done"]);

/**
 * `STATUS_WORD` plus what changes the meaning (DL-27.3): an inferred state is Deck's
 * reading of output timing, not the CLI's word, and a contract-layer detail says what an
 * agent that needs the user is waiting on.
 */
export function statusLabel(item: Pick<RailItem, "status" | "confidence" | "entry">): string {
  const word = STATUS_WORD[item.status];
  const detail = item.entry.kind === "agent" ? item.entry.detail : null;
  if (item.status === "needs-input" && typeof detail === "string" && detail !== "") {
    return `${word} — ${detail}`;
  }
  return item.confidence === "inferred" && INFERRABLE.has(item.status)
    ? `${word} (inferred)`
    : word;
}

/** The three states whose meta line is a status message rather than the branch (MPR-3). */
export interface RowStatusLine {
  /** `need` is a question, `fail` a failure (drawn in fail ink), `done` a finished run nobody opened. */
  readonly tone: "need" | "fail" | "done";
  readonly text: string;
}

/**
 * The line under a live row's title when the row needs the user, failed, or finished unread
 * (`rail.js` `message()`); every other row shows its branch instead. Only what the app already
 * knows speaks:
 * - needs you and failed print the agent's newest turn (`entry.message`), unless the first line
 *   already prints it as the title; then they print `stateWord`, which is the contract detail
 *   ("Permission prompt") for a question and "Needs you" or "Failed" otherwise;
 * - finished prints the fixed word "Finished", as the mock does.
 * A shell row has no agent and so no status line.
 */
export function rowStatusLine(
  item: Pick<RailItem, "status" | "title" | "entry">,
): RowStatusLine | null {
  const { entry, status, title } = item;
  if (entry.kind !== "agent") return null;
  if (status === "unread") return { tone: "done", text: "Finished" };
  if (status !== "needs-input" && status !== "failed") return null;
  const said = entry.message.trim();
  const text = said !== "" && title !== entry.sentence ? said : stateWord(entry);
  return { tone: status === "failed" ? "fail" : "need", text };
}

/** Up to two initials of the project's name: `spacevibe-deck` is `SD`, `notes` is `N`. */
export function projectInitials(name: string): string {
  const words = name
    .split(/[^\p{L}\p{N}\p{Extended_Pictographic}]+/u)
    .filter((word) => word !== "");
  const first = firstGrapheme(words[0] ?? "");
  // RCP-4: a wide first grapheme (CJK, emoji) fills the 24 box alone; two would not fit.
  if (isWideGlyph(first)) return first;
  const initials = words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
  return initials === "" ? "?" : initials;
}

/** True for a grapheme drawn about two Latin letters wide: CJK, kana, Hangul and emoji. */
export function isWideGlyph(text: string): boolean {
  return /^(\p{Extended_Pictographic}|\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Hangul})/u.test(
    text,
  );
}

function firstGrapheme(text: string): string {
  const segment = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text);
  return segment[Symbol.iterator]().next().value?.segment ?? "";
}

/** The two host callbacks a row can raise: the ones the shipped rail's rows call. */
export interface RailSelection {
  readonly onFocusPane: (tabIndex: number, paneId: number) => void;
  readonly onSelectTab: (tabIndex: number) => void;
}

/**
 * Select a row exactly as the shipped one does (`CardAgentRow`, `CardShellRow`): an agent
 * row focuses its pane, a shell-only row selects its tab.
 */
export function selectRailItem(item: Pick<RailItem, "entry">, selection: RailSelection): void {
  const { entry } = item;
  if (entry.kind === "agent") {
    selection.onFocusPane(entry.tabIndex, entry.paneId);
  } else {
    selection.onSelectTab(entry.tabIndex);
  }
}

/** The row that holds the window's keyboard: the focused pane, or the active shell tab. */
export function isRailItemFocused(item: Pick<RailItem, "entry">): boolean {
  const { entry } = item;
  return entry.kind === "agent" ? entry.focused : entry.active;
}
