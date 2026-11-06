/**
 * How each worktree's last setup ended (R5: window-scoped signal). Main is the source of
 * truth: the store is seeded from `repo_setup_outcomes` and updated by `repo-setup:finished`,
 * which main broadcasts to every window when a setup pane's shell exits.
 */
import { signal } from "@preact/signals";
import { listen, type UnlistenFn } from "../host/bridge";
import { repoSetupOutcomes, type RepoSetupOutcome } from "../host/repo-config-host";

const FINISHED_EVENT = "repo-setup:finished";

export interface SetupFinished {
  readonly worktreePath: string;
  readonly state: "ok" | "failed";
  readonly exitCode?: number;
}

export const setupOutcomes = signal<Readonly<Record<string, RepoSetupOutcome>>>({});

const waiters = new Map<string, Set<(finished: SetupFinished) => void>>();

export function recordSetupOutcome(worktreePath: string, outcome: RepoSetupOutcome): void {
  setupOutcomes.value = { ...setupOutcomes.value, [worktreePath]: outcome };
}

/** True when the worktree's last setup failed, so its row carries the mark. */
export function setupFailed(worktreePath: string): boolean {
  return setupOutcomes.value[worktreePath]?.state === "failed";
}

/** One `repo-setup:finished` broadcast from main. */
export function applySetupFinished(finished: SetupFinished): void {
  recordSetupOutcome(finished.worktreePath, {
    state: finished.state,
    ...(finished.exitCode === undefined ? {} : { exitCode: finished.exitCode }),
    at: Date.now(),
  });
  for (const resolve of waiters.get(finished.worktreePath) ?? []) resolve(finished);
}

/**
 * Resolves with the next `finished` for this worktree. Register it BEFORE the setup pane is
 * spawned: a short script can exit before the caller gets to await.
 */
export function waitForSetupFinished(worktreePath: string): {
  readonly promise: Promise<SetupFinished>;
  cancel(): void;
} {
  let settle: (finished: SetupFinished) => void = () => {};
  const promise = new Promise<SetupFinished>((resolve) => {
    settle = resolve;
  });
  const set = waiters.get(worktreePath) ?? new Set();
  set.add(settle);
  waiters.set(worktreePath, set);
  const cancel = () => {
    set.delete(settle);
    if (set.size === 0) waiters.delete(worktreePath);
  };
  return { promise: promise.finally(cancel), cancel };
}

/** Seed from main and follow its broadcasts. Returns the unsubscribe. */
export async function initSetupOutcomes(): Promise<UnlistenFn> {
  const unlisten = await listen<SetupFinished>(FINISHED_EVENT, ({ payload }) =>
    applySetupFinished(payload),
  );
  try {
    setupOutcomes.value = { ...(await repoSetupOutcomes()), ...setupOutcomes.value };
  } catch {
    // The rail then shows no marks; the next finished event repairs it.
  }
  return unlisten;
}

export function resetSetupOutcomesForTests(): void {
  setupOutcomes.value = {};
  waiters.clear();
}
