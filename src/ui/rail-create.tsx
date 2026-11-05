import { useState } from "preact/hooks";
import { available as worktreeHostAvailable } from "../host/worktree-host";
import { routeWorktreeToLauncher } from "../launcher/stage-launcher-worktree-request";
import { activeTabIndex, tabViews } from "../terminal/tabs-store";
import { workspaceLabel } from "../lib/workspace-label";
import type { RailStreamGroup, RailWorktreeGroup } from "./agent-rail-model";
import type { NewPaneDropDeps } from "./new-pane-drag";
import { launchAgent } from "./project-rail/project-rail-commands";
import { RailCreateRow, type RailCreateVariant } from "./rail-create-row";
import { addFolderToRail } from "./rail-add-folder";
import { RailWorktreeForm, type RailRepository } from "./rail-worktree-form";
import { whereOf } from "./worktree-card-row";
import type { CardActions } from "./worktree-card-menus";

/**
 * The rail's create row and what its three verbs target (DL-27.14, amended
 * 2026-10-08). Mounted by `AgentRail` under the identity row in the expanded
 * tree and above the avatars in the collapsed column, so both variants read the
 * same focused checkout from the same stream.
 *
 * Electron only — `AgentRail` routes Tauri to `RepositoryRail`, which keeps its
 * pinned `New Workspace`.
 */

export interface RailCreateProps {
  readonly variant: RailCreateVariant;
  readonly stream: readonly RailStreamGroup[];
  /** `onOpenAgentLauncher` is the launch page; unwired (gallery), `Agent` opens the board. */
  readonly actions?: CardActions;
  readonly onOpenBoard: () => void;
  readonly disabled?: boolean;
  readonly newPaneDrop?: NewPaneDropDeps;
}

export interface FocusedCheckout {
  readonly project: string;
  readonly group: RailWorktreeGroup;
}

/** The checkout holding the focused pane (RAIL1); none when a browser or dock surface has focus. */
export function focusedCheckout(stream: readonly RailStreamGroup[]): FocusedCheckout | null {
  for (const cluster of stream) {
    const group = cluster.worktrees.find((worktree) => worktree.active);
    if (group !== undefined) {
      return { project: cluster.project, group };
    }
  }
  return null;
}

/** The active tab's workspace — the target when no pane is focused. */
export function activeTabWorkspace(): string | null {
  return tabViews.value[activeTabIndex.value]?.workspacePath ?? null;
}

/** The git repositories the rail shows, each once, by the path the form branches from. */
export function railRepositories(stream: readonly RailStreamGroup[]): RailRepository[] {
  const seen = new Set<string>();
  const repositories: RailRepository[] = [];
  for (const cluster of stream) {
    const checkout = cluster.worktrees.find((worktree) => worktree.labelled);
    if (checkout !== undefined && !seen.has(checkout.repositoryPath)) {
      seen.add(checkout.repositoryPath);
      repositories.push({ path: checkout.repositoryPath, label: cluster.project });
    }
  }
  return repositories;
}

export function RailCreate({
  variant,
  stream,
  actions,
  onOpenBoard,
  disabled,
  newPaneDrop,
}: RailCreateProps) {
  const [form, setForm] = useState<HTMLElement | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const focused = focusedCheckout(stream);
  const workspace = focused === null ? activeTabWorkspace() : null;
  const agentPath = focused?.group.path ?? workspace;
  const agentWhere =
    focused !== null
      ? whereOf(focused.project, focused.group)
      : workspace !== null
        ? workspaceLabel(workspace)
        : null;

  const openAgent = (): void => launchAgent(agentPath, actions, onOpenBoard);

  const repositories = railRepositories(stream);
  const initialRepo =
    focused?.group.labelled === true
      ? focused.group.repositoryPath
      : (repositories[0]?.path ?? null);

  const worktreeProject = repositories.find((repository) => repository.path === initialRepo)?.label;

  const pickFolder = (): void => {
    setNotice(null);
    void addFolderToRail().then(setNotice);
  };

  return (
    <>
      <RailCreateRow
        variant={variant}
        agentTitle={
          agentWhere === null
            ? "Open a workspace — or drag onto a pane to add an agent there"
            : `New agent in ${agentWhere} — or drag onto a pane`
        }
        worktreeTitle={
          worktreeProject === undefined ? undefined : `New worktree in ${worktreeProject}`
        }
        disabled={disabled}
        newPaneDrop={newPaneDrop}
        worktreeOpen={form !== null}
        onAgent={openAgent}
        onWorktree={
          worktreeHostAvailable
            ? (trigger) => {
                setNotice(null);
                // With the launcher on, the bar is the one place a worktree is made (LW-7).
                if (routeWorktreeToLauncher(initialRepo)) return;
                setForm((open) => (open === null ? trigger : null));
              }
            : undefined
        }
        onFolder={pickFolder}
      />
      {notice !== null && (
        <p class="rail-create__notice" role="alert">
          {notice}
        </p>
      )}
      {form !== null && (
        <RailWorktreeForm
          anchor={form}
          side={variant === "column" ? "right" : "below"}
          repositories={repositories}
          initialRepo={initialRepo}
          onClose={() => setForm(null)}
        />
      )}
    </>
  );
}
