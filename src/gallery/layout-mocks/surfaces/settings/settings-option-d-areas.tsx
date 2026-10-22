import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, Undo02Icon } from "@hugeicons/core-free-icons";
import { signal } from "@preact/signals";
import { useEffect } from "preact/hooks";
import { Badge } from "../../../../ui/controls/badge";
import { Button } from "../../../../ui/controls/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../../../ui/controls/dialog";
import { Kbd, KbdGroup } from "../../../../ui/controls/kbd";
import { SETTINGS } from "./settings-data";
import { PlainRow } from "./settings-option-d-agents";
import { groupRows } from "./settings-option-d-region";
import { SettingRow, displayValue } from "./settings-option-d-row";
import { changed, resetMany, rowsOfArea } from "./settings-option-d-state";
import {
  ABOUT,
  ANALYTICS_COLLECTS,
  NOTIFICATION_PERMISSION,
  RESET_SCOPES,
  SHORTCUTS,
  type MockShortcut,
} from "./settings-setup-data";

type Keys = readonly string[];

const chords = signal<Readonly<Record<string, Keys>>>(
  Object.fromEntries(SHORTCUTS.map((item) => [item.id, item.keys])),
);
const recording = signal<string | null>(null);
/** A recorded chord another action already holds, waiting for Reassign or Cancel. */
const pending = signal<{ readonly keys: Keys; readonly holder: MockShortcut } | null>(null);

const same = (a: Keys, b: Keys) => a.length > 0 && a.join("") === b.join("");
const defaultKeys = (item: MockShortcut): Keys => item.fallback ?? item.keys;
const holderOf = (id: string, keys: Keys) =>
  SHORTCUTS.find((other) => other.id !== id && same(chords.value[other.id] ?? [], keys));

function chordOf(event: KeyboardEvent): Keys | null {
  if (["Meta", "Control", "Alt", "Shift"].includes(event.key)) return null;
  const mods = [
    event.metaKey && "⌘",
    event.ctrlKey && "⌃",
    event.altKey && "⌥",
    event.shiftKey && "⇧",
  ].filter((mod): mod is string => typeof mod === "string");
  if (mods.length === 0) return null;
  const named: Record<string, string> = { Enter: "↵", ArrowUp: "↑", ArrowDown: "↓", " ": "Space" };
  return [...mods, named[event.key] ?? event.key.toUpperCase()];
}

function stopRecording() {
  recording.value = null;
  pending.value = null;
}

function Keys({ keys }: { readonly keys: Keys }) {
  return keys.length === 0 ? (
    <span className="text-muted-foreground">Unassigned</span>
  ) : (
    <KbdGroup>
      {keys.map((key) => (
        <Kbd key={key}>{key}</Kbd>
      ))}
    </KbdGroup>
  );
}

