/**
 * Per-repo config IPC (`repoConfig` switch): read the effective `.deck` config, and
 * write the three slice-1 keys into the shared file. Setup-run channels join here.
 *
 * Every handler runs through `guardReleaseSwitchHandler`; main alone decides the
 * switch, so a renderer cannot enable the channel by sending a flag.
 */
import { app, ipcMain } from "electron";
import { CHANNELS } from "./channels";
import { guardReleaseSwitchHandler } from "./release-switch-guard";
import type { ReleaseSwitchSnapshot } from "../../src/lib/release-switches";
import { resolveRoot } from "../fs/path-guard";
import { readRepoConfig, type RepoConfig } from "../repo-config/repo-config-file";
import { writeRepoConfig } from "../repo-config/repo-config-write";
import { createRepoSetupService, type RepoSetupService } from "../repo-setup/repo-setup-service";

export interface RegisterRepoConfigDeps {
  /** Test seam; production resolves the real switch snapshot. */
  readonly snapshot?: () => ReleaseSwitchSnapshot;
  /** Test seam; production builds one over `userData`. */
  readonly setupService?: RepoSetupService;
}

export interface RepoConfigRegistration {
  /** Built on first use, so a release build with the switch off never touches userData. */
  setupService(): RepoSetupService;
}

function repoRoot(repoPath: unknown): string {
  const root = typeof repoPath === "string" ? resolveRoot(repoPath) : null;
  if (root === null) throw new Error("Not a usable repository path");
  return root;
}

export function registerRepoConfig(deps: RegisterRepoConfigDeps = {}): RepoConfigRegistration {
  let service = deps.setupService;
  const setupService = (): RepoSetupService =>
    (service ??= createRepoSetupService({ userData: app.getPath("userData") }));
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
  ipcMain.handle(CHANNELS.repoSetupPrepare, (_event, { repoPath, worktreePath, copyShared }) =>
    gate(() => setupService().prepare({ repoPath, worktreePath, copyShared })),
  );
  ipcMain.handle(CHANNELS.repoSetupDecide, (_event, { runId, allow }) =>
    gate(() => setupService().decide({ runId, allow })),
  );
  ipcMain.handle(CHANNELS.repoSetupOutcomes, () => gate(() => setupService().outcomes()));
  return { setupService };
}
