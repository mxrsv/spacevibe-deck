import { signal } from "@preact/signals";

/**
 * How the Changes list pane lists the changed files (P14, MPR-5): as folders, or as one flat list
 * of repo-relative paths. The panel footer's segmented toggle writes it; the pane reads it.
 */
export type DockChangesMode = "tree" | "list";

/** Window-scoped, like the pane's own switch; the tree is what the Dock tab draws. */
export const dockChangesMode = signal<DockChangesMode>("tree");
