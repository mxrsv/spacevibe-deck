import { signal } from "@preact/signals";
import { draft } from "./state";
import { duplicateTheme } from "./themes";
import type { Theme } from "./tokens";

/** The saved version the draft is compared against (per-token reset dots, "Discard changes?"). */
export const draftBase = signal<Theme | null>(null);

/**
 * Opens the token editor. A built-in is read-only (THM-9), so it opens as a custom copy whose base
 * is the built-in; a custom theme edits in place and its base is the saved version.
 */
export function startEditing(theme: Theme): void {
  draftBase.value = theme;
  draft.value = theme.builtIn ? duplicateTheme(theme) : theme;
}

export function stopEditing(): void {
  draft.value = null;
  draftBase.value = null;
}
