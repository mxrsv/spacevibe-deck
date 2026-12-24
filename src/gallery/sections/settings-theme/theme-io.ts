import { pushToast, themeById, themes, upsertTheme } from "./state";
import type { Theme } from "./tokens";

/*
 * THM-7 in simulation: each sample file runs the exact outcome the real importer
 * reports. Nothing is read from disk; the "files" are scripted cases.
 */

export interface SampleFile {
  readonly name: string;
  /** The outcome, in a few words, for the tooltip. */
  readonly hint: string;
  readonly run: () => void;
}

function custom(base: string, id: string, name: string, accent: string): Theme {
  const from = themeById(base);
  return {
    ...from,
    id,
    name,
    author: "you",
    builtIn: false,
    basedOn: from.id,
    ui: { ...from.ui, accent },
    terminal: { ...from.terminal, cursor: accent },
  };
}

const exists = (id: string): boolean => themes.value.some((t) => t.id === id);

function importValid(): void {
  const lagoon = custom("moss", "lagoon", "Lagoon", "#5fd0d8");
  const again = exists(lagoon.id);
  upsertTheme(lagoon);
  if (again) pushToast("success", "Updated 1 existing theme");
  else pushToast("success", "Imported 1 custom theme");
}

function importUpdate(): void {
  upsertTheme({ ...themeById("nocturne"), ui: { ...themeById("nocturne").ui, accent: "#c9a8ff" } });
  pushToast("success", "Updated 1 existing theme");
}

function importPack(): void {
  for (const [id, name, accent] of [
    ["pack-ember", "Ember", "#ff8a5c"],
    ["pack-tide", "Tide", "#5cc8ff"],
  ] as const) {
    upsertTheme(custom("graphite", id, name, accent));
  }
  pushToast(
    "warning",
    "Imported 2 themes · 1 skipped",
    "pack-bad: colors.terminal.cursor is missing",
  );
}

export const SAMPLE_FILES: readonly SampleFile[] = [
  { name: "lagoon.json", hint: "Valid file", run: importValid },
  {
    name: "huge.json",
    hint: "Over the size limit",
    run: () => pushToast("error", "Theme file too large", "Maximum size is 256 KB."),
  },
  {
    name: "notes.txt",
    hint: "Not parseable",
    run: () =>
      pushToast(
        "error",
        "Failed to import theme file",
        "Unexpected token 'T', \"Today I wan\"... is not valid JSON",
      ),
  },
  {
    name: "broken-colour.json",
    hint: "Fails the schema",
    run: () =>
      pushToast("error", "Failed to import theme file", "colors.ui.accent is not a valid colour"),
  },
  {
    name: "graphite.json",
    hint: "Id belongs to a built-in",
    run: () =>
      pushToast(
        "error",
        "Reserved id — refused",
        "graphite is a built-in theme. Change the id and import again.",
      ),
  },
  { name: "update-nocturne.json", hint: "Id already imported", run: importUpdate },
  { name: "pack-of-3.json", hint: "Two valid, one skipped", run: importPack },
];

export const STARTER_NAME = "deck-theme-starter.json";
