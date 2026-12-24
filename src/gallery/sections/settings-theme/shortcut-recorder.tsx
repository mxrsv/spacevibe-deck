import { useEffect } from "preact/hooks";
import {
  armedId,
  arm,
  attempt,
  disarm,
  formatChord,
  labelOf,
  bindings,
  note,
} from "./shortcut-model";

const MODIFIERS: ReadonlySet<string> = new Set(["Meta", "Control", "Alt", "Shift"]);

/** While a row is armed, the next chord on the document goes to `attempt` (FBK-2). */
export function useRecorder(): void {
  const id = armedId.value;
  useEffect(() => {
    if (id === null) return;
    const onKey = (e: KeyboardEvent): void => {
      const bare = !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;
      if (e.key === "Tab" && bare) {
        disarm();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") return disarm();
      if (bare && (e.key === "Backspace" || e.key === "Delete")) return attempt(id, "");
      if (MODIFIERS.has(e.key)) return;
      if (!e.metaKey && !e.ctrlKey && !e.altKey && !/^F\d+$/.test(e.key)) {
        note.value = { kind: "error", text: "Add ⌘, ⌃ or ⌥ so it is not typed into the terminal." };
        return;
      }
      attempt(id, formatChord(e));
    };
    document.addEventListener("keydown", onKey, { capture: true });
    return () => document.removeEventListener("keydown", onKey, { capture: true });
  }, [id]);
}

export function ChordButton({ actionId }: { readonly actionId: string }) {
  const chord = bindings.value[actionId] ?? "";
  const armed = armedId.value === actionId;
  return (
    <button
      type="button"
      class={`cfg-btn cfg-chord stm-keys-chord ${armed ? "is-armed" : ""} ${chord === "" && !armed ? "cfg-chord--unbound" : ""}`}
      aria-label={`${labelOf(actionId)} shortcut: ${chord === "" ? "unassigned" : chord}`}
      aria-pressed={armed}
      onClick={() => (armed ? disarm() : arm(actionId))}
      onBlur={() => {
        if (armedId.value === actionId) disarm();
      }}
    >
      {armed ? "Press a key…" : chord === "" ? "Unassigned" : chord}
    </button>
  );
}
