/**
 * Prepare, decide and report for the setup a new worktree runs.
 *
 * `prepare` reads the repo's config once, copies the shared files, and either answers
 * `ready` (this exact script was allowed before) or `needs-trust` with the exact commands
 * to show. `decide` records the owner's choice for a run main issued. The spawn itself is
 * the pty layer's job: it takes the run through `runs.take`.
 */
import path from "node:path";
import { resolveRoot } from "../fs/path-guard";
import { findCheckout } from "../git/git-dir";
import { readRepoConfig, type RepoConfig } from "../repo-config/repo-config-file";
import { copySharedFiles, EMPTY_COPY_REPORT, type CopyReport } from "./shared-files-copy";
import { buildSnapshot, createRunRegistry, type RunRegistry } from "./setup-snapshot";
import {
  createSetupTrustStore,
  type SetupOutcome,
  type SetupSource,
  type SetupTrustStore,
} from "./setup-trust-store";
import type { IgnoreClassifier } from "../git/ignore-classifier";

export interface PrepareInput {
  readonly repoPath: unknown;
  readonly worktreePath: unknown;
  readonly copyShared: unknown;
}

export type PrepareResult =
  | { readonly kind: "none"; readonly copy: CopyReport }
  | { readonly kind: "invalid"; readonly errors: RepoConfig["errors"]; readonly copy: CopyReport }
  | { readonly kind: "unsupported-platform"; readonly copy: CopyReport }
  | {
      readonly kind: "needs-trust";
      readonly runId: string;
      readonly root: string;
      readonly commands: readonly string[];
      readonly source: SetupSource;
      readonly copy: CopyReport;
    }
  | { readonly kind: "ready"; readonly runId: string; readonly copy: CopyReport };

export type DecideResult =
  { readonly ok: true; readonly persisted: boolean } | { readonly ok: false };

export interface RepoSetupService {
  readonly runs: RunRegistry;
  readonly trust: SetupTrustStore;
  prepare(input: PrepareInput): Promise<PrepareResult>;
  decide(input: { runId: unknown; allow: unknown }): Promise<DecideResult>;
  outcomes(): Promise<Record<string, SetupOutcome>>;
}

export interface RepoSetupDeps {
  readonly userData: string;
  readonly platform?: NodeJS.Platform;
  readonly classifier?: IgnoreClassifier;
  readonly now?: () => number;
}

/** Both folders are the top of checkouts that share one git directory. */
function sameRepository(root: string, worktree: string): boolean {
  const a = findCheckout(root);
  const b = findCheckout(worktree);
  return (
    a !== null && b !== null && a.top === root && b.top === worktree && a.commonDir === b.commonDir
  );
}

export function createRepoSetupService(deps: RepoSetupDeps): RepoSetupService {
  const platform = deps.platform ?? process.platform;
  const now = deps.now ?? Date.now;
  const runs = createRunRegistry(path.join(deps.userData, "repo-setup", "runs"));
  const trust = createSetupTrustStore(deps.userData, now);

  return {
    runs,
    trust,
    async prepare({ repoPath, worktreePath, copyShared }) {
      const root = typeof repoPath === "string" ? resolveRoot(repoPath) : null;
      const worktree = typeof worktreePath === "string" ? resolveRoot(worktreePath) : null;
      if (
        root === null ||
        worktree === null ||
        root === worktree ||
        !sameRepository(root, worktree)
      ) {
        throw new Error("The worktree does not belong to this repository");
      }
      const config = await readRepoConfig(root);
      if (config.effective === null) {
        return { kind: "invalid", errors: config.errors, copy: EMPTY_COPY_REPORT };
      }
      const copy =
        copyShared === true && config.effective.sharedFiles.length > 0
          ? await copySharedFiles({
              root,
              worktree,
              patterns: config.effective.sharedFiles,
              classifier: deps.classifier,
            })
          : EMPTY_COPY_REPORT;
      const commands = config.effective.setup;
      if (commands.length === 0) return { kind: "none", copy };
      if (platform === "win32") return { kind: "unsupported-platform", copy };

      const source: SetupSource = config.origin.setup ?? "shared";
      const trusted = await trust.isTrusted(root, buildSnapshot(commands).hash);
      const run = await runs.register({
        root,
        worktreePath: worktree,
        commands,
        source,
        allowed: trusted,
      });
      return trusted
        ? { kind: "ready", runId: run.id, copy }
        : { kind: "needs-trust", runId: run.id, root, commands: run.commands, source, copy };
    },

    async decide({ runId, allow }) {
      if (typeof allow !== "boolean") return { ok: false };
      if (!allow) {
        const run = await runs.deny(runId);
        if (run === null) return { ok: false };
        trust.setOutcome(run.worktreePath, { state: "denied", at: now() });
        return { ok: true, persisted: true };
      }
      const run = runs.allow(runId);
      if (run === null) return { ok: false };
      const { persisted } = await trust.trust(run.root, run.hash, run.source);
      return { ok: true, persisted };
    },

    outcomes: () => trust.outcomes(),
  };
}
