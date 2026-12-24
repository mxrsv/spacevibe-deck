import { CaretLeft } from "@phosphor-icons/react";
import { DeckIcon, ROW_ICON } from "../../../ui/controls/deck-icon";
import { confirmRequest, draft, pushToast, setPref, upsertTheme } from "./state";
import { draftBase, stopEditing } from "./theme-editor-state";
import {
  ANSI_NAMES,
  EDITOR_KEYS,
  SYNTAX_KEYS,
  TERMINAL_KEYS,
  UI_KEYS,
  readToken,
  tokenLabel,
  type AnsiName,
  type Theme,
  type TokenGroup,
  type TokenRef,
} from "./tokens";

/** Header bar, discard guards and the ANSI grid of the token editor (THM-9, FBK-4/5). */

const ALL_REFS: readonly TokenRef[] = [
  ...UI_KEYS.map((key) => ({ group: "ui" as TokenGroup, key })),
  ...TERMINAL_KEYS.map((key) => ({ group: "terminal" as TokenGroup, key })),
  ...ANSI_NAMES.map((key) => ({ group: "ansi" as TokenGroup, key })),
  ...EDITOR_KEYS.map((key) => ({ group: "editor" as TokenGroup, key })),
  ...SYNTAX_KEYS.map((key) => ({ group: "syntax" as TokenGroup, key })),
];

export function changedTokens(theme: Theme | null, base: Theme | null): readonly TokenRef[] {
  if (theme === null || base === null) return [];
  return ALL_REFS.filter(
    (r) => readToken(theme, r).toLowerCase() !== readToken(base, r).toLowerCase(),
  );
}

const plural = (n: number): string => `${n} ${n === 1 ? "token" : "tokens"}`;

function isDirty(): boolean {
  const theme = draft.value;
  const base = draftBase.value;
  if (theme === null || base === null) return false;
  return changedTokens(theme, base).length > 0 || (!base.builtIn && theme.name !== base.name);
}

/** Back and Discard: ask first when the draft differs from its base, naming how much is lost. */
function leave(confirmLabel: string): void {
  if (!isDirty()) {
    stopEditing();
    return;
  }
  const count = changedTokens(draft.value, draftBase.value).length;
  confirmRequest.value = {
    title: "Discard changes?",
    body: `${count > 0 ? plural(count) : "The new name"} will go back to the saved version.`,
    lists: count > 0 ? [`${plural(count)} changed in "${draft.value?.name ?? ""}"`] : undefined,
    confirmLabel,
    danger: true,
    onConfirm: stopEditing,
  };
}

function resetAll(): void {
  const theme = draft.value;
  const base = draftBase.value;
  if (theme === null || base === null) return;
  const count = changedTokens(theme, base).length;
  confirmRequest.value = {
    title: "Reset all tokens?",
    body: `${plural(count)} will go back to the saved version.`,
    confirmLabel: "Reset all",
    danger: true,
    onConfirm: () => {
      draft.value = {
        ...base,
        id: theme.id,
        name: theme.name,
        author: theme.author,
        builtIn: false,
        basedOn: theme.basedOn,
      };
    },
  };
}

function save(): void {
  const theme = draft.value;
  if (theme === null || theme.name.trim() === "") return;
  const named = { ...theme, name: theme.name.trim() };
  upsertTheme(named);
  setPref("theme.id", named.id);
  stopEditing();
  pushToast("success", `Saved ${named.name}`);
}

export function EditorHeader() {
  const theme = draft.value;
  const base = draftBase.value;
  if (theme === null || base === null) return null;
  const dirty = isDirty();
  const empty = theme.name.trim() === "";
  const count = changedTokens(theme, base).length;
  return (
    <header class="stm-editor-head">
      <button type="button" class="stm-editor-back" onClick={() => leave("Discard and go back")}>
        <DeckIcon icon={CaretLeft} size={ROW_ICON} />
        Appearance
      </button>
      <div class="stm-editor-title">
        <input
          class="stm-editor-name"
          aria-label="Theme name"
          aria-invalid={empty}
          value={theme.name}
          maxLength={40}
          spellcheck={false}
          onInput={(e) => {
            draft.value = { ...theme, name: e.currentTarget.value };
          }}
        />
        <span class="stm-editor-sub">
          {empty
            ? "Give the theme a name"
            : base.builtIn
              ? `Custom copy of ${base.name}`
              : `Editing ${base.name}`}
        </span>
      </div>
      <div class="stm-editor-actions">
        <button
          type="button"
          class="cfg-btn"
          disabled={count === 0}
          title="Reset every token to the saved version"
          onClick={resetAll}
        >
          Reset all
        </button>
        <button type="button" class="cfg-btn" onClick={() => leave("Discard")}>
          Discard
        </button>
        <button
          type="button"
          class="cfg-btn cfg-btn--on"
          disabled={empty}
          title={dirty ? undefined : "Nothing changed yet; saving keeps this copy"}
          onClick={save}
        >
          Save
        </button>
      </div>
    </header>
  );
}

/** The 16 ANSI colours as a labelled 8x2 grid; a swatch selects the token to edit below. */
export function AnsiGrid({
  selected,
  onSelect,
  query,
}: {
  readonly selected: AnsiName;
  readonly onSelect: (n: AnsiName) => void;
  readonly query: string;
}) {
  const theme = draft.value;
  if (theme === null) return null;
  const q = query.trim().toLowerCase();
  return (
    <div class="stm-editor-ansi" role="group" aria-label="ANSI colours">
      {ANSI_NAMES.map((n) => {
        const miss =
          q !== "" && !tokenLabel(n).toLowerCase().includes(q) && !n.toLowerCase().includes(q);
        return (
          <button
            key={n}
            type="button"
            class={`stm-editor-ansi__cell ${n === selected ? "is-selected" : ""} ${miss ? "stm-dim" : ""}`}
            aria-pressed={n === selected}
            title={tokenLabel(n)}
            onClick={() => onSelect(n)}
          >
            <span class="stm-editor-ansi__chip" style={{ background: theme.ansi[n] }} />
            <span class="stm-editor-ansi__name">{tokenLabel(n).replace("Bright ", "+")}</span>
          </button>
        );
      })}
    </div>
  );
}
