import { FolderAddIcon } from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useState } from "preact/hooks";
import { stageLauncherEnabled } from "../../launcher/stage-launcher-enabled";
import type { AgentRailView, RailWorktreeGroup } from "../agent-rail-model";
import { Button } from "../controls/button";
import { DeckIcon, GLYPH_FEATURE } from "../controls/deck-icon";
import { buildRailView } from "../rail-view-model";
import {
  forgetRailFocus,
  RAIL_STOPS,
  recoverRailFocus,
  rememberRailFocus,
} from "./project-rail-focus";
import { isRailItemFocused, type RailSelection } from "./project-rail-model";
import { displayedItems, projectLines } from "./project-rail-layout";
import { ArchivedSection, HiddenSection } from "./project-rail-parked";
import { projectCommandsFor, type ProjectDeps } from "./project-rail-project-commands";
import { FlatSection, ProjectSection, type RailRowEnv } from "./project-rail-sections";
import type { RememberedPane } from "../../lib/session-schema";
import { normalizeWorkspacePath } from "../../lib/workspace-label";
import {
  rememberedRowMatches,
  rememberedRowsByProject,
  type RememberedRowModel,
} from "./remembered-rows";
import {
  foldedProjects,
  railNow,
  railViewState,
  runRailClock,
  setRailQuery,
  showArchived,
} from "./project-rail-state";

/** While a search is set no project is folded: every one with a match shows it. */
const NO_FOLDS: ReadonlySet<string> = new Set();

/** A repository can stand as a live cluster and a remembered twin; the project is both. */
function checkoutsByProject(
  view: AgentRailView,
): ReadonlyMap<string, readonly RailWorktreeGroup[]> {
  const byKey = new Map<string, RailWorktreeGroup[]>();
  for (const cluster of view.stream) {
    byKey.set(cluster.orderKey, [...(byKey.get(cluster.orderKey) ?? []), ...cluster.worktrees]);
  }
  return byKey;
}

/** A project's remembered rows that the rail search keeps. */
function matchingRemembered(
  rows: readonly RememberedRowModel[] | undefined,
  project: string,
  query: string,
): readonly RememberedRowModel[] {
  return (rows ?? []).filter((row) => rememberedRowMatches(row, project, query));
}

/** The remembered agent panes the rail lists, dimmed, under their projects (`stageLauncher`). */
export interface RememberedRail {
  readonly panes: readonly RememberedPane[];
  /** A press on a row: resume it, else start it fresh. */
  readonly onResume: (pane: RememberedPane) => void;
  /** Its ✕: forget it. */
  readonly onForget: (pane: RememberedPane) => void;
  /**
   * The folder the launcher that is up is aimed at, else null (LAU-08): the project holding it
   * reads as selected and ends in a forward arrow, wherever the launcher stands.
   */
  readonly launcherTarget?: string | null;
}

export interface ProjectRailProps extends RailSelection, ProjectDeps {
  /** The view `AgentRail` already builds, so the two rails cannot disagree about it. */
  readonly view: AgentRailView;
  /** Absent with the switch off: no remembered row is drawn. */
  readonly remembered?: RememberedRail;
}

/**
 * Up and down walk the list (Home and End jump to its ends), and Enter presses a row; on a
 * header or a section head it is the button's own press. Local to the list on purpose: a
 * bare key is the terminal's, so nothing here listens on the window.
 */
function onListKeyDown(event: KeyboardEvent): void {
  const target = event.target;
  // A chord is the keymap's (⌘⌥↑ focuses a pane, ⌘⇧↵ is a binding): only the bare key walks.
  if (
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.shiftKey ||
    !(target instanceof HTMLElement) ||
    !target.matches(RAIL_STOPS)
  ) {
    return;
  }
  if (event.key === "Enter" && target.matches("[data-rail-row]")) {
    // The press below is the one selection; the click Enter would add is cancelled.
    event.preventDefault();
    target.click();
    return;
  }
  if (!(event.currentTarget instanceof HTMLElement)) {
    return;
  }
  const stops = [...event.currentTarget.querySelectorAll<HTMLElement>(RAIL_STOPS)];
  const at = stops.indexOf(target);
  const next =
    event.key === "ArrowDown"
      ? stops[at + 1]
      : event.key === "ArrowUp"
        ? stops[at - 1]
        : event.key === "Home"
          ? stops[0]
          : event.key === "End"
            ? stops[stops.length - 1]
            : undefined;
  if (next !== undefined) {
    event.preventDefault();
    next.focus();
  }
}

/**
 * The project-first rail's list (spec LAY-1..LAY-4), mounted by `AgentRail` behind the
 * `projectRail` release switch in place of its cluster list.
 */
