import { signal } from "@preact/signals";

/**
 * Whether the editor wraps long lines. One setting for the window, not per file: it is a way of
 * reading, and the editor is one instance whichever file it shows (`file-editor.tsx`). Off at
 * the start, so a minified file opens as one line the user scrolls, not as a wall of wrapped
 * text. Not persisted: it is the dock's Wrap lines toggle (MPR-5), flipped per sitting.
 */
export const editorWordWrap = signal(false);

export function toggleEditorWordWrap(): void {
  editorWordWrap.value = !editorWordWrap.value;
}
