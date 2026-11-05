import type { RailWorktreeGroup } from "../agent-rail-model";
import { Badge } from "../controls/badge";
import type { RailGroup, RailItem } from "../rail-view-model";
import { focusCheckout } from "../worktree-card";
import { ProjectRailCheckout } from "./project-rail-checkout";
import { rowCommands } from "./project-rail-commands";
import { ProjectRailHeader } from "./project-rail-header";
import { selectRailItem, type RailSelection } from "./project-rail-model";
import { ProjectRailRow } from "./project-rail-row";
import type { ProjectCommands, ProjectDeps } from "./project-rail-project-commands";
import { toggleProjectFolded } from "./project-rail-state";
import { RememberedRailRow } from "./remembered-row";
import { rememberedRowMatches, type RememberedRowModel } from "./remembered-rows";
import type { RememberedPane } from "../../lib/session-schema";
import { normalizeWorkspacePath } from "../../lib/workspace-label";
import { projectLines } from "./project-rail-layout";

const noop = (): void => {};

/** What every row of the list needs besides its own item. */
export interface RailRowEnv {
  /** The one row Tab reaches. */
  readonly tabStopId: string | undefined;
  /** The wrapper the keyboard last stood on: its hover buttons are in the Tab order too. */
  readonly activeId: string | null;
  readonly pinned: ReadonlySet<string>;
  readonly selection: RailSelection;
  readonly deps: ProjectDeps;
  /** Each shown project's header commands, by project key. */
  readonly projects: ReadonlyMap<string, ProjectCommands>;
  /** Each project's checkouts in the order the shipped rail drew them, rowless ones included. */
  readonly checkouts: ReadonlyMap<string, readonly RailWorktreeGroup[]>;
  /** While a search is set the list shows matches only: no checkout line stands in for none. */
  readonly searching: boolean;
  /**
   * `stageLauncher`: the folder the launcher that is up is aimed at (normalized), else null. The
   * project holding it reads as selected and ends in a forward arrow (LAU-08).
   */
  readonly launcherTarget: string | null;
  /** `stageLauncher` only: the remembered rows of each project, with what their presses do. */
  readonly remembered?: {
    readonly rows: ReadonlyMap<string, readonly RememberedRowModel[]>;
    readonly query: string;
    readonly onResume: (pane: RememberedPane) => void;
    readonly onForget: (pane: RememberedPane) => void;
  };
}

/** One live row, wired to the host's callbacks. */
function RailRow({
  item,
  env,
  named,
  archived = false,
  nested = false,
}: {
  readonly item: RailItem;
  readonly env: RailRowEnv;
  /** Outside By project a row names its own project (LAY-3). */
  readonly named: boolean;
  /** A row of the Archived section: no pin, "Unarchive" for archive. */
  readonly archived?: boolean;
  /** A row under a linked worktree's label line. */
  readonly nested?: boolean;
}) {
  return (
    <ProjectRailRow
      item={item}
      tabStop={item.id === env.tabStopId}
      pinned={env.pinned.has(item.id)}
      archived={archived}
      nested={nested}
      commands={rowCommands(item, env.deps, archived)}
      projectName={named ? item.project : undefined}
      onSelect={() => selectRailItem(item, env.selection)}
    />
  );
}

export function RailRows({
  items,
  env,
  named,
  archived = false,
}: {
  readonly items: readonly RailItem[];
  readonly env: RailRowEnv;
  /** Outside By project a row names its own project (LAY-3). */
  readonly named: boolean;
  /** The rows of the Archived section: no pin, "Unarchive" for archive. */
  readonly archived?: boolean;
}) {
  return (
    <>
      {items.map((item) => (
        <RailRow key={item.id} item={item} env={env} named={named} archived={archived} />
      ))}
    </>
  );
}

/** Whether the launcher that is up is aimed at one of the project's checkouts. */
function aimsAt(checkouts: readonly RailWorktreeGroup[], target: string | null): boolean {
  return (
    target !== null &&
    checkouts.some(
      (checkout) =>
        normalizeWorkspacePath(checkout.path) === target ||
        normalizeWorkspacePath(checkout.repositoryPath) === target,
    )
  );
}

