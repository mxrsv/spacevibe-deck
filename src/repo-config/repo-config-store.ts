/**
 * A window-scoped cache of each repo's effective `.deck` config (R5), so the launcher bar and
 * the worktree forms can read a repo's branch prefix synchronously. Refreshed when the window
 * regains focus (a `git pull` or a hand edit changes the file) and after a Projects page save.
 * No file watcher: the owner edits this file rarely.
 */
import { signal } from "@preact/signals";
import { useEffect } from "preact/hooks";
import { readRepoConfig, type RepoConfigSnapshot } from "../host/repo-config-host";
import { repoConfigEnabled } from "./repo-config-enabled";

export const repoConfigs = signal<Readonly<Record<string, RepoConfigSnapshot>>>({});
let focusHooked = false;

export function setRepoConfig(repoPath: string, config: RepoConfigSnapshot): void {
  repoConfigs.value = { ...repoConfigs.value, [repoPath]: config };
}

export async function loadRepoConfig(repoPath: string): Promise<RepoConfigSnapshot | null> {
  if (!repoConfigEnabled()) return null;
  try {
    const config = await readRepoConfig(repoPath);
    // A host that answers nothing readable leaves the cache as it was.
    if (typeof config !== "object" || config === null) return null;
    setRepoConfig(repoPath, config);
    hookFocusRefresh();
    return config;
  } catch {
    return null;
  }
}

function hookFocusRefresh(): void {
  if (focusHooked || typeof window === "undefined") return;
  focusHooked = true;
  window.addEventListener("focus", () => {
    for (const repoPath of Object.keys(repoConfigs.value)) void loadRepoConfig(repoPath);
  });
}

/** The repo's configured prefix, or "" when none, unreadable, or invalid (main drops a bad one). */
export function branchPrefixOf(repoPath: string | null): string {
  if (repoPath === null || !repoConfigEnabled()) return "";
  return repoConfigs.value[repoPath]?.effective?.branchPrefix ?? "";
}

/** `branchPrefixOf` plus a load for the repo; reading the signal re-renders when it lands. */
export function useRepoBranchPrefix(repoPath: string | null): string {
  useEffect(() => {
    if (repoPath !== null) void loadRepoConfig(repoPath);
  }, [repoPath]);
  return branchPrefixOf(repoPath);
}

export function resetRepoConfigStoreForTests(): void {
  repoConfigs.value = {};
}
