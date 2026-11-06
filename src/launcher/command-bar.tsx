import {
  Alert02Icon,
  ArrowDown01Icon,
  CornerDownLeftIcon,
  Download04Icon,
  FolderOpenIcon,
} from "@hugeicons/core-free-icons";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { AgentOption } from "../lib/agent-catalog";
import type { LaunchCommandChoices } from "../lib/launch-command";
import type { AgentLaunchPlacement } from "../terminal/agent-launch-target";
import { Button } from "../ui/controls/button";
import { DeckIcon, GLYPH_ROW } from "../ui/controls/deck-icon";
import { Input } from "../ui/controls/input";
import { Chord } from "../ui/blocks/chord";
import { Kbd } from "../ui/controls/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/controls/tooltip";
import { destinationFromRow } from "./bar-destination";
import { BRANCH_GLYPH } from "./bar-glyphs";
import { removalKey, useBarRemovalView } from "./bar-removal-controls";
import { buildBarResults, type BarRow } from "./bar-results";
import { useRepoBranchPrefix } from "../repo-config/repo-config-store";
import { effectiveScopes, isListOpen, toggleScope, type BarScope } from "./bar-scopes";
import { AgentChip } from "./command-bar-agent-chip";
import {
  filterAgents,
  reduceMenuKey,
  resolveDefaultPick,
  runnableIds,
  togglePick,
  type CommandBarProject,
} from "./command-bar-model";
import { CommandBarPlacement } from "./command-bar-placement";
import { CommandBarProjectLogo } from "./command-bar-project-logo";
import { CommandBarCheckoutMenu } from "./command-bar-checkout-menu";
import { CommandBarProjectMenu } from "./command-bar-project-menu";
import { BAR_RESULTS_ID, barRowId, CommandBarResults } from "./command-bar-results";
import { CommandBarScopes } from "./command-bar-scopes";
import { useBarDestination } from "./use-bar-destination";
import { useMenuDismiss } from "./use-menu-dismiss";
import {
  DEFAULT_BAR_WORKTREE_HOST,
  useBarWorktrees,
  type BarWorktreeHost,
} from "./use-bar-worktrees";
import "./command-bar.css";

const DEFAULT_OPEN_FOLDER_KEYS: readonly string[] = ["⌘", "O"];
const DEFAULT_OTHER_PLACEMENT_KEYS: readonly string[] = ["⌘", "↵"];
const FILTER_FIELD_LABEL = "Search agents, projects, branches";
const NAME_FIELD_LABEL = "New branch name";

export interface CommandBarProps {
  /** Every project, most recent first. Empty is first run. */
  readonly projects: readonly CommandBarProject[];
  /** The target project's path; null while there is none. */
  readonly currentPath: string | null;
  /** The quick agents, in the order Settings → Agents gives them. */
  readonly agents: readonly AgentOption[];
  /** Each runnable agent's launch commands, keyed by agent id. */
  readonly commands: Readonly<Record<string, LaunchCommandChoices>>;
  /** The agents a visit to this project starts picked: its last-run agent. */
  readonly defaultPick: readonly string[];
  /** The agent the launcher was opened beside, when it was opened from a live space. */
  readonly beside?: string | null;
  /** Opened by the tab strip's `+`: where a split is possible, a run starts at New space (LBX-6). */
  readonly startNewSpace?: boolean;
  /** Key caps of the run that lands in the other placement, as the platform writes them. */
  readonly otherPlacementKeys?: readonly string[];
  /** Over a live space: a floating panel at the stage's top instead of a centred bar. */
  readonly floating?: boolean;
  /** No workspace yet: Open folder and Clone replace the bar, and the chips are disabled. */
  readonly firstRun?: boolean;
  readonly pending?: boolean;
  /** Why the last launch failed before its pane existed. */
  readonly failure?: string | null;
  /** Takes focus, and answers Escape, only while true. */
  readonly active?: boolean;
  /** Key caps of the Open folder shortcut, as the platform writes them. */
  readonly openFolderKeys?: readonly string[];
  /**
   * Run these agents, left to right, each on its default launch command: at the captured target,
   * or in a new space of the target's project (LBX-6).
   */
  readonly onRun: (agentIds: readonly string[], placement: AgentLaunchPlacement) => void;
  /** A "not installed" agent row was chosen: open where agents are installed (LBX-7). */
  readonly onSetUpAgent?: () => void;
  /** Returns false when the bar could not be aimed at the path. */
  readonly onPickProject: (path: string) => boolean | void;
  readonly onOpenFolder: () => void;
  /** Told when the menu's New worktree… is pressed; the bar enters the mode by itself too. */
  readonly onNewWorktree?: () => void;
  readonly onClone: () => void;
  readonly onRetry: () => void;
  /** Escape with nothing left to dismiss in the bar. */
  readonly onClose?: () => void;
  /** The target project's repository root; null hides every worktree and branch row. */
  readonly repoPath?: string | null;
  /** A new value (not the first) puts the bar in new-worktree mode: scope on, filter focused. */
  readonly newWorktreeRequest?: number;
  /** Mounted by the rail's Worktree verb: start in new-worktree mode, then say so. */
  readonly openInNewWorktree?: boolean;
  readonly onOpenedInNewWorktree?: () => void;
  /** The host calls behind worktrees; tests inject their own. */
  readonly worktreeHost?: BarWorktreeHost;
}