function ShortcutRow({ item }: { readonly item: MockShortcut }) {
  const keys = chords.value[item.id] ?? item.keys;
  const active = recording.value === item.id;
  const holder = holderOf(item.id, keys);
  const isChanged = keys.join("") !== defaultKeys(item).join("");
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape") return stopRecording();
      const next = chordOf(event);
      if (!next) return;
      const taken = holderOf(item.id, next);
      if (taken) pending.value = { keys: next, holder: taken };
      else {
        chords.value = { ...chords.value, [item.id]: next };
        stopRecording();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [active, item.id]);
  const clash = active ? pending.value : null;
  return (
    <li className="flex flex-col gap-1.5 px-2 py-1.5 text-xs">
      <div className="flex min-h-7 items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className={
              isChanged ? "size-1.5 shrink-0 rounded-full bg-primary" : "size-1.5 shrink-0"
            }
          />
          <span className="truncate text-foreground">{item.label}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {holder && !active ? <Badge variant="outline">Conflict</Badge> : null}
          {isChanged ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Reset ${item.label} shortcut`}
              onClick={() => {
                chords.value = { ...chords.value, [item.id]: defaultKeys(item) };
              }}
            >
              <HugeiconsIcon icon={Undo02Icon} strokeWidth={2} aria-hidden="true" />
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            aria-label={`Record ${item.label} shortcut, now ${keys.join(" ") || "unassigned"}`}
            aria-pressed={active}
            onClick={() => {
              pending.value = null;
              recording.value = active ? null : item.id;
            }}
          >
            {active ? "Press keys…" : <Keys keys={keys} />}
          </Button>
        </span>
      </div>
      {clash ? (
        <div
          role="alert"
          className="ml-3.5 flex items-center justify-between gap-2 rounded-md border p-2 text-foreground"
        >
          <span>
            <Keys keys={clash.keys} /> is {clash.holder.label}
          </span>
          <span className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={stopRecording}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                chords.value = {
                  ...chords.value,
                  [clash.holder.id]: [],
                  [item.id]: clash.keys,
                };
                stopRecording();
              }}
            >
              Reassign
            </Button>
          </span>
        </div>
      ) : null}
    </li>
  );
}

export function ShortcutsPage() {
  void chords.value;
  const groups = [...new Set(SHORTCUTS.map((item) => item.group))];
  return (
    <div className="flex flex-col gap-3 px-3 pb-3">
      {groups.map((group) => (
        <section key={group} aria-label={group}>
          <h3 className="m-0 px-2 pb-1 text-[11px] font-medium text-muted-foreground">{group}</h3>
          <ul className="m-0 flex list-none flex-col p-0">
            {SHORTCUTS.filter((item) => item.group === group).map((item) => (
              <ShortcutRow key={item.id} item={item} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function NotificationsPage({ hits }: { readonly hits: ReadonlySet<string> }) {
  return (
    <div className="flex flex-col gap-3 px-3 pb-3">
      {NOTIFICATION_PERMISSION === "denied" ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-md border border-destructive/50 p-2 text-xs text-foreground"
        >
          <HugeiconsIcon
            icon={Alert02Icon}
            size={14}
            strokeWidth={2}
            aria-hidden="true"
            className="shrink-0 text-destructive"
          />
          <span className="min-w-0 flex-1">macOS blocks Deck's notifications</span>
          <Button variant="outline" size="sm">
            Open System Settings
          </Button>
        </div>
      ) : null}
      {groupRows(rowsOfArea("notifications")).map((group) => (
        <section key={group.name ?? "rows"} aria-label={group.name ?? "Notifications"}>
          {group.name ? (
            <h3 className="m-0 px-2 pb-1 text-[11px] font-medium text-muted-foreground">
              {group.name}
            </h3>
          ) : null}
          <ul className="m-0 flex list-none flex-col p-0">
            {group.rows.map((row) => (
              <SettingRow key={row.key} item={row} hit={hits.has(row.key)} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function AboutPage() {
  return (
    <ul className="m-0 flex list-none flex-col p-0 px-3 pb-3">
      <PlainRow label="Version">
        <span className="tabular-nums text-foreground">{ABOUT.version}</span>
      </PlainRow>
      <PlainRow label="Channel">
        <Badge variant="outline">{ABOUT.channel}</Badge>
      </PlainRow>
      <PlainRow label={`Deck ${ABOUT.update.version} is ready`}>
        <span className="flex items-center gap-2">
          <span className="tabular-nums text-muted-foreground">{ABOUT.update.size}</span>
          <Button size="sm">Restart to update</Button>
        </span>
      </PlainRow>
    </ul>
  );
}

export function PrivacyPage() {
  return (
    <div className="flex flex-col gap-2 px-3 pb-3">
      <div className="flex items-center justify-between px-2 text-xs">
        <h3 className="m-0 font-medium text-foreground">Usage analytics</h3>
        <Badge variant="outline">Always on</Badge>
      </div>
      <ul className="m-0 flex list-none flex-col p-0">
        {ANALYTICS_COLLECTS.map((line) => (
          <li key={line} className="px-2 py-1.5 text-xs text-foreground">
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}

const LOSES: Readonly<Record<string, string>> = {
  agents: "Custom agents, launch profiles, models and pins go back to the built-ins.",
  templates: "Your prompt templates are deleted.",
};

export function ResetPage() {
  const dirty = SETTINGS.filter(changed);
  return (
    <ul className="m-0 flex list-none flex-col p-0 px-3 pb-3">
      {RESET_SCOPES.map((scope) => (
        <PlainRow key={scope.id} label={scope.label}>
          <Dialog>
            <DialogTrigger
              render={
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`Reset ${scope.label}`}
                  disabled={scope.id === "settings" && dirty.length === 0}
                />
              }
            >
              Reset
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Reset {scope.label.toLowerCase()}?</DialogTitle>
                {scope.id === "settings" ? null : (
                  <DialogDescription>{LOSES[scope.id]}</DialogDescription>
                )}
              </DialogHeader>
              {scope.id === "settings" ? (
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                  {dirty.map((row) => (
                    <li key={row.key} className="flex justify-between gap-3 text-xs">
                      <span className="text-foreground">{row.label}</span>
                      <span className="tabular-nums text-muted-foreground">
                        {displayValue(row)} to {displayValue(row, row.control.fallback)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <DialogFooter>
                <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
                <DialogClose
                  render={
                    <Button
                      variant="destructive"
                      onClick={() => scope.id === "settings" && resetMany(dirty)}
                    />
                  }
                >
                  Reset
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </PlainRow>
      ))}
    </ul>
  );
}
