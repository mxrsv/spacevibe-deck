import { createContext } from "preact";

/**
 * How tall a tree row is and where depth 0 starts. A surface that hosts the Explorer provides its
 * own (the dock's Files view uses taller rows); every index `FileTreeView` windows by is computed
 * from `rowHeight` and `rowGap`, so they live here and not in a stylesheet.
 */
export interface TreeMetrics {
  readonly rowHeight: number;
  readonly inset: number;
  /** The space between two rows. Absent: none, as the Explorer's rows touch. */
  readonly rowGap?: number;
  /** What each level of depth indents by. Absent: `DEFAULT_TREE_INDENT`. */
  readonly indent?: number;
}

/** The Explorer's indent per level of depth. */
export const DEFAULT_TREE_INDENT = 14;

/** DL-19: data rows are 22px. */
export const TreeMetricsContext = createContext<TreeMetrics>({ rowHeight: 22, inset: 8 });
