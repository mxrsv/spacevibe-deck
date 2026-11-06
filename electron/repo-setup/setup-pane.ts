/**
 * Turns a run token into the launch of its setup pane.
 *
 * Main picks the argv; the renderer only names a token it was given. The script path
 * travels as `$0` of a `-c` string that never contains it, so no path, repo-chosen
 * command or user text becomes shell text. The shell is `-i -l` so PATH and rc files match
 * an ordinary pane; the script then runs under `/bin/sh` with `set -e`, and the PTY's exit
 * code is the setup's exit code.
 */
import path from "node:path";
import type { RepoSetupService } from "./repo-setup-service";

export interface SetupLaunch {
  readonly executable: string;
  readonly args: readonly string[];
  readonly env: Readonly<Record<string, string>>;
  readonly cwd: string;
}

export interface SetupPaneSpawn {
  readonly launch: SetupLaunch;
  /** Called with the shell's exit code once the PTY is gone. */
  readonly onExit: (exitCode: number | undefined) => void;
}

const RUN_SCRIPT = 'exec /bin/sh "$0"';

export function buildSetupLaunch(
  run: { file: string; root: string; worktreePath: string },
  shell: string = process.env.SHELL || "/bin/zsh",
): SetupLaunch {
  // fish does not take `$0` after -c the way sh, bash and zsh do.
  const isFish = path.basename(shell) === "fish";
  return {
    executable: isFish ? "/bin/sh" : shell,
    args: isFish ? ["-lc", RUN_SCRIPT, run.file] : ["-ilc", RUN_SCRIPT, run.file],
    env: {
      DECK_ROOT_PATH: run.root,
      DECK_WORKTREE_NAME: path.basename(run.worktreePath),
      DECK_WORKTREE_PATH: run.worktreePath,
    },
    cwd: run.worktreePath,
  };
}

export interface SetupPaneDeps {
  readonly service: RepoSetupService;
  readonly platform?: NodeJS.Platform;
  readonly shell?: string;
  readonly now?: () => number;
  /** Tells every window how a worktree's setup ended. */
  readonly announce: (payload: {
    worktreePath: string;
    state: "ok" | "failed";
    exitCode?: number;
  }) => void;
}

/** Spends the token. Throws when it is unknown, reused, not allowed, or its file changed. */
export async function resolveSetupPane(
  token: string,
  deps: SetupPaneDeps,
): Promise<SetupPaneSpawn> {
  if ((deps.platform ?? process.platform) === "win32") {
    throw new Error("Repo setup does not run on Windows.");
  }
  const run = await deps.service.runs.take(token);
  if (run === null) throw new Error("That setup run is not available.");
  const now = deps.now ?? Date.now;
  deps.service.trust.setOutcome(run.worktreePath, { state: "running", at: now() });
  return {
    launch: buildSetupLaunch(run, deps.shell),
    onExit: (exitCode) => {
      const state = exitCode === 0 ? "ok" : "failed";
      deps.service.trust.setOutcome(run.worktreePath, {
        state,
        ...(exitCode === undefined ? {} : { exitCode }),
        at: now(),
      });
      deps.announce({
        worktreePath: run.worktreePath,
        state,
        ...(exitCode === undefined ? {} : { exitCode }),
      });
    },
  };
}
