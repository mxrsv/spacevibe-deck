/**
 * What happens after a worktree is created: copy the repo's shared files, ask once whether its
 * setup may run, run it in a visible tab, and report how it ended. Callers that start an agent
 * (the launcher bar) wait on the result; the forms start no agent and do not.
 *
 * Main owns every decision with consequences: it reads the config once, hashes the exact
 * script, remembers the answer, and spawns the pane. This module relays what main returned and
 * the owner's answer; it never sends commands.
 */
import { decideRepoSetup, prepareRepoSetup, type CopyReport } from "../host/repo-config-host";
import { repoConfigEnabled } from "./repo-config-enabled";
import { recordSetupOutcome, waitForSetupFinished } from "./setup-outcomes-store";
import type { SetupTrustRequest } from "./setup-trust-request";

export type WorktreeSetupResult =
  | {
      readonly kind: "none" | "unsupported" | "denied" | "ok" | "failed";
      readonly copy?: CopyReport;
    }
  | { readonly kind: "invalid"; readonly message: string };

export interface WorktreeSetupDeps {
  /** Opens the setup pane in its own tab. False when the tab could not be opened. */
  materializeSetupTab(worktreePath: string, runId: string): Promise<boolean>;
  confirmTrust(request: SetupTrustRequest): Promise<boolean>;
}

let wired: WorktreeSetupDeps | null = null;

/** Called once by the app shell, which owns the TabManager and the dialog. */
export function configureWorktreeSetup(deps: WorktreeSetupDeps | null): void {
  wired = deps;
}

export async function runWorktreeSetup(
  input: { repoPath: string; worktreePath: string; copyShared: boolean },
  deps: WorktreeSetupDeps | null = wired,
): Promise<WorktreeSetupResult> {
  if (!repoConfigEnabled() || deps === null) return { kind: "none" };
  let prepared;
  try {
    prepared = await prepareRepoSetup(input);
  } catch (cause) {
    return {
      kind: "invalid",
      message: cause instanceof Error ? cause.message : "Setup could not start",
    };
  }
  const { copy } = prepared;
  switch (prepared.kind) {
    case "none":
      return { kind: "none", copy };
    case "unsupported-platform":
      return { kind: "unsupported", copy };
    case "invalid":
      return {
        kind: "invalid",
        message: prepared.errors[0]?.message ?? "The repo config is invalid",
      };
    case "needs-trust": {
      const allow = await deps.confirmTrust({
        runId: prepared.runId,
        root: prepared.root,
        commands: prepared.commands,
        source: prepared.source,
      });
      const decision = await decideRepoSetup(prepared.runId, allow).catch(
        () => ({ ok: false }) as const,
      );
      if (!allow) {
        if (decision.ok)
          recordSetupOutcome(input.worktreePath, { state: "denied", at: Date.now() });
        return { kind: "denied", copy };
      }
      if (!decision.ok)
        return { kind: "invalid", message: "That setup run is no longer available" };
      return runPane(deps, input.worktreePath, prepared.runId, copy);
    }
    case "ready":
      return runPane(deps, input.worktreePath, prepared.runId, copy);
  }
}

async function runPane(
  deps: WorktreeSetupDeps,
  worktreePath: string,
  runId: string,
  copy: CopyReport,
): Promise<WorktreeSetupResult> {
  const finished = waitForSetupFinished(worktreePath);
  let opened = false;
  try {
    opened = await deps.materializeSetupTab(worktreePath, runId);
  } catch {
    opened = false;
  }
  if (!opened) {
    finished.cancel();
    return { kind: "failed", copy };
  }
  const outcome = await finished.promise;
  return { kind: outcome.state, copy };
}
