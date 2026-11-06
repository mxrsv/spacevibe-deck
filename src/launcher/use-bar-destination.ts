import { useRef, useState } from "preact/hooks";
import { suggestWorktreeDest } from "../lib/worktree-path";
import { worktreeErrorCopy } from "../open-board/open-board-worktree-form";
import {
  planRun,
  describeDestinationChip,
  type Destination,
  type RunMode,
} from "./bar-destination";
import type { CleanupWorktree } from "./bar-cleanup";
import type { BarWorktreeHost } from "./use-bar-worktrees";
import { runWorktreeSetup, type WorktreeSetupResult } from "../repo-config/worktree-setup";

const SETUP_FAILED_COPY = "Setup failed. See the setup tab.";
const SETUP_DENIED_COPY =
  "Setup was not allowed. The worktree is ready; re-run setup from the rail.";
const SETUP_INVALID_COPY = "Setup was skipped:";
const SETUP_AIM_MOVED_COPY = "Setup finished; the agent was not started.";
const AIM_FAILED_COPY =
  "Worktree created, but the bar could not aim at it. Pick it from the project menu.";

export interface BarDestinationArgs {
  readonly host: BarWorktreeHost;
  readonly currentPath: string | null;
  readonly currentBranch: string | null;
  readonly worktrees: readonly CleanupWorktree[];
  /** Aims the bar at a project and puts it on the rail when the rail lacks it. */
  readonly onPickProject: (path: string) => boolean | void;
  readonly onRun: (agentIds: readonly string[]) => void;
  readonly reload: () => void;
  /** Test seam; production runs the repo's setup (`repoConfig` switch). */
  readonly setup?: (input: {
    repoPath: string;
    worktreePath: string;
    copyShared: boolean;
  }) => Promise<WorktreeSetupResult>;
}

export interface BarDestination {
  readonly destination: Destination;
  setDestination(next: Destination): void;
  readonly creating: boolean;
  /** Short human message for the last failed creation, else null. */
  readonly createError: string | null;
  /** The chip's branch text, or null when the checkout has no branch to show. */
  readonly chip: {
    readonly branchLabel: string | null;
    readonly isNew: boolean;
    readonly pending: boolean;
  };
  /** Run (create, retarget, launch) or Create only, as planRun orders. */
  execute(mode: RunMode, agentIds: readonly string[]): Promise<void>;
  /** Repeats the last failed creation. False when there is none. */
  retry(): boolean;
}

interface Chosen {
  /** The project the choice was made for: a different project drops it. */
  readonly key: string | null;
  readonly destination: Destination;
}

/** LW-5: the bar's destination (an existing checkout, or a worktree the run creates first). */
export function useBarDestination(args: BarDestinationArgs): BarDestination {
  const { host, currentPath, worktrees } = args;
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const last = useRef<{ mode: RunMode; ids: readonly string[] } | null>(null);
  // A worktree that was created but could not be aimed at: Retry re-aims, never creates twice.
  const created = useRef<string | null>(null);
  // The project the bar aims at right now, for a creation that outlives a project switch.
  const aimed = useRef(currentPath);
  aimed.current = currentPath;

  const destination: Destination =
    chosen !== null && chosen.key === currentPath
      ? chosen.destination
      : { kind: "existing", path: currentPath ?? "" };

  // An existing checkout other than the aimed project reads its own branch.
  const branch =
    destination.kind === "existing" && destination.path !== currentPath
      ? (worktrees.find((entry) => entry.path === destination.path)?.branch ?? null)
      : args.currentBranch;
  const described = describeDestinationChip(destination, { branch });
  const chip = {
    isNew: described.isNew,
    pending: described.pending === true,
    branchLabel:
      !described.isNew && described.pending !== true && branch === null
        ? null
        : described.branchLabel,
  };

  async function execute(mode: RunMode, agentIds: readonly string[]): Promise<void> {
    const plan = planRun(destination, mode, agentIds);
    if (destination.kind !== "new-worktree") {
      if (plan.steps.includes("launch")) args.onRun(agentIds);
      return;
    }
    if (!plan.steps.includes("create-worktree") || creating) return;
    last.current = { mode, ids: agentIds };
    const startedFor = currentPath;
    let path = created.current;
    setCreateError(null);
    if (path === null) {
      setCreating(true);
      let result;
      try {
        result = await host.create({
          repoPath: destination.repoPath,
          branch: destination.branch,
          destPath: suggestWorktreeDest(destination.repoPath, destination.branch),
          base: destination.base,
          checkoutExisting: destination.checkoutExisting,
        });
      } catch {
        result = { ok: false, error: "unknown" } as const;
      }
      setCreating(false);
      if (!result.ok) {
        setCreateError(worktreeErrorCopy(result.error));
        return;
      }
      path = result.path;
      created.current = path;
      args.reload();
    }
    if (aimed.current !== startedFor) {
      // The owner moved on while Git worked: the new checkout must not steal the bar or launch.
      created.current = null;
      last.current = null;
      const repoName =
        destination.repoPath.split("/").filter(Boolean).pop() ?? destination.repoPath;
      setCreateError(`Worktree created in ${repoName}. Pick it from the project menu.`);
      return;
    }
    // The new checkout joins the rail and becomes the target before the agents start in it.
    if (args.onPickProject(path) === false) {
      setCreateError(AIM_FAILED_COPY);
      return;
    }
    // Setup runs in its own tab before any agent starts. The aim may follow that tab onto the
    // new checkout, so it is re-checked against the new path afterwards, not against `startedFor`.
    const outcome = await (args.setup ?? runWorktreeSetup)({
      repoPath: destination.repoPath,
      worktreePath: path,
      copyShared: true,
    });
    created.current = null;
    last.current = null;
    setChosen({ key: currentPath, destination: { kind: "existing", path } });
    const setupRan = outcome.kind === "ok";
    if (outcome.kind === "failed") {
      setCreateError(SETUP_FAILED_COPY);
      return;
    }
    if (outcome.kind === "denied") {
      setCreateError(SETUP_DENIED_COPY);
      return;
    }
    if (outcome.kind === "invalid") {
      setCreateError(`${SETUP_INVALID_COPY} ${outcome.message}`);
      return;
    }
    // Still on the starting project means the pick has not rendered yet: nobody moved away.
    if (setupRan && aimed.current !== path && aimed.current !== startedFor) {
      setCreateError(SETUP_AIM_MOVED_COPY);
      return;
    }
    if (plan.steps.includes("launch")) args.onRun(agentIds);
  }

  return {
    destination,
    setDestination: (next) => {
      created.current = null;
      setCreateError(null);
      setChosen({ key: currentPath, destination: next });
    },
    creating,
    createError,
    chip,
    execute,
    retry: () => {
      if (last.current === null) return false;
      void execute(last.current.mode, last.current.ids);
      return true;
    },
  };
}
