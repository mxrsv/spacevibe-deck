import { useSignal } from "@preact/signals";
import { ArrowCounterClockwise, MagnifyingGlass, Warning } from "@phosphor-icons/react";
import { DeckIcon, ROW_ICON } from "../../../ui/controls/deck-icon";
import { Action, Group } from "../settings-redesign/primitives";
import { PageIntro, Row } from "./rows";
import { confirmRequest } from "./state";
import {
  ACTIONS,
  armedId,
  arm,
  attempt,
  bindings,
  changedActions,
  isChangedAction,
  note,
  osWarned,
  resetAction,
  resetAll,
} from "./shortcut-model";
import { ChordButton, useRecorder } from "./shortcut-recorder";
import "../settings-redesign/pages-misc.css";
import "./page-shortcuts.css";

/** Example chords for people who cannot type them in the browser. */
const TRIES = [
  { chord: "⌃C", text: "Ctrl+C" },
  { chord: "⌘Q", text: "⌘Q" },
  { chord: "⌘T", text: "⌘T" },
] as const;

function ActionRow({ id, label }: { readonly id: string; readonly label: string }) {
  const changed = isChangedAction(id);
  const warned = osWarned.value.has(id);
  return (
    <div class={`cfg-row srd-row stm-keys-row ${changed ? "is-modified" : ""}`}>
      <div class="cfg-row__key">
        <span class="cfg-row__label">
          {label}
          {changed && <span class="srd-dot" title="Changed from default" aria-label="changed" />}
        </span>
      </div>
      <div class="cfg-row__value">
        {warned && (
          <span class="stm-keys-warn" title="macOS also uses this chord, so it may not reach Deck.">
            <DeckIcon icon={Warning} size={ROW_ICON} />
            <span class="stm-keys-sr">Also used by macOS</span>
          </span>
        )}
        <ChordButton actionId={id} />
        {changed && (
          <button
            type="button"
            class="cfg-clear srd-reset"
            aria-label={`Reset ${label} to default`}
            title="Reset to default"
            onClick={() => resetAction(id)}
          >
            <DeckIcon icon={ArrowCounterClockwise} size={ROW_ICON} />
          </button>
        )}
      </div>
    </div>
  );
}

function confirmResetAll(): void {
  const n = changedActions().length;
  confirmRequest.value = {
    title: "Reset all shortcuts?",
    body: "Defaults return for every action.",
    lists: [`${n} shortcut${n === 1 ? "" : "s"} changed`, "Defaults return for every action"],
    confirmLabel: "Reset all",
    danger: true,
    onConfirm: resetAll,
  };
}

export function ShortcutsPage() {
  useRecorder();
  const query = useSignal("");
  const q = query.value.trim().toLowerCase();
  const rows = ACTIONS.filter(
    (a) =>
      q === "" ||
      a.label.toLowerCase().includes(q) ||
      (bindings.value[a.id] ?? "").toLowerCase().includes(q),
  );
  const armed = armedId.value;
  const n = note.value;
  const showNote = armed !== null || n.kind !== "hint";
  return (
    <div class="stm-keys">
      <PageIntro page="shortcuts" />
      <Group>
        <Row id="sc.record" label="Find an action">
          <label class="srd-misc-filter stm-keys-filter">
            <DeckIcon icon={MagnifyingGlass} size={ROW_ICON} />
            <input
              type="text"
              class="srd-misc-filter__input"
              placeholder="Filter shortcuts"
              aria-label="Filter shortcuts"
              spellcheck={false}
              value={query.value}
              onInput={(e) => {
                query.value = e.currentTarget.value;
              }}
            />
          </label>
        </Row>
        {rows.map((a) => (
          <ActionRow key={a.id} id={a.id} label={a.label} />
        ))}
        {rows.length === 0 && <p class="stm-keys-empty">No action matches “{query.value}”.</p>}
      </Group>
      <div class="stm-keys-notes">
        <p
          class={`stm-keys-note stm-keys-note--${n.kind} ${showNote ? "" : "is-quiet"}`}
          role={n.kind === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          {armed !== null && n.kind === "hint" ? n.text : showNote ? n.text : ""}
        </p>
        <div class="stm-keys-try" role="group" aria-label="Try a chord">
          <span>Try</span>
          {TRIES.map((t) => (
            <button
              key={t.chord}
              type="button"
              class="stm-keys-try__chip"
              title={`Simulate pressing ${t.text} on ${armed === null ? "Clear buffer" : "the recording row"}`}
              // Keep focus on the recording button, or the press would end the recording first.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                const target = armed ?? "clear";
                if (armed === null) arm(target);
                attempt(target, t.chord);
              }}
            >
              {t.text}
            </button>
          ))}
        </div>
      </div>
      <Group>
        <Row id="sc.resetAll" label="Reset all shortcuts">
          <Action onClick={confirmResetAll} disabled={changedActions().length === 0}>
            Reset all
          </Action>
        </Row>
      </Group>
    </div>
  );
}
