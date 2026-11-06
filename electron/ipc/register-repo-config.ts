/**
 * Per-repo config IPC (`repoConfig` switch): read the effective `.deck` config, and
 * write the three slice-1 keys into the shared file. Setup-run channels join here.
 *
 * Every handler runs through `guardReleaseSwitchHandler`; main alone decides the
 * switch, so a renderer cannot enable the channel by sending a flag.
 */
import { ipcMain } from "electron";
import { CHANNELS } from "./channels";
import { guardReleaseSwitchHandler } from "./release-switch-guard";
import type { ReleaseSwitchSnapshot } from "../../src/lib/release-switches";
import { resolveRoot } from "../fs/path-guard";
import { readRepoConfig, type RepoConfig } from "../repo-config/repo-config-file";
import { writeRepoConfig } from "../repo-config/repo-config-write";

export interface RegisterRepoConfigDeps {
  /** Test seam; production resolves the real switch snapshot. */
  readonly snapshot?: () => ReleaseSwitchSnapshot;
}

function repoRoot(repoPath: unknown): string {
  const root = typeof repoPath === "string" ? resolveRoot(repoPath) : null;
  if (root === null) throw new Error("Not a usable repository path");
  return root;
}

export function registerRepoConfig(deps: RegisterRepoConfigDeps = {}): void {
  const gate = <T>(run: () => T): T =>
    guardReleaseSwitchHandler("repoConfig", run, deps.snapshot)();

  ipcMain.handle(CHANNELS.repoConfigRead, (_event, { repoPath }) =>
    gate(() => readRepoConfig(repoRoot(repoPath))),
  );
  ipcMain.handle(
    CHANNELS.repoConfigWrite,
    (_event, { repoPath, setup, sharedFiles, branchPrefix }) =>
      gate(async (): Promise<RepoConfig> => {
        const root = repoRoot(repoPath);
        await writeRepoConfig(root, { setup, sharedFiles, branchPrefix });
        return readRepoConfig(root);
      }),
  );
}