/**
 * One project: its header, then what it holds unless it is folded (`projectLines`): the primary
 * checkout's rows, then each linked worktree's label line with its rows nested under it. An empty
 * project is its header alone.
 */
export function ProjectSection({
  group,
  folded,
  env,
}: {
  readonly group: RailGroup;
  readonly folded: boolean;
  readonly env: RailRowEnv;
}) {
  const { onFocusPane, onSelectTab } = env.selection;
  const checkouts = env.checkouts.get(group.key) ?? [];
  const remembered = (env.remembered?.rows.get(group.key) ?? []).filter((row) =>
    rememberedRowMatches(row, group.label, env.remembered?.query ?? ""),
  );
  const lines = folded
    ? []
    : projectLines({
        items: group.items,
        remembered: env.remembered === undefined ? [] : remembered,
        checkouts,
        searching: env.searching,
      });
  const firstCheckout = checkouts[0];
  // As the shipped header: a press focuses the project (its active checkout, else the first
  // with something open) and then folds or unfolds it.
  const focusProject = (): void => {
    const target =
      checkouts.find((checkout) => checkout.active) ??
      checkouts.find((checkout) => checkout.entries.length > 0);
    // `stageLauncher`: a launcher that is up aims itself at the pressed project instead of
    // moving focus to one of its panes, which would dismiss the launcher.
    const aim = target ?? checkouts[0];
    if (aim !== undefined && env.deps.cardActions?.onRetargetLauncher?.(aim.path) === true) return;
    if (target !== undefined) {
      focusCheckout(target, onFocusPane, onSelectTab);
    }
  };
  return (
    <section
      aria-label={group.label}
      className="mb-(--space-group-sm) flex flex-col gap-(--space-list)"
    >
      <ProjectRailHeader
        group={group}
        markPath={firstCheckout?.repositoryPath ?? firstCheckout?.path ?? null}
        folded={folded}
        launcherTarget={aimsAt(checkouts, env.launcherTarget)}
        commands={env.projects.get(group.key) as ProjectCommands}
        active={env.activeId === `project:${group.key}`}
        agentDisabled={env.deps.agentDisabled}
        onToggle={() => {
          focusProject();
          toggleProjectFolded(group.key);
        }}
      />
      {lines.map((line) => {
        if (line.kind === "item") {
          return (
            <RailRow
              key={line.item.id}
              item={line.item}
              env={env}
              named={false}
              nested={line.nested}
            />
          );
        }
        if (line.kind === "remembered") {
          return (
            <RememberedRailRow
              key={`remembered:${line.row.pane.id}`}
              row={line.row}
              nested={line.nested}
              onResume={env.remembered?.onResume ?? noop}
              onForget={env.remembered?.onForget ?? noop}
            />
          );
        }
        return (
          <ProjectRailCheckout
            key={`checkout:${line.checkout.key}`}
            project={group.label}
            checkout={line.checkout}
            active={env.activeId === `checkout:${line.checkout.key}`}
            actions={env.deps.cardActions}
            onFocusPane={onFocusPane}
            onSelectTab={onSelectTab}
          />
        );
      })}
    </section>
  );
}

/** A status or time bucket: a plain head with its count over rows that name their project. */
export function FlatSection({
  group,
  env,
}: {
  readonly group: RailGroup;
  readonly env: RailRowEnv;
}) {
  return (
    <section
      aria-label={group.label}
      className="mb-(--space-group-sm) flex flex-col gap-(--space-list)"
    >
      <h3 className="flex h-(--row-24) items-center gap-(--space-icon-label) px-(--space-pad-row) text-xs leading-(--leading-meta) font-normal text-(--text-faint)">
        <span className="min-w-0 truncate">{group.label}</span>
        <Badge variant="secondary" className="tabular-nums">
          {group.count}
        </Badge>
      </h3>
      <RailRows items={group.items} env={env} named />
    </section>
  );
}
