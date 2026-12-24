/**
 * The two checkout-menu rows repo config adds: Re-run setup and Project settings…. Both menus
 * (the project rail's and the legacy card's) build their rows from `actionGroups`, so this is
 * the one place that decides whether the rows exist.
 */
import { getDesktopEnvironment } from "../lib/platform";
import { repositoryScans } from "../repositories/repositories-store";
import { openProjectSettings } from "../ui/settings/settings-focus-store";
import { repoConfigEnabled } from "./repo-config-enabled";
import { loadRepoConfig, repoConfigs } from "./repo-config-store";
import { runWorktreeSetup } from "./worktree-setup";

export interface SetupMenuActions {
  /** Only on a worktree whose repo has a setup, and not on Windows (setup does not run there). */
  readonly rerun?: () => void;
  /** Any checkout of a repository. */
  readonly settings?: () => void;
}

export function setupMenuActions(subject: {
  readonly path: string;
  readonly repositoryPath: string | null;
}): SetupMenuActions {
  const repo = subject.repositoryPath;
  if (!repoConfigEnabled() || repo === null || repo === "") return {};
  // A folder git does not know has no `.deck` to configure.
  if (repositoryScans.value.get(repo)?.kind !== "repository") return {};
  if (repoConfigs.value[repo] === undefined) void loadRepoConfig(repo);
  const hasSetup = (repoConfigs.value[repo]?.effective?.setup.length ?? 0) > 0;
  const isWorktree = subject.path !== repo;
  const runsHere = getDesktopEnvironment().platform !== "windows";
  return {
    settings: () => openProjectSettings(repo),
    ...(hasSetup && isWorktree && runsHere
      ? {
          rerun: () => {
            // The pane shows the result and the rail mark follows `repo-setup:finished`.
            void runWorktreeSetup({
              repoPath: repo,
              worktreePath: subject.path,
              copyShared: false,
            });
          },
        }
      : {}),
  };
}