const WORKTREE_ROWS: readonly BarRow["kind"][] = ["worktree", "branch", "create-worktree"];

interface PickState {
  readonly key: string;
  readonly ids: readonly string[];
}

/** LCH-5: the start surface's one bar. */
export function CommandBar(props: CommandBarProps) {
  const { agents, commands, projects, currentPath, firstRun = false } = props;
  const repoPath = props.repoPath ?? null;
  const host = props.worktreeHost ?? DEFAULT_BAR_WORKTREE_HOST;
  const active = props.active !== false;
  const current = projects.find((project) => project.path === currentPath) ?? null;

  const filterField = useRef<HTMLElement>(null);
  const openField = useRef<HTMLElement>(null);
  const chip = useRef<HTMLElement>(null);
  const checkoutZone = useRef<HTMLElement>(null);
  const [query, setQuery] = useState("");
  // LBX-16: the chip's two zones each open their own menu.
  const [openMenu, setOpenMenu] = useState<"project" | "checkout" | null>(null);
  const [activeScopes, setActiveScopes] = useState<readonly BarScope[]>([]);
  const [highlight, setHighlight] = useState<number | null>(null);
  // LBX-17: Esc or a press outside the bar hides the result list but keeps what was typed; typing,
  // an arrow, a scope icon or Enter brings it back.
  const [listHidden, setListHidden] = useState(false);
  const bar = useRef<HTMLDivElement>(null);

  // The pick restarts from the default whenever the target project or its default changes.
  const pickKey = `${currentPath ?? ""}|${props.defaultPick.join(",")}`;
  const [pickState, setPickState] = useState<PickState | null>(null);
  const runnable = new Set(runnableIds(agents));
  const defaults = resolveDefaultPick(props.defaultPick, agents);
  const stored = pickState?.key === pickKey ? pickState.ids.filter((id) => runnable.has(id)) : [];
  const picked = stored.length > 0 ? stored : defaults;

  // LBX-6: only a run that can split beside a pane has a second placement. The choice restarts
  // from the opening's default whenever the target or the pane beside it changes.
  const beside = props.beside ?? null;
  const placementKey = `${currentPath ?? ""}|${beside ?? ""}`;
  const [placementState, setPlacementState] = useState<{
    readonly key: string;
    readonly newSpace: boolean;
  } | null>(null);
  const newSpace =
    beside !== null &&
    (placementState?.key === placementKey ? placementState.newSpace : props.startNewSpace === true);
  // The placement of the run in flight: a new worktree's launch reaches onRun after it is created.
  const runPlacement = useRef<AgentLaunchPlacement>("target");

  const scopes = effectiveScopes(activeScopes);
  const listWanted = !firstRun && isListOpen(query, activeScopes);
  const listOpen = listWanted && !listHidden;
  useMenuDismiss(bar, bar, () => {
    if (!listOpen) return;
    setListHidden(true);
    setHighlight(null);
  });
  const needsRepo =
    openMenu === "checkout" ||
    (listOpen && (scopes.includes("worktrees") || scopes.includes("branches")));
  const repo = useBarWorktrees(host, repoPath, needsRepo);
  const branchPrefix = useRepoBranchPrefix(repoPath);
  const dest = useBarDestination({
    host,
    currentPath,
    currentBranch: current?.branch ?? null,
    worktrees: repo.worktrees,
    onPickProject: props.onPickProject,
    onRun: (ids) => props.onRun(ids, runPlacement.current),
    reload: repo.reload,
  });
  const pending = props.pending === true || dest.creating;
  const aimedPath = dest.destination.kind === "existing" ? dest.destination.path : currentPath;
  const removal = useBarRemovalView({
    host,
    repoPath,
    worktrees: repo.worktrees,
    defaultBranch: repo.defaultBranch,
    activePath: aimedPath,
    reload: repo.reload,
  });

  // Only agents that can run: installing a missing one lives in Settings (LBX-7).
  const shownAgents = filterAgents(agents, commands, query).filter((agent) => !agent.missing);
  const rows: readonly BarRow[] = listOpen
    ? buildBarResults({
        query,
        scopes,
        agents,
        commands,
        projects,
        currentPath,
        activePath: aimedPath,
        worktrees: repo.worktrees,
        branches: repo.branches,
        defaultBranch: repo.defaultBranch,
        explicitScope: activeScopes.length > 0,
        branchPrefix,
      }).filter((row) => repoPath !== null || !WORKTREE_ROWS.includes(row.kind))
    : [];
  // LW-7: from "New worktree…" until a row or checkout is chosen, a typed new name is the target.
  const fromPending = useRef(false);
  // LBX-2: a typo must not leave `New worktree "…"` as the row Enter takes, so the create row is
  // the default highlight only when creating is what the user is doing.
  const createIntent =
    fromPending.current || activeScopes.includes("worktrees") || activeScopes.includes("branches");
  // Naming a worktree from "New worktree…" puts the create row first, ahead of any agent the name
  // happens to match, so Enter never starts that agent instead.
  const createAt = rows.findIndex((row) => row.kind === "create-worktree");
  const firstDefault =
    fromPending.current && createAt >= 0
      ? createAt
      : rows.findIndex((row) => row.kind !== "create-worktree" || createIntent);
  // Typing highlights the first row; an empty field highlights nothing until an arrow moves it.
  const shown =
    rows.length === 0
      ? null
      : highlight !== null
        ? Math.min(highlight, rows.length - 1)
        : query.trim() === "" || firstDefault < 0
          ? null
          : firstDefault;
  const awaitingName = dest.destination.kind === "pending-worktree";
  // LBX-8: the field says what it waits for, so the rail's Worktree entry reads as a name prompt.
  const filterLabel = awaitingName ? NAME_FIELD_LABEL : FILTER_FIELD_LABEL;
  const canRun = !firstRun && !pending && !awaitingName && picked.length > 0;
  const newWorktree = dest.destination.kind === "new-worktree" ? dest.destination : null;
  const createRow = rows.find((row) => row.kind === "create-worktree");
  const createName = createRow?.kind === "create-worktree" ? createRow.name : null;
  const destKind = dest.destination.kind;
  useEffect(() => {
    if (!fromPending.current || repoPath === null) return;
    if (createRow?.kind === "create-worktree") {
      const action = destinationFromRow(createRow, repoPath);
      if (action.type === "set-destination") dest.setDestination(action.destination);
    } else if (destKind === "new-worktree") {
      dest.setDestination({ kind: "pending-worktree", repoPath });
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- runs when the typed new name changes; `dest` is a fresh object every render
  }, [createName]);

  useLayoutEffect(() => {
    if (active) (firstRun ? openField : filterField).current?.focus();
  }, [active, firstRun]);

  function startNewWorktree(): void {
    setOpenMenu(null);
    // The create row lives in the Worktrees and Branches groups: make sure one is searched.
    setActiveScopes((now) =>
      now.length === 0 || now.includes("worktrees") || now.includes("branches")
        ? now
        : [...now, "worktrees"],
    );
    setHighlight(null);
    if (repoPath !== null) {
      fromPending.current = true;
      dest.setDestination({ kind: "pending-worktree", repoPath });
    }
    filterField.current?.focus();
  }

  // The effects below fire on a request, not on every render: they call the latest closure.
  const startRef = useRef(startNewWorktree);
  startRef.current = startNewWorktree;
  const requested = useRef(props.newWorktreeRequest ?? 0);
  useEffect(() => {
    const next = props.newWorktreeRequest ?? 0;
    if (next === requested.current) return;
    requested.current = next;
    startRef.current();
  }, [props.newWorktreeRequest]);

  const { openInNewWorktree, onOpenedInNewWorktree } = props;
  useEffect(() => {
    if (openInNewWorktree !== true) return;
    startRef.current();
    onOpenedInNewWorktree?.();
  }, [openInNewWorktree, onOpenedInNewWorktree]);

  /** `other` runs in the placement the line does not show (⌘↵, LBX-6). */
  const run = (ids: readonly string[], other = false): void => {
    if (firstRun || pending || ids.length === 0) return;
    // A new worktree is a checkout of its own, so only an existing one splits or not.
    const there = other ? !newSpace : newSpace;
    runPlacement.current =
      beside !== null && there && dest.destination.kind === "existing" ? "new-space" : "target";
    void dest.execute("run", ids);
  };

  const createOnly = (): void => {
    setOpenMenu(null);
    if (!firstRun && !pending) void dest.execute("create-only", picked);
  };

  const pickProject = (path: string): void => {
    fromPending.current = false;
    setOpenMenu(null);
    setQuery("");
    setActiveScopes([]);
    setHighlight(null);
    props.onPickProject(path);
    filterField.current?.focus();
  };

  const chooseCheckout = (path: string): void => {
    fromPending.current = false;
    setOpenMenu(null);
    dest.setDestination({ kind: "existing", path });
    if (path !== currentPath) props.onPickProject(path);
    filterField.current?.focus();
  };

  /** LW-4: a result only sets state, except an agent row, which runs that agent (LBX-3). */
  function applyRow(row: BarRow, other = false): void {
    if (row.kind === "cleanup") {
      if (removal.state.bulkOpen) removal.state.confirmBulk();
      else removal.state.openBulk();
      return;
    }
    const action = destinationFromRow(row, repoPath ?? "");
    fromPending.current = false;
    if (action.type === "pick-project") {
      pickProject(action.path);
      return;
    }
    if (action.type === "noop") return;
    if (action.type === "pick-agent") {
      if (agents.find((agent) => agent.id === action.id)?.missing === true) {
        // LBX-7: the row leads to where a missing agent is installed, not to a dead end.
        props.onSetUpAgent?.();
        return;
      }
      // Picking the agent is the last choice the row stands for, so the row runs it alone, as a
      // double-click on its chip does.
      setPickState({ key: pickKey, ids: togglePick(picked, action.id, false) });
      setQuery("");
      setActiveScopes([]);
      setHighlight(null);
      run([action.id], other);
      return;
    }
    if (action.destination.kind === "existing") {
      chooseCheckout(action.destination.path);
    } else {
      dest.setDestination(action.destination);
    }
    setQuery("");
    setActiveScopes([]);
    setHighlight(null);
    filterField.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (event.isComposing || event.defaultPrevented) return;
    const target = event.target as Element;
    const consumed = removalKey(event, removal.state, {
      rows,
      shown,
      query,
      onField: target === filterField.current,
      onButton: target.closest("button") !== null,
      onFocusField: () => filterField.current?.focus(),
    });
    if (consumed) return;
    if (event.key === "Escape") {
      // The project menu answers its own Escape first (it stops the event), so this one is the bar's.
      event.preventDefault();
      event.stopPropagation();
      setHighlight(null);
      // LBX-4: a new worktree, named or still waiting for its name, is undone before the bar closes.
      const creating =
        dest.destination.kind === "new-worktree" || dest.destination.kind === "pending-worktree";
      if (listOpen) setListHidden(true);
      else if (query !== "") setQuery("");
      else if (creating && currentPath !== null) {
        fromPending.current = false;
        dest.setDestination({ kind: "existing", path: currentPath });
      } else props.onClose?.();
      return;
    }
    const arrow = event.key === "ArrowDown" || event.key === "ArrowUp";
    if (arrow && event.target === filterField.current && listHidden && listWanted) {
      event.preventDefault();
      setListHidden(false);
      return;
    }
    if (arrow && event.target === filterField.current && rows.length > 0) {
      event.preventDefault();
      setHighlight(
        reduceMenuKey(shown ?? (event.key === "ArrowDown" ? -1 : 0), event.key, rows.length).index,
      );
      return;
    }
    if (event.key !== "Enter") return;
    // A button's Enter is that button's press.
    if ((event.target as Element).closest("button, [role=option], [role=menuitem]") !== null) {
      return;
    }
    event.preventDefault();
    const row = shown === null ? undefined : rows[shown];
    // ⌘↵ (Ctrl+↵ off macOS) runs in the placement the line does not show (LBX-6).
    const other = event.metaKey || event.ctrlKey;
    if (row !== undefined) applyRow(row, other);
    // LBX-17: a hidden list comes back; what was typed never runs the pick.
    else if (listHidden && listWanted) setListHidden(false);
    // LBX-1: with the list open and no row highlighted, Enter has nothing to act on.
    else if (!listWanted) run(picked, other);
  }

  const branchText = dest.chip.branchLabel;
  const failure = dest.createError ?? props.failure;
  // LBX-16: a project that is not a repository has no checkouts, so its chip has one zone.
  const hasCheckouts = repoPath !== null;
  const closeProjectMenu = (): void => {
    setOpenMenu(null);
    chip.current?.focus();
  };
  const closeCheckoutMenu = (): void => {
    setOpenMenu(null);
    checkoutZone.current?.focus();
  };

  return (
    <section
      class={`command-bar ui-preset${props.floating === true ? " command-bar--floating" : ""}`}
      aria-label="Launcher"
      onKeyDown={onKeyDown}
    >
      <div class="command-bar__bar" ref={bar}>
        {firstRun ? (
          <>
            <Button
              size="xl"
              ref={openField}
              className="command-bar__open"
              onClick={props.onOpenFolder}
            >
              <DeckIcon icon={FolderOpenIcon} size={GLYPH_ROW} />
              Open folder
              <Chord keys={props.openFolderKeys ?? DEFAULT_OPEN_FOLDER_KEYS} />
            </Button>
            <Button size="xl" variant="secondary" onClick={props.onClone}>
              <DeckIcon icon={Download04Icon} size={GLYPH_ROW} />
              Clone
            </Button>
            <span class="command-bar__first-hint">or drop a folder anywhere</span>
          </>
        ) : (
          <>
            {/* LBX-16: one chip, two zones: the project, and the checkout the run lands in. */}
            <div class="command-bar__target" data-split={hasCheckouts ? "" : undefined}>
              <Button
                size="xl"
                variant="secondary"
                ref={chip}
                className="command-bar__project"
                aria-haspopup="listbox"
                aria-expanded={openMenu === "project"}
                aria-label={current === null ? "Choose a project" : `Project ${current.name}`}
                onClick={() => setOpenMenu(openMenu === "project" ? null : "project")}
              >
                {current === null ? null : <CommandBarProjectLogo path={current.path} />}
                <span class="command-bar__project-name">{current?.name ?? "Project"}</span>
                <DeckIcon icon={ArrowDown01Icon} size={GLYPH_ROW} class="command-bar__caret-mark" />
              </Button>
              {hasCheckouts ? (
                <Button
                  size="xl"
                  variant="secondary"
                  ref={checkoutZone}
                  className="command-bar__checkout"
                  aria-haspopup="menu"
                  aria-expanded={openMenu === "checkout"}
                  aria-label={`Checkout ${branchText ?? "detached"}`}
                  onClick={() => setOpenMenu(openMenu === "checkout" ? null : "checkout")}
                >
                  <span class="command-bar__branch command-bar__meta">
                    <DeckIcon icon={BRANCH_GLYPH} size={GLYPH_ROW} />
                    <span class="command-bar__branch-name">{branchText ?? "detached"}</span>
                    {dest.chip.isNew ? <span class="command-bar__branch-new">· new</span> : null}
                  </span>
                  <DeckIcon
                    icon={ArrowDown01Icon}
                    size={GLYPH_ROW}
                    class="command-bar__caret-mark"
                  />
                </Button>
              ) : null}
            </div>
            <Input
              ref={filterField}
              framed
              className="command-bar__filter"
              role="combobox"
              aria-label={filterLabel}
              aria-expanded={rows.length > 0}
              aria-controls={rows.length > 0 ? BAR_RESULTS_ID : undefined}
              aria-activedescendant={shown === null ? undefined : barRowId(rows[shown])}
              placeholder={filterLabel}
              value={query}
              autocomplete="off"
              spellcheck={false}
              onInput={(event: Event) => {
                setQuery((event.target as HTMLInputElement).value);
                setHighlight(null);
                setListHidden(false);
                removal.state.dismiss();
              }}
            />
            <CommandBarScopes
              active={activeScopes}
              disabled={pending}
              onToggle={(scope) => {
                setActiveScopes(toggleScope(activeScopes, scope));
                setHighlight(null);
                setListHidden(false);
              }}
            />
            <Tooltip>
              {awaitingName ? (
                // A disabled button takes no pointer, so the hint hangs on a wrapper that does.
                <TooltipTrigger render={<span class="command-bar__run-hint" />}>
                  <Button className="command-bar__run" aria-label="Run" disabled>
                    <DeckIcon icon={CornerDownLeftIcon} size={GLYPH_ROW} />
                  </Button>
                </TooltipTrigger>
              ) : (
                <TooltipTrigger
                  render={
                    <Button
                      className="command-bar__run"
                      aria-label="Run"
                      disabled={!canRun}
                      onClick={() => run(picked)}
                    />
                  }
                >
                  <DeckIcon icon={CornerDownLeftIcon} size={GLYPH_ROW} />
                </TooltipTrigger>
              )}
              <TooltipContent>
                {awaitingName ? (
                  "Type a branch name"
                ) : (
                  <>
                    {picked.length > 1 ? `Run ${picked.length} agents` : "Run"} <Kbd>↵</Kbd>
                  </>
                )}
              </TooltipContent>
            </Tooltip>
            {openMenu === "project" ? (
              <CommandBarProjectMenu
                projects={projects}
                currentPath={currentPath}
                anchorRef={chip}
                openFolderKeys={props.openFolderKeys ?? DEFAULT_OPEN_FOLDER_KEYS}
                onPick={pickProject}
                onOpenFolder={() => {
                  setOpenMenu(null);
                  props.onOpenFolder();
                }}
                onClone={() => {
                  setOpenMenu(null);
                  props.onClone();
                }}
                onClose={closeProjectMenu}
              />
            ) : null}
            {openMenu === "checkout" && hasCheckouts ? (
              <CommandBarCheckoutMenu
                anchorRef={checkoutZone}
                checkouts={repo.worktrees.map((entry) => ({
                  path: entry.path,
                  label: entry.branch ?? entry.path.split("/").filter(Boolean).pop() ?? entry.path,
                  isMain: entry.isMain,
                  worktree: entry,
                }))}
                removal={removal}
                checkoutPath={dest.destination.kind === "existing" ? dest.destination.path : null}
                onPickCheckout={chooseCheckout}
                onCreateOnly={newWorktree === null ? undefined : createOnly}
                onNewWorktree={() => {
                  startNewWorktree();
                  props.onNewWorktree?.();
                }}
                onClose={closeCheckoutMenu}
              />
            ) : null}
            {/* LBX-9: inside the bar so it can overlay the chips instead of pushing them down. */}
            <CommandBarResults
              rows={rows}
              highlighted={shown}
              onHighlight={setHighlight}
              onApply={applyRow}
              removal={removal}
            />
          </>
        )}
      </div>
      {/* LBX-12: first run has nothing to run yet, so it shows no chips at all. */}
      {firstRun ? null : (
        <div class="command-bar__chips">
          {shownAgents.map((agent) => (
            <AgentChip
              key={agent.id}
              agent={agent}
              on={picked.includes(agent.id)}
              disabled={pending}
              command={commands[agent.id]?.default ?? null}
              onPress={(additive) =>
                setPickState({ key: pickKey, ids: togglePick(picked, agent.id, additive) })
              }
              onOpen={() => run([agent.id])}
            />
          ))}
          <span class="command-bar__hint command-bar__meta">
            <Kbd>⇧</Kbd> adds
          </span>
        </div>
      )}
      {failure ? (
        <div class="command-bar__failure" role="alert">
          <DeckIcon icon={Alert02Icon} size={GLYPH_ROW} />
          <span class="command-bar__failure-text">{failure}</span>
          <Button
            size="sm"
            variant="secondary"
            disabled={pending}
            onClick={() => {
              if (dest.createError === null || !dest.retry()) props.onRetry();
            }}
          >
            Retry
          </Button>
        </div>
      ) : null}
      {firstRun || current === null ? null : (
        <div class="command-bar__destination">
          {awaitingName ? (
            <>
              New worktree in <b>{current.name}</b>
            </>
          ) : newWorktree !== null ? (
            <>
              New worktree <b>{newWorktree.branch}</b>
              {newWorktree.base === null ? null : (
                <>
                  {" "}
                  from <b>{newWorktree.base}</b>
                </>
              )}
            </>
          ) : beside !== null ? (
            <CommandBarPlacement
              beside={beside}
              newSpace={newSpace}
              otherKeys={props.otherPlacementKeys ?? DEFAULT_OTHER_PLACEMENT_KEYS}
              disabled={pending}
              onChange={(next) => setPlacementState({ key: placementKey, newSpace: next })}
            />
          ) : (
            <>
              New space in <b>{current.name}</b>
            </>
          )}
        </div>
      )}
    </section>
  );
}
