import { useEffect } from "preact/hooks";
import type { MaterializeIntent } from "../terminal/tab-materialize";
import { repoConfigEnabled } from "./repo-config-enabled";
import { initSetupOutcomes } from "./setup-outcomes-store";
import { SetupTrustDialog } from "./setup-trust-dialog";
import { confirmSetupTrust } from "./setup-trust-request";
import { configureWorktreeSetup } from "./worktree-setup";

/**
 * The window-level pieces of repo setup, mounted once in the app shell: the trust dialog, the
 * outcome subscription, and the link from "run this worktree's setup" to the tab manager.
 * Renders nothing and subscribes to nothing while the switch is off.
 */
export function RepoConfigShell({
  materialize,
}: {
  readonly materialize: (intent: MaterializeIntent) => Promise<boolean>;
}) {
  const enabled = repoConfigEnabled();
  useEffect(() => {
    if (!enabled) return;
    configureWorktreeSetup({
      confirmTrust: confirmSetupTrust,
      materializeSetupTab: (worktreePath, runId) =>
        materialize({
          layout: null,
          cwds: [worktreePath],
          workspacePath: worktreePath,
          setupRun: runId,
        }),
    });
    const unlisten = initSetupOutcomes().catch(() => () => {});
    return () => {
      configureWorktreeSetup(null);
      void unlisten.then((stop) => stop());
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `materialize` closes over the shell's TabManager ref and never changes meaning
  }, [enabled]);
  return enabled ? <SetupTrustDialog /> : null;
}
