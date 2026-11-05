import { signal } from "@preact/signals";
import { stageLauncherEnabled } from "./stage-launcher-enabled";

export interface LauncherWorktreeRequest {
  readonly id: number;
  /** The project the bar is aimed at; null keeps the bar's own target. */
  readonly repoPath: string | null;
}

/**
 * The rail's Worktree verb asking the launcher bar to open in new-worktree mode (LW-7). `App`
 * owns the bar and clears the request once it has answered.
 */
export const launcherWorktreeRequest = signal<LauncherWorktreeRequest | null>(null);

let nextId = 0;

/**
 * With the `stageLauncher` switch on, hands the rail's Worktree press to the bar and returns
 * true; with it off, returns false and the rail opens its own form as before.
 */
export function routeWorktreeToLauncher(repoPath: string | null): boolean {
  if (!stageLauncherEnabled()) return false;
  nextId += 1;
  launcherWorktreeRequest.value = { id: nextId, repoPath };
  return true;
}