export function ProjectRail({
  view,
  onFocusPane,
  onSelectTab,
  remembered,
  ...deps
}: ProjectRailProps) {
  useEffect(() => runRailClock(), []);
  const state = railViewState.value;
  const searching = state.query.trim() !== "";
  const byProject = state.grouping === "project";
  // The user's folds are kept aside, so clearing a search brings them back.
  const folded = searching || !byProject ? NO_FOLDS : foldedProjects.value;
  // The row the keyboard last stood on: it keeps the Tab stop (and its buttons) while it lives.
  const [activeId, setActiveId] = useState<string | null>(null);
  // The memo reads the clock once, as the shipped rail's does. Only time buckets age, so only
  // that grouping follows the ticking clock; the others never rebuild on a tick.
  const clock = state.grouping === "time" ? railNow.value : 0;
  const model = useMemo(
    () => buildRailView(view, state, clock === 0 ? Date.now() : clock),
    [view, state, clock],
  );
  const checkouts = checkoutsByProject(view);
  const rememberedRows =
    remembered === undefined || !byProject
      ? undefined
      : rememberedRowsByProject(remembered.panes, checkouts);
  // The rows in the order they are drawn (a linked worktree's nest under its label line), so the
  // Tab stop falls on the first one the eye sees.
  const rows = model.groups
    .filter((group) => !folded.has(group.key))
    .flatMap((group) =>
      byProject
        ? displayedItems(
            projectLines({
              items: group.items,
              remembered: matchingRemembered(
                rememberedRows?.get(group.key),
                group.label,
                state.query,
              ),
              checkouts: checkouts.get(group.key) ?? [],
              searching,
            }),
          )
        : group.items,
    );
  // One Tab stop for all rows: where the keyboard last was (an archived row included), else the
  // focused row, else the first.
  const tabStopId = (
    [...rows, ...(showArchived.value ? model.archived : [])].find((item) => item.id === activeId) ??
    rows.find(isRailItemFocused) ??
    rows[0]
  )?.id;
  const env: RailRowEnv = {
    tabStopId,
    activeId,
    pinned: state.pinned,
    selection: { onFocusPane, onSelectTab },
    deps,
    projects: byProject ? projectCommandsFor(model.groups, view.stream, deps) : new Map(),
    checkouts,
    searching,
    launcherTarget:
      remembered?.launcherTarget == null || !byProject
        ? null
        : normalizeWorkspacePath(remembered.launcherTarget),
    // Remembered panes have no state to bucket by: they show By project only.
    remembered:
      remembered === undefined || rememberedRows === undefined
        ? undefined
        : {
            rows: rememberedRows,
            query: state.query,
            onResume: remembered.onResume,
            onForget: remembered.onForget,
          },
  };
  // A row that archived, hid or closed took the keyboard with it: hand it to a neighbour.
  useEffect(recoverRailFocus);
  return (
    <section
      aria-label="Open agents"
      onKeyDown={onListKeyDown}
      onBlurCapture={(event: FocusEvent) => {
        // Focus that went to an element of its own (the terminal, another field) is not lost,
        // and a later close must not pull it back here. A popup of the rail's keeps the memory,
        // and so does a removal, which leaves no related target.
        const { relatedTarget: next, currentTarget } = event;
        if (
          next instanceof Element &&
          currentTarget instanceof Node &&
          !currentTarget.contains(next) &&
          next.closest('[role="menu"],[role="dialog"],[role="listbox"]') === null
        ) {
          forgetRailFocus();
        }
      }}
      onFocusCapture={(event: FocusEvent) => {
        const { target, currentTarget } = event;
        if (!(target instanceof Element) || !(currentTarget instanceof HTMLElement)) {
          return;
        }
        rememberRailFocus(currentTarget, target);
        const owner = target.closest("[data-rail-item]");
        if (owner !== null) {
          setActiveId(owner.getAttribute("data-rail-item"));
        }
      }}
      // 8 in on the left, and 2 on the right beside the list's 6px scrollbar gutter: the column's insets.
      className="ui-preset min-w-0 bg-transparent pt-(--space-2) pr-(--space-2) pb-(--space-group-sm) pl-(--space-in-lg)"
    >
      {model.groups.map((group) =>
        byProject ? (
          <ProjectSection key={group.key} group={group} folded={folded.has(group.key)} env={env} />
        ) : (
          <FlatSection key={group.key} group={group} env={env} />
        ),
      )}
      {model.groups.length === 0 && !searching && stageLauncherEnabled() ? (
        // First run (spec LCH-7): no project and no live tab, so say where projects will appear.
        // The mock's empty state (`launcher.js:266`): a faint 16 glyph over one centred line.
        <p className="flex flex-col items-center justify-center gap-(--space-in-lg) p-(--space-section) text-center text-xs text-(--text-faint)">
          <DeckIcon icon={FolderAddIcon} size={GLYPH_FEATURE} />
          Projects you open land here
        </p>
      ) : model.groups.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-(--space-pad-row) py-(--space-24) text-center text-xs text-(--text-faint)">
          <p>{searching ? "No sessions match" : "Nothing here"}</p>
          {searching ? (
            <Button variant="outline" size="sm" onClick={() => setRailQuery("")}>
              Clear search
            </Button>
          ) : null}
        </div>
      ) : null}
      <ArchivedSection items={model.archived} env={env} />
      <HiddenSection projects={model.hidden} />
    </section>
  );
}
