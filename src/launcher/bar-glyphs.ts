import { GitBranchIcon, Layers01Icon } from "@hugeicons/core-free-icons";

/**
 * LBX-14: one glyph per concept across the command bar. A worktree or checkout is the stacked
 * layers, a branch the branch glyph, so the scope icons, the results and the chip menus never use
 * one glyph for both, and the Worktrees glyph does not read as Projects' folder (owner pick C on
 * the S4 mock, 2026-11-06).
 */
export const WORKTREE_GLYPH = Layers01Icon;
export const BRANCH_GLYPH = GitBranchIcon;
