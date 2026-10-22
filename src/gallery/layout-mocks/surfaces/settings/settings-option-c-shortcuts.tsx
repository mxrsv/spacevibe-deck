import { signal } from "@preact/signals";
import { cn } from "cn";
import { useEffect, useRef } from "preact/hooks";
import { Button } from "../../../../ui/controls/button";
import { Kbd, KbdGroup } from "../../../../ui/controls/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../../ui/controls/tooltip";
import { ChangedDot, ICONS, Icon, SectionTitle } from "./settings-option-c-parts";
import {
  assignChord,
  chordText,
  conflictOf,
  resetShortcut,
  route,
  shortcutChanged,
  shortcuts,
} from "./settings-option-c-state";
import type { MockShortcut } from "./settings-setup-data";

/** The shortcut being recorded, and a recorded chord waiting on a Reassign decision (FBK-2). */
const recording = signal<string | null>(null);
const pending = signal<{ readonly id: string; readonly keys: readonly string[] } | null>(null);

function chordOf(event: KeyboardEvent): readonly string[] | null {
  if (["Meta", "Control", "Alt", "Shift"].includes(event.key)) return null;
  if (!event.metaKey && !event.ctrlKey && !event.altKey) return null;
  const key =
    event.key === "Enter" ? "↵" : event.key.length === 1 ? event.key.toUpperCase() : event.key;
  return [
    ...(event.metaKey ? ["⌘"] : []),
    ...(event.ctrlKey ? ["⌃"] : []),
    ...(event.altKey ? ["⌥"] : []),
    ...(event.shiftKey ? ["⇧"] : []),
    key,
  ];
}

function holderOf(id: string, keys: readonly string[]): MockShortcut | undefined {
  const chord = chordText(keys);
  return shortcuts.value.find((item) => item.id !== id && chordText(item.keys) === chord);
}

function Chord({ keys }: { readonly keys: readonly string[] }) {
  if (keys.length === 0) return <span className="text-xs text-muted-foreground">Unassigned</span>;
  return (
    <KbdGroup aria-label={keys.join(" ")}>
      {keys.map((key, index) => (
        <Kbd key={`${key}-${index}`}>{key}</Kbd>
      ))}
    </KbdGroup>
  );
}

function ShortcutRow({ shortcut }: { readonly shortcut: MockShortcut }) {
  const current = route.value;
  const highlighted = current.page === "area" && current.highlight === shortcut.id;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (highlighted) ref.current?.scrollIntoView({ block: "center" });
  }, [highlighted]);
  const isRecording = recording.value === shortcut.id;
  const draft = pending.value?.id === shortcut.id ? pending.value : null;
  const clash = conflictOf(shortcut);
  const shownClash = draft ? holderOf(shortcut.id, draft.keys) : clash;
  const changed = shortcutChanged(shortcut);
  return (
    <div
      ref={ref}
      data-row={shortcut.id}
      className={cn(
        "flex min-h-11 items-center gap-3 border-b px-3 py-1.5 text-xs last:border-b-0",
        highlighted && "bg-accent",
        shownClash && "border-l-[3px] border-l-amber-500",
      )}
    >
      <span className="flex min-w-0 flex-1 items-center gap-2">
        {changed ? <ChangedDot /> : null}
        <span className="truncate">{shortcut.label}</span>
        {shownClash ? (
          <span className="flex items-center gap-1 text-foreground">
            <span className="text-amber-600 dark:text-amber-400">
              <Icon icon={ICONS.warning} size={13} />
            </span>
            Also {shownClash.label}
          </span>
        ) : null}
      </span>
      {isRecording ? (
        <span className="text-muted-foreground" role="status">
          Press the new keys · Esc cancels
        </span>
      ) : (
        <Chord keys={draft ? draft.keys : shortcut.keys} />
      )}
      {shownClash ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const keys = draft ? draft.keys : shortcut.keys;
                  pending.value = null;
                  assignChord(shortcut.id, keys);
                }}
              />
            }
          >
            Reassign
          </TooltipTrigger>
          <TooltipContent>
            {shownClash.label} goes back to{" "}
            {shownClash.fallback ? chordText(shownClash.fallback) : "unassigned"}
          </TooltipContent>
        </Tooltip>
      ) : null}
      <Button
        size="sm"
        variant={isRecording ? "secondary" : "ghost"}
        aria-label={`Record ${shortcut.label}`}
        onClick={() => {
          pending.value = null;
          recording.value = isRecording ? null : shortcut.id;
        }}
      >
        {isRecording ? "Recording" : draft ? "Record again" : "Record"}
      </Button>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={`Reset ${shortcut.label}`}
              className={changed ? "" : "invisible"}
              disabled={!changed}
              onClick={() => resetShortcut(shortcut)}
            />
          }
        >
          <Icon icon={ICONS.reset} size={13} />
        </TooltipTrigger>
        <TooltipContent>Reset to {chordText(shortcut.fallback ?? [])}</TooltipContent>
      </Tooltip>
    </div>
  );
}

export function ShortcutsArea() {
  const id = recording.value;
  useEffect(() => {
    if (!id) return;
    const onKey = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.key === "Escape") {
        recording.value = null;
        return;
      }
      const keys = chordOf(event);
      if (!keys) return;
      recording.value = null;
      if (holderOf(id, keys)) pending.value = { id, keys };
      else assignChord(id, keys);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [id]);
  const groups = ["Agents", "Panes", "Views", "App"] as const;
  return (
    <>
      {groups.map((group) => (
        <section key={group} aria-label={group}>
          <SectionTitle>{group}</SectionTitle>
          <div className="overflow-hidden rounded-lg border">
            {shortcuts.value
              .filter((shortcut) => shortcut.group === group)
              .map((shortcut) => (
                <ShortcutRow key={shortcut.id} shortcut={shortcut} />
              ))}
          </div>
        </section>
      ))}
    </>
  );
}
