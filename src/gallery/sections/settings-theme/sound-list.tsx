import { signal } from "@preact/signals";
import { Play, Stop } from "@phosphor-icons/react";
import { DeckIcon, ROW_ICON } from "../../../ui/controls/deck-icon";
import { pref, setPref } from "./state";
import "./page-notifications.css";

export const SOUNDS = [
  { id: "tick", name: "Tick" },
  { id: "soft-bell", name: "Soft bell" },
  { id: "chime", name: "Chime" },
  { id: "pulse", name: "Pulse" },
  { id: "knock", name: "Knock" },
] as const;

const PLAY_MS = 1200;
/** Which sound is "playing" (no real audio in the mock). */
const playing = signal<string | null>(null);
let playTimer: ReturnType<typeof setTimeout> | undefined;

function play(id: string): void {
  clearTimeout(playTimer);
  playing.value = id;
  playTimer = setTimeout(() => {
    playing.value = null;
  }, PLAY_MS);
}

export function soundName(id: string): string {
  return SOUNDS.find((s) => s.id === id)?.name ?? id;
}

/** NTF-2: a radio group; arrow keys move the selection, the play button previews. */
export function SoundList({ disabled }: { readonly disabled: boolean }) {
  const selected = pref<string>("n.soundId");
  const move = (event: KeyboardEvent, index: number): void => {
    const delta =
      event.key === "ArrowDown" || event.key === "ArrowRight"
        ? 1
        : event.key === "ArrowUp" || event.key === "ArrowLeft"
          ? -1
          : 0;
    if (delta === 0) return;
    event.preventDefault();
    const next = SOUNDS[(index + delta + SOUNDS.length) % SOUNDS.length];
    setPref("n.soundId", next.id);
    const list = (event.currentTarget as HTMLElement).closest('[role="radiogroup"]');
    queueMicrotask(() => list?.querySelector<HTMLElement>(`[data-sound="${next.id}"]`)?.focus());
  };
  return (
    <div
      class={`stm-notify-sounds ${disabled ? "is-disabled" : ""}`}
      role="radiogroup"
      aria-label="Notification sound"
      aria-disabled={disabled}
    >
      {SOUNDS.map((sound, i) => {
        const on = sound.id === selected;
        const busy = playing.value === sound.id;
        return (
          <div key={sound.id} class={`stm-notify-sound ${on ? "is-selected" : ""}`}>
            <button
              type="button"
              role="radio"
              aria-checked={on}
              data-sound={sound.id}
              tabIndex={on ? 0 : -1}
              disabled={disabled}
              class="stm-notify-sound__pick"
              onClick={() => setPref("n.soundId", sound.id)}
              onKeyDown={(e) => move(e, i)}
            >
              <span class="stm-notify-sound__dot" aria-hidden="true" />
              {sound.name}
            </button>
            <span class={`stm-notify-bars ${busy ? "is-playing" : ""}`} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <button
              type="button"
              class="stm-notify-sound__play"
              disabled={disabled}
              aria-label={`${busy ? "Stop" : "Play"} ${sound.name}`}
              title={`Preview ${sound.name}`}
              onClick={() => (busy ? (playing.value = null) : play(sound.id))}
            >
              <DeckIcon icon={busy ? Stop : Play} size={ROW_ICON} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
