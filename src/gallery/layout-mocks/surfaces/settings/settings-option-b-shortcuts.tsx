import { useEffect } from "preact/hooks";
import { Badge } from "../../../../ui/controls/badge";
import { Button } from "../../../../ui/controls/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../../ui/controls/tooltip";
import { Kbd, KbdGroup } from "../../../../ui/controls/kbd";
import { GROUP_LABEL, RowFrame } from "./settings-option-b-rows";
import {
  conflictOf,
  defaultKeysOf,
  isShortcutChanged,
  keysOf,
  reassign,
  recordingId,
  setChord,
} from "./settings-option-b-state";
import { SHORTCUTS, type MockShortcut } from "./settings-setup-data";
import { cn } from "cn";

const MODIFIER_KEYS = new Set(["Meta", "Shift", "Alt", "Control"]);

function chordFrom(event: KeyboardEvent): string[] | null {
  if (MODIFIER_KEYS.has(event.key)) return null;
  const mods = [
    event.ctrlKey && "⌃",
    event.altKey && "⌥",
    event.metaKey && "⌘",
    event.shiftKey && "⇧",
  ].filter((mod): mod is string => typeof mod === "string");
  if (mods.length === 0) return null;
  const key =
    event.key === "Enter" ? "↵" : event.key.length === 1 ? event.key.toUpperCase() : event.key;
  return [...mods, key];
}

function Chord({ keys }: { readonly keys: readonly string[] }) {
  return keys.length === 0 ? (
    <span className="text-xs text-muted-foreground">Unassigned</span>
  ) : (
    <KbdGroup className="justify-end">
      {keys.map((key) => (
        <Kbd key={key}>{key}</Kbd>
      ))}
    </KbdGroup>
  );
}

export function ShortcutRow({ shortcut }: { readonly shortcut: MockShortcut }) {
  const recording = recordingId.value === shortcut.id;
  const conflict = conflictOf(shortcut);
  const changed = isShortcutChanged(shortcut);

  useEffect(() => {
    if (!recording) return;
    const onKey = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape") recordingId.value = null;
      else {
        const chord = chordFrom(event);
        if (chord === null) return;
        setChord(shortcut, chord);
        recordingId.value = null;
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [recording, shortcut]);

  return (
    <RowFrame
      label={
        <>
          {shortcut.label}
          {conflict ? <span className="sr-only">, conflicts with {conflict.label}</span> : null}
        </>
      }
      changed={changed}
      fallback={defaultKeysOf(shortcut).join("")}
      onReset={() => setChord(shortcut, defaultKeysOf(shortcut))}
    >
      {conflict ? (
        <>
          <Badge variant="destructive">Also {conflict.label}</Badge>
          <Button
            size="sm"
            variant="outline"
            aria-label={`Reassign ${keysOf(shortcut).join("")} to ${shortcut.label}`}
            onClick={() => reassign(shortcut, conflict)}
          >
            Reassign
          </Button>
        </>
      ) : null}
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              size="sm"
              variant={recording ? "secondary" : "ghost"}
              className="h-7 min-w-28 justify-end px-1.5"
              aria-label={
                recording
                  ? `Recording ${shortcut.label}, press a chord or Esc to cancel`
                  : `Record ${shortcut.label}, now ${keysOf(shortcut).join("") || "unassigned"}`
              }
              onClick={() => {
                recordingId.value = recording ? null : shortcut.id;
              }}
            />
          }
        >
          {recording ? (
            <span className="text-xs">Press keys</span>
          ) : (
            <Chord keys={keysOf(shortcut)} />
          )}
        </TooltipTrigger>
        <TooltipContent>{recording ? "Esc cancels" : "Record"}</TooltipContent>
      </Tooltip>
    </RowFrame>
  );
}

export function ShortcutGroups({ only }: { readonly only?: readonly string[] }) {
  const rows = SHORTCUTS.filter((shortcut) => !only || only.includes(shortcut.id));
  const groups = [...new Set(rows.map((shortcut) => shortcut.group))];
  return (
    <>
      {groups.map((group) => (
        <section key={group} className="mb-5 last:mb-0">
          <h3 className={cn(GROUP_LABEL, "m-0 border-b pb-1.5")}>{group}</h3>
          {rows
            .filter((shortcut) => shortcut.group === group)
            .map((shortcut) => (
              <ShortcutRow key={shortcut.id} shortcut={shortcut} />
            ))}
        </section>
      ))}
    </>
  );
}
