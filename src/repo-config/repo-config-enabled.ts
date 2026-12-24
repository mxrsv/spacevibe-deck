import { isReleaseSwitchEnabled } from "../lib/release-switches";
import { rendererReleaseSwitches } from "../terminal/action-availability";

/**
 * Per-repo config, setup on worktree create and the Projects page (spec
 * 2026-11-06-settings-expansion). Read at render or press time, never into a constant
 * (release-switch convention). Main re-checks the switch on every channel.
 */
export function repoConfigEnabled(): boolean {
  return isReleaseSwitchEnabled("repoConfig", rendererReleaseSwitches());
}
