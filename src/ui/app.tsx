import { createMenuActionHandler } from "../terminal/action-availability";
import { AgentLaunchPage } from "../launcher/agent-launch-page";
import { installStageLauncherCloseGuard } from "../launcher/stage-launcher-close-guard";
import { launcherWorktreeRequest } from "../launcher/stage-launcher-worktree-request";
import { stageLauncherEnabled } from "../launcher/stage-launcher-enabled";
import { RepoConfigShell } from "../repo-config/repo-config-shell";
import { StageLauncherBar } from "../launcher/stage-launcher-bar";
import { StageLauncherForm } from "../launcher/stage-launcher-form";
import {
  createStageLauncherActions,
  missingPaths,
  settleLaunchMany,
  startFreshInWorkspace,
} from "../launcher/stage-launcher-actions";
import { cloneFinished, dropIntoStageLauncher } from "../launcher/stage-launcher-flows";
import { closeStageForm, openStageForm, stageForm } from "../launcher/stage-launcher-form-store";
import { stageBarMode } from "../launcher/stage-launcher-props";
import { addFolderToRail, rememberOnRail } from "./rail-add-folder";
import { requestWorktreeForm } from "./project-rail/project-rail-worktree-request";
import type { AgentLaunchContextProps } from "../launcher/agent-launch-context";
import {
  TERMINAL_LAUNCH_ID,
  type AgentLaunchPlacement,
  type AgentLaunchTarget,
} from "../terminal/agent-launch-target";
import { agentLaunchPage, agentLaunchPageAvailable } from "../launcher/agent-launch-page-store";
import { createAgentInstallHost } from "../launcher/agent-install-host";
import { registerAgentInstallHost } from "../launcher/agent-install-store";
import { useEffect, useLayoutEffect, useRef } from "preact/hooks";
import { installAttentionBadgeSync } from "./attention/attention-badge-sync";
import { installNotificationActivation } from "./attention/notification-activation";
import { useSignal, useSignalEffect } from "@preact/signals";
import { launchPageAgents, quickAgentOptions } from "../settings/quick-agents";
import { openSettingsAt } from "./settings/settings-focus-store";
import { listen, type UnlistenFn } from "../host/bridge";
import { getCurrentWindow, currentWindowLabel } from "../host/window-host";
import { ask, message, open as openDialog } from "../host/dialog-host";
import { installQuitGuard } from "../lib/quit-guard";
import { QUIT_COPY, WINDOW_CLOSE_COPY, type ConfirmCopy } from "../terminal/close-guard";
import {
  flushSettingsSave,
  initSettings,
  settings,
  settingsLoadState,
  updateSettings,
} from "../settings/settings-store";
import { defaultPtyClient } from "../terminal/pty-client";
import {
  agentsProbed,
  detectedAgents,
  primeAgentsDetected,
} from "../terminal/agent-detection-store";
import type { BootMode } from "../terminal/transfer-client";
import { applyThemeVars } from "../lib/theme-vars";
import { BUILT_IN_PRESET, type Preset } from "../lib/preset-schema";
import { resolveInheritedCwds } from "../terminal/tab-materialize";
import type { DockTab } from "../settings/settings-schema";
import { agentOptions, agentProcessMatchers, probeNames } from "../lib/agent-catalog";
import { activeTheme } from "../settings/themes";
import { textFontSize } from "../settings/gui-zoom";
import { isShortcutAction } from "../terminal/keymap";
import { createTabManager, type TabManager } from "../terminal/tab-manager";
import { activeTabIndex, tabViews } from "../terminal/tabs-store";
import { startUsagePolling, stopUsagePolling } from "../usage/usage-store";
import { presetsData, savePreset } from "../presets/presets-store";
import {
  recordWorkspaceOpen,
  removeWorkspaceRecents,
  shownWorkspaces,
  workspacesData,
} from "../open-board/workspaces-store";
import {
  agentQuickPickerOpen,
  boardOpen,
  createEntryRequest,
  editorRequest,
  pathOpenRequest,
  persistError,
  promptsOpen,
  railCardMenuOpen,
  railKeyboardMenuFor,
  reportChromeMessage,
  reportPersistError,
  saveDialogOpen,
  settingsOpen,
  usageOpen,
} from "../chrome/events";
import { decideLinkTarget, externalAppLabel, resolveExternalApp } from "../lib/link-target";
import {
  ensureExternalAppsScanned,
  externalAppsScanned,
  installedExternalAppIds,
  installedExternalApps,
} from "../links/external-apps-store";
import { externalAppChoices } from "../links/external-app-choices";
import { ExternalAppButton } from "./toolbar/external-app-button";
import {
  available as externalAppsAvailable,
  openInApp,
  workspaceForPath,
} from "../host/external-apps-host";
import { UsageConsentModal } from "./usage-consent-modal";
import { ensureTelemetryStateLoaded, usageConsentOpen } from "../telemetry/consent-store";
import { installUsageCounterEffects } from "../telemetry/usage-counters";
import { OpenBoard } from "../open-board/open-board";
import { WorkspaceDrop } from "./workspace-drop";
import {
  clearDraft,
  newTaskDraft,
  selectDraftWorkspace,
  taskDraftTouched,
} from "../launcher/launcher-store";
import {
  agentLaunchCommand,
  agentLaunchCommandChoices,
  type LaunchCommandChoices,
} from "../lib/launch-command";
import type { NewTaskDraft } from "../launcher/new-task-draft";
import { composeLaunchCommand } from "../launcher/compose-launch-command";
import { mergeRuntimeDefaults, runtimeFor } from "../launcher/runtime-catalog";
import type { LauncherPending } from "../launcher/launcher-fields";
import {
  launchCanRetryPrompt,
  launchClearsDraft,
  type LaunchTaskOutcome,
  type LaunchTaskResult,
} from "../terminal/task-prompt-send";
import type { SessionEntry } from "../lib/session-history";
import { resumeRememberedPane, resumeSession } from "../sessions/resume-session";
import { resumeLookup } from "../host/resume-host";
import { installRecentActivitySync } from "../sessions/recent-activity-sync";
import { deadProjects, refreshSessions, sessionsSupported } from "../sessions/sessions-store";
import { PresetEditor } from "../presets/preset-editor";
import { SavePresetDialog, type SaveTarget } from "../presets/save-preset-dialog";
import type { PresetArtifact } from "../presets/mock-model";
import { PersistErrorBar } from "../presets/persist-error-bar";
import { LoadError } from "./controls/load-error";
import { PromptPopover } from "../prompts/prompt-popover";
import { BrowserSurface } from "../browser/browser-surface";
import { defaultBrowserClient } from "../browser/browser-client";
import {
  browserOpen,
  browserSurfaceActive,
  closeBrowser,
  initBrowserBridge,
  openBrowserAt,
} from "../browser/browser-store";
import { installSessionTailSync } from "../terminal/session-tail-store";
import {
  createPaneHeaderHandlers,
  registerPaneHeaderActions,
} from "../terminal/pane-header-actions";
import { toFontStack } from "../terminal/pane";
import { useMissionControl } from "./mission-control/use-mission-control";
import { currentProjectSpaceOrder } from "./spaces/space-order";
import { autoSpaceName, folderName } from "./spaces/space-model";
import { missionControlOpen } from "./mission-control/mission-control-store";
import {
  composeSurfaceStrip,
  takeStageForOpenedPage,
  takeStageForSurface,
} from "./stage-surface-strip";
import {
  agentBoardOpen,
  agentBoardSurfaceActive,
  boardSelectedPaneId,
  closeAgentBoard,
  installSnapshotRefresh,
  selectBoardCard,
  stepAgentBoardBack,
} from "./agent-board-store";
import { useAgentBoardView } from "./agent-board-view";
import { AgentBoardSurface } from "./agent-board-surface";
import {
  boardPanelState,
  createBoardActions,
  type BoardActionDeps,
  type BoardNotice,
} from "./agent-board-actions";
import { capturePromptTarget } from "../prompts/inject";
import { defaultPromptAssetsClient } from "../prompts/prompt-assets-client";
import { TabBar } from "./tab-bar";
import { DeckToolbar, MISSION_CONTROL_BUTTON_HIDDEN } from "./toolbar/deck-toolbar";
import { AttentionStripChip } from "./attention/attention-strip-chip";
import { DevServersStripChip } from "./dev-servers/dev-servers-strip-chip";
// The sidebar slot's occupant. `RepositoryRail` and `WorkspaceSidebar` are
// deliberately still in the tree with their tests: each successive rail keeps
// its predecessor's callback contract, so swapping back is this one import and
// the JSX tag below it. `AgentRail` added one prop to that contract —
// `onFocusPane`, the pane-exact destination its chips and per-agent rows need —
// and, since 2026-08-16 (DL-27.10), no longer takes `onFocusAttention`: the
// pinned block whose count pressed it is gone, so a swap back re-wires that one
// prop to `requestAttentionFocus`.
import { AgentRail } from "./agent-rail";
import { CardActionsMenu, type CardActions } from "./worktree-card-menus";
import { buildAgentRail, subjectForWorkspace } from "./agent-rail-model";
import { buildLaunchContext } from "../launcher/agent-launch-context-model";
import { ensureRepositoriesScanned, repositoryScans } from "../repositories/repositories-store";
import { StatusBar } from "./status-bar";
import { SettingsSurface } from "./command-settings/settings-surface";
import { UsageDockTab } from "./usage/usage-dock-tab";
import { UsagePage } from "./usage/usage-page";
import { runAttentionFocus } from "./attention-focus-coordinator";
import { getDesktopEnvironment } from "../lib/platform";
import { createUpdateController, type UpdateController } from "../updater/update-controller";
import { activeUpdateController } from "../updater/active-update-controller";
import { appVersion, loadAppVersion } from "../updater/app-version";
import { feedbackUrl, SEND_FEEDBACK_ACTION } from "../lib/feedback-url";
import { available as cloneHostAvailable } from "../host/clone-host";
import {
  cloneFormRequest,
  getCloneController,
  pendingCloneSelection,
} from "../open-board/clone-session";
import { UpdateAction } from "../updater/update-action";
// It answers the Electron host and fails soft in a browser preview.
import {
  checkForUpdate,
  confirmUpdateInstall,
  relaunchDeck,
  reportUpdateError,
} from "../updater/electron-updater-adapter";
import { resolveUpdatePreview } from "../updater/update-preview";
import { recordUpdateAttempt, takeUpdateOutcome } from "../updater/update-attempt-store";
import { attemptMessage, manualUpdateHint } from "../updater/update-attempt";
import { isUpdateMenuAction, runUpdateMenuAction } from "../updater/update-menu-actions";
import { defaultLinkClient } from "../terminal/link-client";
import { buildOpenEditorRequest } from "../lib/editor-command";
import {
  activeWorkspace,
  dockCollapseArmed,
  dockWidthLive,
  setActiveWorkspace,
} from "../files/file-surface-store";
import {
  createFileSurfaceController,
  type FileSurfaceController,
} from "../files/file-surface-controller";
import { ExplorerTab } from "../files/ui/explorer-tab";
import { DiffColumn } from "../files/ui/diff-column";
import { diffColumnFolded, diffColumnInset } from "../files/changes/diff-layout";
import { closeDiffColumn } from "../files/changes/diff-column-focus";
import { CreateEntryDialog } from "../files/ui/create-entry-dialog";
import { available as fileCreateAvailable } from "../host/file-create-host";
import { available as gitChangesAvailable } from "../host/git-changes-host";
import { installChangesTriggers } from "../files/changes/changes-controller";
import { SessionsDockTab } from "./sessions/sessions-dock-tab";
import { RailAgentLimits } from "./usage/agent-usage-summary";
import { projectRailEnabled } from "./project-rail/project-rail-enabled";
import { DockPanel } from "./dock/dock-panel";
import { AgentDock } from "./agent-dock/agent-dock";
import { DockFileBody } from "./agent-dock/dock-file-body";
import { DockFileTree } from "./agent-dock/dock-file-tree";
import { agentDockEnabled, dockStageWidth } from "./agent-dock/agent-dock-layout";
import { selectDockFile } from "./agent-dock/agent-dock-state";
import { dockShows, openDockTab, revealDockTab } from "./agent-dock/dock-reveal";
import { DockChanges } from "./agent-dock/dock-changes";
import { DockHistory } from "./agent-dock/dock-history";
import { DockUsage } from "./agent-dock/dock-usage";
import { changedFileCount, DockChangesWatch } from "./agent-dock/dock-changes-watch";
import { DockSlot } from "./agent-dock/dock-slot";
import { SidebarActions, type SidebarActionsProps } from "./sidebar-actions";
import { DockToggle } from "./dock/dock-toggle";
import { useDockPresence } from "./dock/dock-presence";
import { useTitleBarOverlaySync } from "./title-bar-overlay-sync";
import { availableDockTabs, resolveDockTab } from "./dock/dock-tab-registry";
import {
  applyShellFrame,
  STAGE_FLUSH_CLASS,
  shellStageEnabled,
  stageAttentionPillEnabled,
} from "./shell-stage";
import { StageAttentionPill } from "./project-rail/project-rail-attention-pill";
import { TabStrip, type TabStripProps } from "./tab-strip";
import { sidebarCollapseArmed, sidebarWidthLive } from "./sidebar-grip";
import { applySidebarShell } from "./sidebar-shell";
import { SidebarFrameActions, SidebarToggle } from "./sidebar-toggle";
import type { NewPaneDropDeps } from "./new-pane-drag";
import {
  clearWindowRecord,
  flushSessionJournal,
  initSessionJournal,
  readWindowRecords,
  suspendSessionJournal,
} from "../terminal/session-journal";
import {
  forget as forgetRememberedPane,
  remove as removeRememberedPane,
  rememberedPanes,
} from "../terminal/remembered-panes";
import { seedRememberedPanes, shouldHoldRecord } from "./project-rail/remembered-boot";
import { createRememberedPress, freshLaunchRequest } from "./project-rail/remembered-press";
import { readLastSession } from "../terminal/session-restore";
import { lastSession, summarizeLastSession } from "../terminal/last-session-store";
import type { WindowRecord } from "../lib/session-schema";
import { discardLastSession, reopenLastSession } from "./last-session-actions";
import { DesktopChrome } from "./desktop-chrome";
import { AttentionSwitcher, BrowserSideSlot, DockSections, HunkQueue } from "./shell-mounts";
import {
  boardClosesAfterResume,
  bootOpensTheBoard,
  bootRaisesTheBoard,
  agentBoardClosesWithLastTab,
  browserPanelObscured,
  startSurfaceFollowsBoardClose,
  closeSettingsPanel,
  dockPaintedOpen,
  dockToggleOnStage,
  dockVisible,
  liveRailAvailable,
  livePresetOpensATab,
  sidebarEffectivelyCollapsed,
  sidebarPaintWidth as sidebarPaintWidthFor,
  stripShowsTabs,
  taskLaunchRecoveryValid,
  toggleSettingsPanel,
  workspaceOrphanedByClose,
  workspacesOrphanedByClose,
} from "./app-policy";
import { restoreDeps, resumeArchivedWorktree } from "./app-restore-deps";

/** How a launcher request opens. */
interface LaunchOpenOptions {
  /** The tab strip's `+`: a run that could split starts at New space (LBX-6). */
  readonly newSpace?: boolean;
}

interface TaskLaunchAttempt {
  readonly tabKey: number;
  readonly prompt: string;
  readonly workspacePath: string;
  readonly agentId: string;
  readonly modelId: NewTaskDraft["modelId"];
  readonly reasoningEffort: NewTaskDraft["reasoningEffort"];
  readonly outcome: LaunchTaskOutcome;
}

/**
 * Whether the dock and a docked diff column are under the open usage page.
 * They stay mounted so their state survives, but nobody can see them.
 */
function setUsageCoverInert(covered: boolean): void {
  for (const element of document.querySelectorAll<HTMLElement>(
    ".stage > .dock-panel, .stage > .diff-column",
  )) {
    element.inert = covered;
  }
}

function attemptMatchesDraft(attempt: TaskLaunchAttempt, draft: NewTaskDraft): boolean {
  return (
    attempt.prompt === draft.prompt.trim() &&
    attempt.workspacePath === draft.workspacePath &&
    attempt.agentId === draft.agentId &&
    attempt.modelId === draft.modelId &&
    attempt.reasoningEffort === draft.reasoningEffort
  );
}

export function App({ boot = { kind: "normal" } }: { boot?: BootMode } = {}) {
  const stagesRef = useRef<HTMLDivElement>(null);
  const resumingWorkspacesRef = useRef<ReadonlySet<string>>(new Set());
  const taskOperationPending = useSignal<LauncherPending | null>(null);
  const workspaceDropChecking = useSignal(false);
  const boardSelectionPending = useSignal(false);
  /** The resident launcher's own project choice, while no request holds the target. */
  const stageLauncherChoice = useSignal<string | null>(null);
  /** A folder the launcher could not add, printed in the bar's failure line. */
  const stageLauncherNotice = useSignal<string | null>(null);
  /** Counts the rail's Worktree presses the command bar answers by entering new-worktree mode. */
  const stageBarWorktreeRequest = useSignal(0);
  /** True while a bar that is about to mount must start in new-worktree mode (LW-7). */
  const stageBarOpensForWorktree = useSignal(false);
  const taskOperationFlight = useRef<Promise<LaunchTaskOutcome> | null>(null);
  const launchAttempt = useSignal<TaskLaunchAttempt | null>(null);
  const tabsRef = useRef<TabManager | null>(null);
  const updaterRef = useRef<UpdateController | null>(null);
  const fileControllerRef = useRef<FileSurfaceController | null>(null);
  if (fileControllerRef.current === null) {
    fileControllerRef.current = createFileSurfaceController({
      // `syncViews` never runs for a file-only transition (spec §2.3's
      // seam) — this is how the file store tells `TabManager` to re-derive
      // the strip's status without either module knowing about the other.
      beforeActivate: () => {
        agentLaunchPage.close();
        // A folded diff column lies over the document panel, so the document
        // about to take the keyboard would be one the user cannot see.
        if (diffColumnFolded.value) closeDiffColumn();
        if (!settings.value.dockOpen || settings.value.dockTab !== "explorer") {
          updateSettings({ dockOpen: true, dockTab: "explorer" });
        }
        // The tabbed dock shows the document as a file tab; the Explorer tab (+) gives way to it.
        if (agentDockEnabled()) selectDockFile();
      },
      canFocus: () =>
        agentLaunchPage.request.value === null &&
        settings.value.dockOpen &&
        dockShows("explorer", settings.value.dockTab),
      onSurfacesChanged: () => tabsRef.current?.notifySurfacesChanged(),
    });
  }
  const fileController = fileControllerRef.current;
  // A stage form (`stageLauncher`, LCH-8) covers the stage the way the page does.
  const stageFormOpen = stageLauncherEnabled() && stageForm.value !== null;
  const agentPageOpen = agentLaunchPage.request.value !== null || stageFormOpen;
  useLayoutEffect(() => {
    const covered = [
      ...document.querySelectorAll<HTMLElement>(".stage > .stage__tabs, .stage > .stage__surface"),
    ];
    for (const element of covered) element.inert = agentPageOpen;
    return () => {
      for (const element of covered) element.inert = false;
    };
  }, [agentPageOpen]);
  useEffect(() => () => agentLaunchPage.close(), []);
  const updatePreview = resolveUpdatePreview(window.location.search, import.meta.env.DEV);

  if (updaterRef.current === null) {
    updaterRef.current = createUpdateController({
      platform: getDesktopEnvironment().platform,
      check: checkForUpdate,
      confirmInstall: confirmUpdateInstall,
      flush: flushSettingsSave,
      relaunch: relaunchDeck,
      report: (message, error) => {
        reportUpdateError(message, error);
        if (message === "Update install failed" || message === "Update download failed") {
          reportPersistError(`${message}. ${manualUpdateHint(getDesktopEnvironment().platform)}`);
        }
      },
      recordAttempt: (targetVersion) => recordUpdateAttempt(targetVersion, Date.now()),
    });
    activeUpdateController.value = updaterRef.current;
    void loadAppVersion();
  }
  const updater = updaterRef.current;

  /**
   * What the rail's pane-exact destinations clear before they focus a pane: the
   * agent launch page and the usage details page. The latter leaves the rail
   * live beside it, so pressing a rail card is a navigation that has to close
   * it (spec R2); the coordinator calls this only once it will actually focus,
   * so a blocked request leaves the page alone.
   */
  const dismissStageOverlays = (): void => {
    agentLaunchPage.close();
    usageOpen.value = false;
  };

  /**
   * Single coordinator-backed entry point for every attention-focus trigger
   * (sidebar/tab-bar status click, Cmd+Shift+A). Reads `hasCandidate` and the
   * overlay snapshot at request time so status click and shortcut always run
   * the same preflight (Task 15). Defined before the mount effect below —
   * which passes it into `createTabManager` as the shortcut seam — so the
   * effect's closure captures the real callback, not a stale reference; the
   * function itself is stable in behavior across renders since every read
   * (`tabsRef.current`, the signals) is live, not closed-over.
   */
  const requestAttentionFocus = (index?: number): void => {
    runAttentionFocus({
      dismissAgentLauncher: dismissStageOverlays,
      tabIndex: index,
      hasCandidate: tabsRef.current?.hasActionableAttention(index) ?? false,
      overlays: {
        board: boardOpen.value,
        settings: settingsOpen.value,
        presetEditor: editorRequest.value !== null,
        savePresetDialog: saveDialogOpen.value,
      },
      // Non-focusing set-state — NOT `OpenBoard.onCancel` / `closePanel()`,
      // which focus the active pane and could ack the wrong pane first.
      dismissBoard: () => {
        boardOpen.value = false;
      },
      dismissSettings: () => {
        settingsOpen.value = false;
      },
      focusAttention: (i) => {
        tabsRef.current?.focusNextAttention(i);
      },
    });
  };

  /**
   * The rail's pane-exact destination: an agent chip or a per-agent row names
   * ONE pane, and pressing it must land there — every pane appears in
   * `TabView.panes` with its own attention and phase, so a row IS a pane
   * (`docs/internals/agent-rail.md`).
   *
   * It walks the same preflight `requestAttentionFocus` does rather than a
   * second one — the overlay rules (a draft in `PresetEditor` blocks, a
   * full-window screen is dismissed by non-focusing set-state) are about
   * whether the pane the user is being sent to is on screen at all, and that
   * question does not change because the target was chosen by hand.
   *
   * Two differences, both deliberate. `hasCandidate` is unconditionally true:
   * the user picked a pane, so there IS something to focus even when that pane
   * carries no actionable attention — `hasActionableAttention` would turn a
   * click on a resting agent into a silent no-op. And the focus call is
   * `activateForAttention`, which activates exactly this pane and acks only
   * it, never `focusNextAttention`, which would pick the loudest pane in the
   * window instead of the one that was pressed.
   */
  const focusRailPane = (index: number, paneId: number): boolean => {
    return runAttentionFocus({
      dismissAgentLauncher: dismissStageOverlays,
      tabIndex: index,
      hasCandidate: true,
      overlays: {
        board: boardOpen.value,
        settings: settingsOpen.value,
        presetEditor: editorRequest.value !== null,
        savePresetDialog: saveDialogOpen.value,
      },
      dismissBoard: () => {
        boardOpen.value = false;
      },
      dismissSettings: () => {
        settingsOpen.value = false;
      },
      focusAttention: () => {
        tabsRef.current?.activateForAttention(index, paneId);
      },
    });
  };

  /**
   * Settings close: also returns focus to the active pane, matching Escape
   * and the gear button. Defined before the mount effect (like
   * `requestAttentionFocus` above) so `toggleSettings` below — passed into
   * `createTabManager` as the `onToggleSettings` seam for ⌘, and the menu's
   * "Settings…" item — captures this, not a stale reference. Delegates to
   * `closeSettingsPanel` (module scope, app-policy.ts) so App keeps owning
   * the close+focus-return flow, the same as every other overlay, while the
   * open/close decision itself stays unit-testable.
   */
  /**
   * Where focus belongs once Settings closes. Normally the active pane — but
   * Settings now opens over the Open board (z-35 over z-30), and the board
   * only focuses itself on mount, so returning focus to a pane hidden behind
   * it would leave the visible board keyboard-dead: arrows, type-to-filter
   * and Enter would all go nowhere. Queried from the DOM rather than threaded
   * through a ref because the board owns its own container ref and exposing
   * it upward would widen that component's API for one focus call.
   */
  const restoreFocusAfterSettings = (): void => {
    if (agentLaunchPage.request.value !== null || stageBarModeNow() === "resident") {
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLElement>(
            ".agent-launch-page [data-launch-primary]:not(:disabled), .stage-launcher .command-bar__filter",
          )
          ?.focus(),
      );
      return;
    }
    if (boardOpen.value) {
      document.querySelector<HTMLElement>(".open-board")?.focus();
      return;
    }
    tabsRef.current?.focusActive();
  };

  const closePanel = (): void => {
    closeSettingsPanel(restoreFocusAfterSettings);
  };

  /**
   * Toggle Settings open/closed — shared by the gear button (direct call
   * below), ⌘, (keymap.ts `toggle-settings`), and the menu's "Settings…"
   * item, both of the latter through the `onToggleSettings` seam. Delegates
   * to `toggleSettingsPanel` (module scope, app-policy.ts) for the actual
   * open/close decision.
   */
  const toggleSettings = (): void => {
    toggleSettingsPanel(restoreFocusAfterSettings);
  };

  /** File ▸ Clone Repository…: the Open Board, opened on its Clone form. */
  const openCloneForm = (): void => {
    if (!cloneHostAvailable) {
      return;
    }
    // `stageLauncher`: the Clone form renders in the stage's launcher slot, not on the board.
    if (stageLauncherEnabled()) {
      openStageForm("clone");
      return;
    }
    cloneFormRequest.value += 1;
    boardOpen.value = true;
  };

  /**
   * Reveal a dock tab, and hand focus back to the pane only when the press
   * CLOSED the column. Shared by the toolbar, the menu, ⌘⇧U / ⌘⇧B and the
   * Settings screen's "see token usage" row.
   *
   * `restoreFocusAfterSettings` is reused verbatim rather than copied: "where
   * focus belongs once a surface stops holding it" has one answer (the Open
   * board if it is up, otherwise the active pane), and two copies would drift.
   */
  const revealDock = (tab: DockTab): void => {
    if (revealDockTab(tab)) {
      restoreFocusAfterSettings();
    }
  };
  const toggleUsage = (): void => revealDock("usage");

  /**
   * Where focus returns when the usage details page closes: the control that
   * opened it (the dock's Details button, a terminal), not whatever the active
   * pane happens to be (spec acceptance). Falls back to the usual answer when
   * that element is gone.
   */
  const usageReturnFocusRef = useRef<HTMLElement | null>(null);

  /**
   * `open-usage`: the dock's Details control, the View menu item and ⌘⇧R. The
   * action is `"always"`, so this is the whole guard — refuse under anything
   * that would paint over the page or steal its focus (Settings covers the
   * window, the board, a launch page, Mission Control and every modal).
   */
  const openUsage = (): void => {
    if (
      usageOpen.value ||
      settingsOpen.value ||
      boardOpen.value ||
      agentLaunchPage.request.value !== null ||
      editorRequest.value !== null ||
      saveDialogOpen.value ||
      agentQuickPickerOpen.value ||
      usageConsentOpen.value ||
      missionControlOpen.value
    ) {
      return;
    }
    const active = document.activeElement;
    usageReturnFocusRef.current = active instanceof HTMLElement ? active : null;
    usageOpen.value = true;
  };
  const closeUsage = (): void => {
    usageOpen.value = false;
    // Before the focus call, not in the effect: the Details control that
    // opened the page lives in the covered dock, and an inert element refuses
    // focus, so waiting for the render would drop focus on the floor.
    setUsageCoverInert(false);
    const target = usageReturnFocusRef.current;
    usageReturnFocusRef.current = null;
    if (target?.isConnected === true) {
      target.focus();
      return;
    }
    restoreFocusAfterSettings();
  };

  // The page and Settings are mutually exclusive: Settings covers the window,
  // so a page left open behind it would reappear, stale, when Settings closes.
  useSignalEffect(() => {
    if (settingsOpen.value) {
      usageOpen.value = false;
    }
  });
  // The page holds the usage poll while open. The dock's tab holds its own
  // claim, so neither closing freezes the other (`usage-store.ts`).
  useSignalEffect(() => {
    if (!usageOpen.value) {
      return;
    }
    startUsagePolling();
    return () => stopUsagePolling();
  });
  // Any navigation closes the page: a tab, a file or the browser taking the
  // stage would otherwise sit hidden behind it. The rail stays live beside the
  // page, so this is the common way out, not an edge case.
  const usageNavigationRef = useRef<string | null>(null);
  useSignalEffect(() => {
    const key = `${activeTabIndex.value}|${fileController.activeIndex()}|${browserSurfaceActive.value}`;
    if (usageNavigationRef.current !== null && usageNavigationRef.current !== key) {
      usageOpen.value = false;
    }
    usageNavigationRef.current = key;
  });

  /**
   * Spaces and Mission Control (DL §35). The hook owns the slide, the swipe
   * and the surface; `App` hands it the terminal layer and the one question
   * only `App` can answer — whether another overlay covers the stage.
   */
  const missionControl = useMissionControl({
    tabs: () => tabsRef.current,
    stage: () => stagesRef.current,
    blocked: () =>
      settingsOpen.value ||
      usageOpen.value ||
      boardOpen.value ||
      agentLaunchPage.request.value !== null ||
      editorRequest.value !== null ||
      saveDialogOpen.value ||
      agentQuickPickerOpen.value ||
      usageConsentOpen.value,
    surfaceActive: () => fileController.activeIndex() >= 0 || browserSurfaceActive.value,
    font: () => ({
      family: toFontStack(settings.value.fontFamily),
      size: textFontSize(settings.value),
    }),
  });
  // The TabManager is built once, so its seams read the latest handle.
  const missionControlRef = useRef(missionControl);
  missionControlRef.current = missionControl;

  /**
   * A history row's one action. The dock stays open: it displaces the
   * terminal grid rather than covering it (DL-19.1), so the tab this opens
   * is already on screen beside the row that opened it — closing the column
   * would take away the list the user is working through.
   *
   * `isDead` reads the store's liveness pass rather than re-checking here —
   * the row is already rendered unavailable for a missing directory, and this
   * is the second gate for the case where the directory disappeared between
   * the scan and the click.
   */
  const resumeSessionEntry = async (
    entry: SessionEntry,
    unavailableProjects: ReadonlySet<string> = deadProjects.value,
    materialize: Parameters<typeof resumeSession>[1]["materialize"] = (intent) =>
      tabsRef.current?.materialize(intent) ?? Promise.resolve(false),
  ): Promise<boolean> => {
    let resumed = false;
    try {
      resumed = await resumeSession(entry, {
        materialize,
        customAgents: settings.value.customAgents,
        isDead: (cwd) => unavailableProjects.has(cwd),
      });
    } catch (err: unknown) {
      console.warn("Failed to resume session:", err);
    }
    // Say something. `resumeSession` answers false for an unusable session
    // ref, a directory that vanished between the scan and the click, and a
    // failed materialize — and discarding that answer made every one of
    // them look exactly like a button that does nothing, on a row the user
    // will simply click again.
    if (!resumed) {
      reportPersistError("Couldn't resume that session.");
    }
    return resumed;
  };

  /**
   * A remembered rail row's press (`stageLauncher`, LCH-2). Built once per window so its
   * in-flight set survives re-renders; every seam is read at call time.
   */
  const rememberedPress = useRef<ReturnType<typeof createRememberedPress> | null>(null);
  rememberedPress.current ??= createRememberedPress({
    resume: async (entry) => {
      // The directories are checked on disk first: `isDead` is synchronous, and a remembered
      // folder is not necessarily one the sessions scan has looked at.
      const paths = [...new Set([entry.cwd, entry.workspacePath])];
      const exists = await defaultPtyClient.dirsExist(paths);
      const missing = missingPaths(paths, exists);
      return resumeRememberedPane(entry, {
        materialize: (intent) => tabsRef.current?.materialize(intent) ?? Promise.resolve(false),
        customAgents: settings.value.customAgents,
        isDead: (path) => missing.has(path),
        lookup: resumeLookup,
      });
    },
    startFresh: async (entry, command) => {
      const manager = tabsRef.current;
      if (manager === null) return { ok: false };
      return startFreshInWorkspace(entry, freshLaunchRequest(entry, command, settings.value), {
        launch: (target, agentId, override) =>
          manager.launchAgentAtTarget(
            target,
            agentId,
            () => true,
            () =>
              [...repositoryScans.value.values()].flatMap((scan) =>
                scan.kind === "repository" ? scan.worktrees.map((item) => item.path) : [],
              ),
            override,
          ),
        nameNewSpace,
        reveal: (receipt) =>
          requestAnimationFrame(() => {
            if (!settingsOpen.value && !boardOpen.value) manager.focusAgentLaunch(receipt);
          }),
      });
    },
    remove: removeRememberedPane,
    notify: reportChromeMessage,
  });

  /** Restore the newest archived tab set belonging to one legacy rail row. */
  const resumeArchivedWorktreeForRail = (path: string): void =>
    resumeArchivedWorktree(path, {
      manager: tabsRef.current,
      resumingWorkspaces: resumingWorkspacesRef.current,
      setResumingWorkspaces: (paths) => {
        resumingWorkspacesRef.current = paths;
      },
    });

  // The rail's useful five-session snapshot: loaded at boot — the same request
  // that decides whether the host supports sessions at all — and kept current
  // from there by the signals that move when a session log is written
  // (`recent-activity-sync.ts`), so a sentence in the sidebar is the one the
  // agent said last rather than the one it said at launch.
  useEffect(() => installRecentActivitySync(), []);
  useEffect(() => installAttentionBadgeSync(), []);
  useEffect(() => installNotificationActivation(focusRailPane), []);
  // The window's clone job outlives the Open Board, so its controller is
  // attached here for the window's whole life, not when the board mounts.
  useEffect(() => {
    if (!cloneHostAvailable) {
      return;
    }
    const controller = getCloneController();
    void controller.init();
    return () => controller.dispose();
  }, []);

  // The rail's tails: a debounced sync that re-reads a pane's newest turn only
  // when that pane's state actually moved. Inert off Electron, and the install
  // returns its own disposer, so this is the whole wiring.
  useEffect(() => installSessionTailSync(), []);
  // The Changes list's window-level triggers: visibility, focus and a pane
  // leaving `working`. Inert on a host with no `git_changes` channel.
  useEffect(() => (gitChangesAvailable ? installChangesTriggers() : () => {}), []);

  // The Open board's Sessions view reads the same store as the dock, so it
  // needs a scan even when the dock has never opened. Keyed on the board
  // opening: this is the earliest point that view can become reachable.
  /* oxlint-disable react-hooks/exhaustive-deps -- Preact signal: boardOpen.value is the reactive dep (keyed on the board opening, not on mount) */
  useEffect(() => {
    if (boardOpen.value) {
      void refreshSessions();
    }
  }, [boardOpen.value]);
  /* oxlint-enable react-hooks/exhaustive-deps */

  // `stageLauncher`: a finished clone aims the launcher at the new workspace (the board's own
  // consumer is not mounted). The Clone form closes unless it has a warning to be read, as the
  // board's does; a clone that ends while the form is shut aims the bar without surfacing it.
  /* oxlint-disable react-hooks/exhaustive-deps -- keyed on the signal; the handlers are rebuilt every render */
  useEffect(() => {
    const path = pendingCloneSelection.value;
    if (path === null || !stageLauncherEnabled()) return;
    pendingCloneSelection.value = null;
    const warned = (getCloneController().state.value.job?.warnings.length ?? 0) > 0;
    cloneFinished(path, warned, { aim: aimStageLauncher, leaveForm: leaveStageForm });
  }, [pendingCloneSelection.value]);
  /* oxlint-enable react-hooks/exhaustive-deps */

  /* oxlint-disable react-hooks/exhaustive-deps -- boot-once: the window's TabManager is built a single time */
  useEffect(() => {
    const host = stagesRef.current;
    if (!host) {
      return;
    }
    const manager = createTabManager(host, undefined, {
      // The current project's spaces, in the rail's order — the marks the
      // strip draws in both layouts (DL-35.3, amended 2026-10-07), so digits,
      // cycling and the swipe count them the same way.
      visibleTabIndexes: currentProjectSpaceOrder,
      onOpenTaskLauncher: openTaskLauncher,
      onRequestAttentionFocus: (tabIndex) => requestAttentionFocus(tabIndex),
      onToggleSettings: () => toggleSettings(),
      onCloneRepository: openCloneForm,
      onOpenFolder: () => {
        if (stageLauncherEnabled()) void openFolderFromStageLauncher();
      },
      onToggleUsage: () => toggleUsage(),
      onOpenUsage: () => openUsage(),
      onToggleMissionControl: () => missionControlRef.current.toggle(),
      onTabSwitch: (from, to) => missionControlRef.current.onTabSwitch(from, to),
      // The seam going live (Task 5): TabManager's `SurfaceStrip` consumer
      // (cycling, ⌘W routing, "last surface, not last tab", focus,
      // applySettings — src/terminal/tab-manager.ts:269) and the file
      // controller's production of it (file-surface-controller.ts) were both
      // already built and tested against a fake; this is the one line that
      // connects the real halves. Replaced `INERT_SURFACES`; since the
      // browser became a strip tab, the file controller is composed with the
      // browser surface here rather than passed bare — same seam, one more
      // occupant, TabManager untouched.
      surfaces: composeSurfaceStrip({
        beforeActivate: () => agentLaunchPage.close(),
        files: fileController,
        client: defaultBrowserClient,
        onChanged: () => tabsRef.current?.notifySurfacesChanged(),
      }),
    });
    tabsRef.current = manager;
    // The Install offer exists only where a host can open the pane (INST-S5).
    const unregisterInstallHost = agentLaunchPageAvailable
      ? registerAgentInstallHost(
          createAgentInstallHost({
            manager,
            checkoutRoots: () =>
              [...repositoryScans.value.values()].flatMap((scan) =>
                scan.kind === "repository" ? scan.worktrees.map((entry) => entry.path) : [],
              ),
            homeDir: () => getDesktopEnvironment().homeDir,
            revealStage: () => {
              settingsOpen.value = false;
              agentLaunchPage.close();
              boardOpen.value = false;
            },
            nextFrame: (run) => void requestAnimationFrame(run),
          }),
        )
      : () => {};
    // Usage analytics (spec §3): ask main for consent state — the read also
    // tells main a window is ready, which triggers an enabled run's initial
    // snapshot — and install the window-scoped counting effect. Both are
    // no-ops wherever the host cannot answer (Tauri, browser preview).
    void ensureTelemetryStateLoaded();
    const disposeUsageCounters = installUsageCounterEffects({
      tabCount: () => tabViews.value.length,
      paneCount: () => tabViews.value.reduce((total, tab) => total + (tab.panes?.length ?? 0), 0),
      browserVisible: () => browserSurfaceActive.value,
      explorerVisible: () =>
        dockVisible({
          dockOpen: settings.value.dockOpen,
          boardOpen: boardOpen.value,
        }) &&
        dockShows("explorer", resolveDockTab(settings.value.dockTab, sessionsSupported.value)),
      usageVisible: () =>
        dockVisible({
          dockOpen: settings.value.dockOpen,
          boardOpen: boardOpen.value,
        }) && dockShows("usage", resolveDockTab(settings.value.dockTab, sessionsSupported.value)),
    });
    if (updatePreview === null) {
      // Read the previous run's breadcrumb before starting a new check: if the
      // last install never landed, the user hears it here rather than
      // wondering why the version never changes. Reporting is fire-and-forget
      // — a diagnostic must never delay the terminal coming up.
      void takeUpdateOutcome().then((outcome) => {
        const message = attemptMessage(outcome, getDesktopEnvironment().platform);
        if (message !== null) {
          reportPersistError(message);
        }
      });
      void updater.start();
    }
    // A normal window opens the board, offering the last session rather than
    // reopening it (2026-09-27); an adopt window opens on the pane it
    // was created for and never shows the board at all (spec §9.2). Both
    // arms journal their own tabs afterward — the adopt window's `isMain:
    // false` so a later-detached pane folds into the main window's record on
    // the next boot.
    //
    // `init()` runs FIRST in both modes — it installs the PTY output and
    // exit listeners, and an adopted pane is dead without them.
    void manager
      .init()
      .then(async () => {
        const label = await currentWindowLabel();
        if (!bootOpensTheBoard(boot)) {
          const ok = await manager.adoptIntoNewTab(boot.kind === "adopt" ? boot.token : "");
          if (!ok) {
            // Spec §13: a failed claim in a freshly booted window closes
            // that window — there is nothing else for it to show.
            void getCurrentWindow().close();
            return;
          }
          await initSessionJournal({
            capture: () => manager.captureSession(),
            windowLabel: label,
            isMain: false,
          });
          return;
        }
        // Read the last session BEFORE the journal starts writing, and hold
        // its record while the offer stands: the journal's first capture of
        // this empty window would otherwise erase what the board offers.
        const records = await readLastSession(
          restoreDeps({ manager, files: fileController }),
        ).catch((err: unknown) => {
          console.error("reading the last session failed:", err);
          return new Map<string, WindowRecord>();
        });
        lastSession.value = summarizeLastSession(records, label);
        // `stageLauncher`: fold the previous main record into the remembered rows BEFORE the
        // journal's first write replaces it. Once the rows are safely stored the record need not
        // be held any more; held, it would be merged again next boot and bring back a row the
        // user forgot in between.
        const rememberedSeeded = await seedRememberedPanes({
          enabled: stageLauncherEnabled(),
          mainLabel: label,
          readRecords: readWindowRecords,
        });
        await initSessionJournal({
          capture: () => manager.captureSession(),
          windowLabel: label,
          isMain: true,
          holdEmpty: () => shouldHoldRecord(lastSession.value !== null, rememberedSeeded),
        });
        // `stageLauncher` on: the stage hosts the launcher instead (LCH-1). The record is still
        // read and held above, so nothing is erased; only the board that offered it stays down.
        if (bootRaisesTheBoard(boot, stageLauncherEnabled())) {
          boardOpen.value = true;
        }
      })
      .catch((err: unknown) => {
        // Without this an init failure is an unhandled rejection AND the
        // board never opens, so the window is simply blank with no way
        // forward. Journal init is skipped on this path — there is nothing
        // live yet to capture.
        console.error("Failed to initialize terminals:", err);
        if (bootOpensTheBoard(boot)) {
          if (bootRaisesTheBoard(boot, stageLauncherEnabled())) {
            boardOpen.value = true;
          }
          return;
        }
        void getCurrentWindow().close();
      });
    return () => {
      unregisterInstallHost();
      disposeUsageCounters();
      manager.dispose();
    };
  }, []);
  /* oxlint-enable react-hooks/exhaustive-deps */

  // Installs the file-changed listener and the focus reconcile (spec §5) —
  // own effect, separate from the tab manager's mount above, since the two
  // lifecycles do not depend on each other (spec §2.3's seam).
  useEffect(() => {
    void fileController.init();
    return () => {
      fileController.dispose();
    };
  }, [fileController]);

  // Points the explorer panel and the strip's file segment at the active
  // terminal tab's workspace (`file-surface-store.ts`'s `setActiveWorkspace`
  // doc comment names App as this caller). Null for a tab with no workspace
  // (pre-0.2.2 restored, or a bare `newTab()`) — never a `$HOME` fallback
  // (spec §2.1).
  //
  // `tabViews.value[activeTabIndex.value]` is `undefined`, not a tab with a
  // null workspace, the moment a FILE surface takes the stage: `disposeTab`/
  // `removeEmptyTab` set `active = -1` and hand the stage to `surfaces` in
  // the same synchronous pass (spec §7, "last surface, not last tab"). Now
  // that `surfaces: fileController` is wired above, that pass runs for real
  // — and without this guard, this effect fires one render later and
  // clobbers `activeWorkspace` back to null, pulling the strip's file
  // segment and the panel's tree out from under the surface `disposeTab`
  // just activated. `setActiveWorkspace`'s own doc comment already says this
  // setter is "deliberately NOT called when the window runs out of terminal
  // tabs" — this is that rule enforced at its one call site.
  // Opening anything else answers the last-session offer: once a tab exists
  // the offer is gone for good, and the journal stops holding its record.
  useSignalEffect(() => {
    if (tabViews.value.length > 0 && lastSession.value !== null) {
      discardLastSession();
    }
  });

  useSignalEffect(() => {
    const active = tabViews.value[activeTabIndex.value];
    if (active === undefined) {
      return;
    }
    setActiveWorkspace(active.workspacePath);
  });

  // A retry is tied to the exact text, workspace, agent and tab created by the
  // failed attempt. Editing the request or closing that tab withdraws recovery
  // instead of redirecting changed text to a stale pane.
  useSignalEffect(() => {
    const attempt = launchAttempt.value;
    if (attempt === null) {
      return;
    }
    // The tab snapshot is the reactive revision for TabManager's private pane
    // ownership map. A split/close publishes a new snapshot, rerunning this
    // effect so stale recovery copy cannot outlive its exact pane.
    const targetTabExists = tabViews.value.some((tab) => tab.key === attempt.tabKey);
    const targetPaneExists = tabsRef.current?.canFocusTaskPrompt(attempt.tabKey) === true;
    const retryTargetExists =
      !launchCanRetryPrompt(attempt.outcome) ||
      tabsRef.current?.canRetryTaskPrompt(attempt.tabKey) === true;
    if (
      !taskLaunchRecoveryValid({
        targetTabExists,
        targetPaneExists,
        retryTargetExists,
        attemptMatchesDraft: attemptMatchesDraft(attempt, newTaskDraft.value),
      })
    ) {
      launchAttempt.value = null;
    }
  });

  useEffect(() => {
    let unlisten: UnlistenFn | undefined;
    // One builder per flow: the dialog title and OK label differ, so a
    // single shared `ask` closure would title a window-close dialog
    // "Quit Deck". `flush` is NOT built here — quit and close need opposite
    // journal behavior (see below), so each installs its own.
    const answering = (copy: ConfirmCopy) => ({
      ask: (text: string) =>
        ask(text, {
          title: copy.title,
          kind: "warning" as const,
          okLabel: copy.okLabel,
          cancelLabel: "Cancel",
        }),
    });
    installQuitGuard({
      quit: {
        ...answering(QUIT_COPY),
        // Quitting persists the journal so the next launch restores it.
        // Suspend FIRST: the window is going away, so a pane-exit signal
        // re-arming the debounce after the flush must not clobber the
        // flushed record mid-teardown (M1a). No resume needed.
        flush: async () => {
          suspendSessionJournal();
          await Promise.all([
            flushSettingsSave(),
            // `force`, because the line above suspended: without it this pair
            // cancelled the armed debounce and then wrote NOTHING, so quitting
            // within a second of opening or switching a tab dropped that
            // change from `session.json` entirely.
            flushSessionJournal({ force: true }),
          ]);
        },
        confirm: (requestId: number) => defaultPtyClient.confirmQuit(requestId),
        cancel: (requestId: number) => defaultPtyClient.cancelQuit(requestId),
      },
      close: {
        ...answering(WINDOW_CLOSE_COPY),
        // A deliberate window close CLEARS the record instead of flushing
        // it: persisting it here would write the very tabs being closed,
        // and the next boot's fold-in (or macOS re-`activate`) would
        // resurrect them as ghost tabs. Suspend FIRST: a pending debounced
        // write firing AFTER clearWindowRecord would re-write the record it
        // just cleared, resurrecting the same ghost tabs (M1b). No resume
        // needed — the window is going away. A window still offering the last
        // session holds no tabs of its own; its record IS the offer, so it
        // stays for the next launch rather than being cleared unanswered.
        flush: async () => {
          suspendSessionJournal();
          await Promise.all([
            flushSettingsSave(),
            lastSession.value === null
              ? currentWindowLabel().then((label) => clearWindowRecord(label))
              : Promise.resolve(),
          ]);
        },
        confirm: (requestId: number) => defaultPtyClient.confirmCloseWindow(requestId),
        cancel: (requestId: number) => defaultPtyClient.cancelCloseWindow(requestId),
      },
    })
      .then((fn) => {
        unlisten = fn;
      })
      .catch((err: unknown) => {
        console.error("Failed to install quit guard:", err);
      });
    return () => unlisten?.();
  }, []);

  // Grabs arrive from the browser panel's page, not from a Deck surface, so
  // this listener is installed for the window's life rather than while some
  // component is mounted: the panel can be closed and reopened, and the pane a
  // grab lands in has nothing to do with the panel's own state.
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    void initBrowserBridge({
      client: defaultBrowserClient,
      // One write per committed main-frame navigation — what a cold open
      // restores (browser productization §3).
      onCommittedNavigation: (url) => updateSettings({ browserLastUrl: url }),
      // Wired, and deliberately not reached while `GRAB_PASTE_DISABLED` is up
      // in `browser-store.ts`: a grab stops at the clipboard (2026-08-16). The
      // seam stays here so flipping that constant back is the whole revert.
      target: {
        activePaneId: () => tabsRef.current?.activePaneId() ?? null,
        paste: async (paneId, text) => {
          // `autoSend: false`, always — a grab is text from a page Deck did
          // not write, and nothing from there submits itself to an agent.
          const outcome = await (tabsRef.current?.injectIntoPane(paneId, text, {
            autoSend: false,
            expectedAgent: null,
          }) ?? Promise.resolve("no-target" as const));
          return outcome === "pasted" || outcome === "sent";
        },
      },
    })
      .then((fn) => {
        unlisten = fn;
      })
      .catch((err: unknown) => {
        console.error("Failed to listen for browser grabs:", err);
      });
    return () => unlisten?.();
  }, []);

  /* oxlint-disable react-hooks/exhaustive-deps -- installed for the window's life; the callbacks are stable */
  useEffect(() => {
    const unsubs: UnlistenFn[] = [];
    // Every File/Edit/View/Window item whose accelerator the macOS menu now
    // owns, including New/Save Preset (unified onto this path — no more
    // menu:new-preset/menu:save-preset special cases, Task 4). The OS
    // consumes the chord before the webview sees it, so the item has to run
    // the very action the keymap would have — same dispatch table, via
    // `runAction`. The payload crosses an IPC boundary as a plain string, so
    // it is validated rather than cast.
    void listen<string>(
      "menu:action",
      createMenuActionHandler((action) => {
        if (isUpdateMenuAction(action)) {
          void runUpdateMenuAction(action, {
            controller: updater,
            openUrl: (url) => defaultLinkClient.openUrl(url),
            notify: async (body, kind) => {
              await message(body, { title: "SpaceVibe Deck", kind });
            },
            report: (diagnostic, error) => console.error(`${diagnostic}:`, error),
          });
          return;
        }
        if (action === SEND_FEEDBACK_ACTION) {
          defaultLinkClient
            .openUrl(feedbackUrl(appVersion.value, getDesktopEnvironment().platform))
            .catch(async (error: unknown) => {
              console.error("Opening the feedback page failed:", error);
              await message("Couldn't open the feedback page in your browser.", {
                title: "SpaceVibe Deck",
                kind: "error",
              }).catch((dialogError: unknown) => {
                console.error("Feedback error dialog failed:", dialogError);
              });
            });
          return;
        }
        if (isShortcutAction(action)) {
          tabsRef.current?.runAction(action);
        }
      }),
    ).then((fn) => unsubs.push(fn));
    return () => unsubs.forEach((fn) => fn());
  }, []);
  /* oxlint-enable react-hooks/exhaustive-deps */

  // Push theme colors into terminals and the chrome CSS vars
  useSignalEffect(() => {
    const current = settings.value;
    tabsRef.current?.applySettings(current);
    const theme = activeTheme(current);
    applyThemeVars(document.documentElement.style, theme);
    // The mode drives the preset's `dark:` variants; a palette arrives through `applyThemeVars`
    // (UI-2). The class sits on the root so a portalled popup inherits it.
    document.documentElement.classList.toggle("dark", theme.type === "dark");
  });

  /**
   * Open workspace roots, most relevant first (design §3.1).
   *
   * The active tab's own workspace leads, because a ⌘+click lands in a pane of
   * the tab that is on the stage, and a repository opened twice (a worktree
   * beside its main checkout) must resolve to the one the user is looking at.
   * Duplicates and nulls are dropped: the list is a question sent over IPC,
   * not a rendering.
   */
  const workspaceRoots = (): string[] => {
    const active = tabsRef.current?.activeWorkspacePath() ?? null;
    const roots = new Set<string>();
    if (active !== null) {
      roots.add(active);
    }
    for (const tab of tabViews.value) {
      if (tab.workspacePath !== null) {
        roots.add(tab.workspacePath);
      }
    }
    return [...roots];
  };

  /**
   * A path an agent printed, activated by ⌘+click (design §3).
   *
   * `link-provider.ts` raises the intent and this is the only place that
   * decides what happens to it — which is what keeps the provider from
   * importing the file layer and `TabManager` from learning what a file is.
   * The decision itself is pure (`decideLinkTarget`); everything here is the
   * async that surrounds it: ask main which workspace holds the file, then
   * open it in Deck, in the selected editor, or in the selected app.
   *
   * The request is cleared before the await, so a second click during a slow
   * `workspace_for_path` raises a fresh one rather than being read twice.
   */
  useSignalEffect(() => {
    const request = pathOpenRequest.value;
    if (request === null) {
      return;
    }
    pathOpenRequest.value = null;
    const roots = workspaceRoots();
    void (async () => {
      const [root] = await Promise.all([
        workspaceForPath(request.path, roots),
        // The apps are scanned lazily: this is usually already answered (the
        // toolbar asks on mount), and on the first click of a session it is
        // the one hop that decides whether the fallback app exists at all.
        ensureExternalAppsScanned(),
      ]);
      const target = decideLinkTarget({
        path: request.path,
        line: request.line,
        column: request.column,
        workspaceRoot: root,
        appId: resolveExternalApp(
          settings.value.externalAppId,
          installedExternalAppIds(),
          // A host with no `external_apps` channel is not an empty machine:
          // on Tauri the click has to keep reaching `open_editor` (design §5).
          externalAppsAvailable,
        ),
      });
      switch (target.kind) {
        case "deck":
          // A preview tab, matching the tree's single click (DL/file-explorer
          // spec §4.1): the first edit promotes it, so a link followed and
          // abandoned does not accumulate tabs.
          await fileController.openFile(target.workspacePath, target.path, false, {
            line: target.line,
            column: target.column,
          });
          return;
        case "editor": {
          // Through the SAME builder the link provider used before this work,
          // so the request `open_editor` validates has not changed shape —
          // which is what keeps `src-tauri/src/links.rs` a valid twin.
          const request = buildOpenEditorRequest(
            target.editor,
            "",
            target.path,
            target.line,
            target.column,
          );
          if (request === null) {
            return;
          }
          await defaultLinkClient.openEditor(request).catch((error: unknown) => {
            reportPersistError(`Couldn't open the editor: ${String(error)}`);
          });
          return;
        }
        case "app":
          await openInApp({
            appId: target.appId,
            path: target.path,
            isDirectory: false,
            line: target.line,
            column: target.column,
          }).catch((error: unknown) => {
            reportPersistError(`Couldn't open ${externalAppLabel(target.appId)}: ${String(error)}`);
          });
          return;
        case "unavailable":
          reportPersistError(target.reason);
      }
    })();
  });

  // The agent probe, started at boot rather than when a panel that needs it is
  // already on screen: discovery spends an interactive login shell and measured
  // ~1.1s here (see `agent-detection-store.ts`), so a picker that probes on
  // open offers "Shell only" for a second first. Reading `customAgents` also
  // re-runs this on every settings broadcast, so it uses the prime, which
  // probes only for a new name list or an answer minutes old: a broadcast that
  // leaves the list alone does not spend a login shell every 30 s.
  useSignalEffect(() => {
    void primeAgentsDetected(probeNames(settings.value.customAgents));
  });

  // The external-app scan, started at boot for the same reason: the toolbar's
  // split-button is ABSENT until it answers (design §4.1), and a control that
  // appears a second after the window does reads as a glitch. A handful of
  // `stat` calls plus one icon read per hit, so unlike the agent probe it
  // spends no shell.
  useEffect(() => {
    void ensureExternalAppsScanned();
  }, []);

  /**
   * The launcher's one launch path (design §8). `App` composes the command and
   * asks `TabManager` to materialize and deliver; the board says what happened.
   *
   * `sendPrompt` false is `Open agent first` — the same resolution, no prompt.
   *
   * Nothing falls back. A draft naming an agent that cannot run is refused
   * before it reaches here, and a command the shell guard rejects is reported
   * rather than silently stripped: design §7 forbids a substitution the user
   * did not see.
   */
  function completeTaskHandoff(): void {
    launchAttempt.value = null;
    clearDraft();
    boardOpen.value = false;
  }

  function runTaskOperation(
    pending: LauncherPending,
    operation: () => Promise<LaunchTaskOutcome>,
  ): Promise<LaunchTaskOutcome> {
    if (workspaceDropChecking.value) return Promise.resolve("spawn-failed");
    if (taskOperationFlight.current !== null) {
      return taskOperationFlight.current;
    }
    taskOperationPending.value = pending;
    const flight = operation().finally(() => {
      if (taskOperationFlight.current === flight) {
        taskOperationFlight.current = null;
        taskOperationPending.value = null;
      }
    });
    taskOperationFlight.current = flight;
    return flight;
  }

  function applyTaskLaunchResult(
    result: LaunchTaskResult,
    draft: NewTaskDraft,
    workspacePath: string,
    agentId: string | null,
    sendPrompt: boolean,
  ): LaunchTaskOutcome {
    if (result.tabKey !== null) {
      // The recents write used to live in the old `handleOpen`. Losing it
      // would freeze row order, the row's remembered-agent line, and the seed
      // the next selection reads — with no failing test to say so.
      recordWorkspaceOpen(workspacePath, undefined, agentId);
    }
    if (agentId !== null && sendPrompt && result.tabKey !== null && draft.prompt.trim() !== "") {
      launchAttempt.value = {
        tabKey: result.tabKey,
        prompt: draft.prompt.trim(),
        workspacePath,
        agentId,
        modelId: draft.modelId,
        reasoningEffort: draft.reasoningEffort,
        outcome: result.outcome,
      };
    }
    if (launchClearsDraft(result.outcome)) {
      completeTaskHandoff();
    }
    return result.outcome;
  }

  async function performTaskLaunch(
    draft: NewTaskDraft,
    sendPrompt: boolean,
  ): Promise<LaunchTaskOutcome> {
    const workspace = draft.workspacePath;
    const agentId = draft.agentId;
    if (workspace === null || agentId === null) {
      return "spawn-failed";
    }
    if (agentId === TERMINAL_LAUNCH_ID) {
      // The board's Terminal card: a bare shell tab, no command and no prompt.
      const result = (await tabsRef.current?.launchTask(
        {
          layout: BUILT_IN_PRESET.layout,
          cwds: [workspace],
          agent: null,
          workspacePath: workspace,
          launchCommand: null,
        },
        null,
      )) ?? { outcome: "spawn-failed" as const, tabKey: null };
      return applyTaskLaunchResult(result, draft, workspace, null, false);
    }
    const composed = composeLaunchCommand({
      agentId,
      capability: mergeRuntimeDefaults(
        runtimeFor(agentId),
        settings.value.agentRuntimeDefaults[agentId],
      ),
      baseCommand: agentLaunchCommand(
        agentId,
        settings.value.launchProfiles,
        settings.value.defaultLaunchProfiles,
        settings.value.customAgents,
      ),
      modelId: draft.modelId,
      reasoningEffort: draft.reasoningEffort,
      declaredModels: settings.value.agentModels,
    });
    if (!composed.ok) {
      return "spawn-failed";
    }
    const result = (await tabsRef.current?.launchTask(
      {
        layout: BUILT_IN_PRESET.layout,
        cwds: [workspace],
        agent: agentId,
        workspacePath: workspace,
        launchCommand: composed.command,
      },
      sendPrompt ? draft.prompt : null,
    )) ?? { outcome: "spawn-failed" as const, tabKey: null };
    return applyTaskLaunchResult(result, draft, workspace, agentId, sendPrompt);
  }

  function handleLaunchTask(draft: NewTaskDraft, sendPrompt: boolean): Promise<LaunchTaskOutcome> {
    return runTaskOperation(sendPrompt ? "sending-prompt" : "opening-agent", () =>
      performTaskLaunch(draft, sendPrompt),
    );
  }

  async function performTaskPromptRetry(): Promise<LaunchTaskOutcome> {
    const attempt = launchAttempt.value;
    if (
      attempt === null ||
      !attemptMatchesDraft(attempt, newTaskDraft.value) ||
      !launchCanRetryPrompt(attempt.outcome)
    ) {
      return "prompt-not-sent";
    }
    const outcome =
      (await tabsRef.current?.retryTaskPrompt(attempt.tabKey, attempt.prompt, attempt.agentId)) ??
      "prompt-not-sent";
    if (launchClearsDraft(outcome)) {
      completeTaskHandoff();
      return outcome;
    }
    launchAttempt.value = { ...attempt, outcome };
    return outcome;
  }

  function handleRetryTaskPrompt(): Promise<LaunchTaskOutcome> {
    return runTaskOperation("retrying-prompt", performTaskPromptRetry);
  }

  function focusTaskLaunchTarget(): void {
    const attempt = launchAttempt.value;
    if (attempt === null) {
      return;
    }
    if (tabsRef.current?.canFocusTaskPrompt(attempt.tabKey) !== true) {
      launchAttempt.value = null;
      return;
    }
    boardOpen.value = false;
    if (tabsRef.current?.focusTaskPrompt(attempt.tabKey) !== true) {
      launchAttempt.value = null;
    }
  }

  function clearTaskLaunchDraft(): void {
    launchAttempt.value = null;
    clearDraft();
  }

  function openTaskBoard(): void {
    if (taskOperationPending.value === null) {
      agentLaunchPage.close();
      boardOpen.value = true;
    }
  }

  /**
   * ⌘T (`new-tab`), reached through `TabManager.newTab()` with the active
   * tab's workspace. Quick Launch is deferred out of this release; since
   * `openspec/changes/rail-create-consolidation` (2026-09-02) the chord raises
   * the same agent list every rail card's `+` raises, FREE-STANDING under the
   * stage strip with a heading that states the destination — not a shell in
   * that checkout, which was a process started without a word about where.
   * With no workspace to name, the Open board is the honest answer. This
   * never calls back into `newTab()`, which is what removed the recursion the
   * old `null` branch had when no tab was active.
   */
  function openTaskLauncher(workspacePath: string | null, options?: LaunchOpenOptions): void {
    // `stageLauncher`: with no live space the resident bar is the launcher, so the chord focuses it
    // instead of raising the Open board.
    if (agentLaunchPageAvailable && workspacePath === null && stageLauncherEnabled()) {
      if (agentLaunchPage.request.value !== null) agentLaunchPage.close(true);
      else openAgentLaunchPage(null);
      return;
    }
    if (agentLaunchPageAvailable && workspacePath !== null) {
      if (agentLaunchPage.request.value !== null) agentLaunchPage.close(true);
      else openAgentLaunchPage(workspacePath, options);
      return;
    }
    if (taskOperationPending.value !== null) {
      return;
    }
    // A second ⌘T while the list is up closes it — the toggle every anchored
    // trigger has, so the chord is not the one create control without one.
    if (railKeyboardMenuFor.value !== null) {
      railKeyboardMenuFor.value = null;
      return;
    }
    if (workspacePath === null) {
      openTaskBoard();
      return;
    }
    // The rail is the only other caller of the scan, and top-tab mode never
    // mounts a rail: without this the heading would name a git checkout by its
    // bare folder and drop its branch exactly in the layout that has no other
    // create control. The menu reads `repositoryScans` in render, so it
    // re-derives its subject when the scan lands.
    ensureRepositoriesScanned([workspacePath]);
    railKeyboardMenuFor.value = workspacePath;
  }

  /** How the command bar shows now: not at all, as the stage's own surface, or over a live space. */
  function stageBarModeNow() {
    return stageBarMode({
      stageLauncher: stageLauncherEnabled(),
      liveTabCount: tabViews.value.length,
      otherSurfaces: fileController.total() + (browserOpen.value ? 1 : 0),
      boardOpen: boardOpen.value,
      requestOpen: agentLaunchPage.request.value !== null,
      requestResident: agentLaunchPage.request.value?.resident === true,
    });
  }

  /** The project the resident bar is aimed at while no request holds a target. */
  function residentLauncherPath(): string | null {
    return stageLauncherChoice.value ?? workspacesData.value.recents[0]?.path ?? null;
  }

  function focusStageBar(): void {
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(".stage-launcher .command-bar__filter")?.focus(),
    );
  }

  /** Aim the bar at a project: the open request's target, else the resident bar's own choice. */
  function aimStageLauncher(path: string): boolean {
    ensureRepositoriesScanned([path]);
    if (agentLaunchPage.request.value !== null) return agentLaunchPage.retarget(path);
    stageLauncherChoice.value = path;
    return true;
  }

  function openAgentLaunchPage(requested: string | null, options?: LaunchOpenOptions): void {
    if (
      taskOperationPending.value !== null ||
      settingsOpen.value ||
      editorRequest.value !== null ||
      saveDialogOpen.value ||
      agentQuickPickerOpen.value ||
      usageConsentOpen.value
    )
      return;
    // The resident bar is the surface already: aim it and give it the keyboard.
    if (stageBarModeNow() === "resident") {
      if (requested !== null) aimStageLauncher(requested);
      focusStageBar();
      return;
    }
    const workspacePath = requested ?? workspacesData.value.recents[0]?.path ?? null;
    if (workspacePath === null) return;
    beginLaunchRequest(workspacePath, options);
  }

  /** Opens the launcher's request on a workspace: the captured target and how to launch from it. */
  function beginLaunchRequest(workspacePath: string, options?: LaunchOpenOptions): void {
    const manager = tabsRef.current;
    const roots = () =>
      [...repositoryScans.value.values()].flatMap((scan) =>
        scan.kind === "repository" ? scan.worktrees.map((entry) => entry.path) : [],
      );
    const target = manager?.captureAgentLaunchTarget(workspacePath, roots());
    if (!manager || !target) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // The rail stays live behind the page, so a second checkout's `New agent`
    // can reopen it. `boardOpen` was already cleared by the first open, which
    // is why the debt is inherited from the outgoing request instead.
    const returnToBoard = boardOpen.value || agentLaunchPage.request.value?.returnToBoard === true;
    boardOpen.value = false;
    railKeyboardMenuFor.value = null;
    // The page lists every project the rail does, so it needs their scans even
    // where no rail is mounted (top-tab mode).
    ensureRepositoriesScanned([
      workspacePath,
      ...tabViews.value.flatMap((tab) => (tab.workspacePath === null ? [] : [tab.workspacePath])),
      ...shownWorkspaces.value.map((recent) => recent.path),
    ]);
    agentLaunchPage.open({
      target,
      returnToBoard,
      resident: stageBarModeNow() === "resident",
      startNewSpace: options?.newSpace === true,
      releaseStage: () => {
        for (const element of document.querySelectorAll<HTMLElement>(
          ".stage > .stage__tabs, .stage > .stage__surface",
        ))
          element.inert = false;
      },
      retarget: (path) => manager.captureAgentLaunchTarget(path, roots()),
      launch: async (agentId, canCommit, placement, current, override) => {
        const result = await manager.launchAgentAtTarget(
          placement === "new-space"
            ? { kind: "new-space", workspacePath: current.workspacePath }
            : current,
          agentId,
          canCommit,
          roots,
          override,
        );
        // A space the launch created beside the folder's others — the `New
        // space` press, or a captured new-space target (RAIL4) — is named
        // for its folder and agent; the user's own name replaces this one
        // like any other (DL-35.3).
        if (
          result.kind === "spawned" &&
          (placement === "new-space" || current.kind === "new-space")
        ) {
          const index = tabViews.value.findIndex((tab) => tab.key === result.receipt.tabKey);
          const label =
            agentId === TERMINAL_LAUNCH_ID
              ? "Terminal"
              : (launcherAgents().find((agent) => agent.id === agentId)?.label ?? agentId);
          if (index >= 0)
            manager.renameTab(index, autoSpaceName(folderName(current.workspacePath), label));
        }
        return result;
      },
      // The command bar's Run: every picked agent, chained from the captured target (LCH-6).
      launchMany: async (agents, canCommit, current) =>
        settleLaunchMany(
          await manager.launchAgentsAtTarget(current, agents, canCommit, roots),
          agents,
          current,
          {
            clearChoice: () => {
              stageLauncherChoice.value = null;
            },
            recordOpen: (path, agentId) => recordWorkspaceOpen(path, undefined, agentId),
            nameNewSpace,
          },
        ),
      reveal: (receipt, canFocus) =>
        requestAnimationFrame(() => {
          if (canFocus() && !settingsOpen.value && !boardOpen.value)
            manager.focusAgentLaunch(receipt);
        }),
      restoreFocus: (canRestore) =>
        requestAnimationFrame(() => {
          if (!canRestore() || settingsOpen.value) return;
          if (returnToBoard) {
            boardOpen.value = true;
            return;
          }
          if (trigger?.isConnected && !trigger.closest("[inert]")) trigger.focus();
          else manager.focusActive();
        }),
    });
  }

  /** The launch page's context row, derived from the rail so both name projects alike. */
  function launchContextRow(target: AgentLaunchTarget): AgentLaunchContextProps {
    const tabs = tabViews.value;
    const recents = shownWorkspaces.value.map((recent) => recent.path);
    const stream = buildAgentRail({
      tabs,
      activeIndex: activeTabIndex.value,
      scans: repositoryScans.value,
      workspaceHistoryPaths: recents,
      railOrder: settings.value.railOrder,
      now: Date.now(),
    }).stream;
    const agentId =
      target.kind === "split"
        ? tabs
            .find((tab) => tab.key === target.tabKey)
            ?.panes?.find((pane) => pane.paneId === target.paneId)?.agent
        : null;
    const agentLabel =
      agentId == null
        ? null
        : (launcherAgents().find((agent) => agent.id === agentId)?.label ?? agentId);
    const retarget = (path: string): void => {
      ensureRepositoriesScanned([path]);
      agentLaunchPage.retarget(path);
    };
    return {
      context: buildLaunchContext({ stream, scans: repositoryScans.value, target, agentLabel }),
      homeDir: getDesktopEnvironment().homeDir,
      disabled: agentLaunchPage.pending.value,
      onSelectWorkspace: retarget,
      onSelectCheckout: retarget,
      onPickFolder: async () => {
        const picked = await openDialog({ directory: true, multiple: false });
        if (typeof picked === "string") retarget(picked);
      },
    };
  }

  /** The live agent choices shared by both launcher surfaces. */
  const launcherAgents = () =>
    agentOptions(detectedAgents.value, settings.value.customAgents, settings.value.disabledAgents);

  /** Each launch-page agent's commands (PAGE3/PAGE4): the page never reads settings itself. */
  const launchPageCommands = (): Readonly<Record<string, LaunchCommandChoices>> => {
    const { launchProfiles, defaultLaunchProfiles, customAgents } = settings.value;
    return Object.fromEntries(
      launcherAgents().flatMap((agent) => {
        const choices = agentLaunchCommandChoices(
          agent.id,
          launchProfiles,
          defaultLaunchProfiles,
          customAgents,
        );
        return choices === null ? [] : [[agent.id, choices]];
      }),
    );
  };

  const stageActions = createStageLauncherActions({
    setNotice: (message) => {
      stageLauncherNotice.value = message;
    },
    hasRequest: () => agentLaunchPage.request.value !== null,
    residentPath: residentLauncherPath,
    requestPath: () => agentLaunchPage.request.value?.target.workspacePath ?? null,
    beginRequest: beginLaunchRequest,
    runMany: (requests, placement) => agentLaunchPage.runMany(requests, placement),
    shownPaths: () => shownWorkspaces.value.map((recent) => recent.path),
    rememberOnRail,
    aim: aimStageLauncher,
    addFolder: addFolderToRail,
    recentHead: () => workspacesData.value.recents[0],
    barMode: stageBarModeNow,
    openLauncher: openAgentLaunchPage,
    closeForm: closeStageForm,
    focusBar: focusStageBar,
    repoRootOf: (path) => {
      const scan = path === null ? undefined : repositoryScans.value.get(path);
      return scan?.kind === "repository"
        ? (scan.worktrees.find((entry) => !entry.bare)?.path ?? path)
        : path;
    },
    railVisible: () => Boolean(sidebar && railAvailable && !effectiveSidebarCollapsed()),
    requestRailWorktreeForm: requestWorktreeForm,
    openStageWorktreeForm: (repo) => openStageForm("worktree", repo),
    focusBarForWorktree: () => {
      stageBarWorktreeRequest.value += 1;
    },
    armBarForWorktree: (on) => {
      stageBarOpensForWorktree.value = on;
    },
  });

  // The rail's Worktree verb, with the launcher on, lands here (LW-7).
  useSignalEffect(() => {
    const asked = launcherWorktreeRequest.value;
    if (asked === null) return;
    launcherWorktreeRequest.value = null;
    stageActions.newWorktreeAt(asked.repoPath);
  });

  /** A space a launch created for a folder is named for it and the agent (DL-35.3). */
  function nameNewSpace(tabKey: number, workspacePath: string, agentId: string): void {
    const manager = tabsRef.current;
    const index = tabViews.value.findIndex((tab) => tab.key === tabKey);
    if (manager === null || index < 0) return;
    const label = launcherAgents().find((agent) => agent.id === agentId)?.label ?? agentId;
    manager.renameTab(index, autoSpaceName(folderName(workspacePath), label));
  }

  function runFromStageLauncher(
    agentIds: readonly string[],
    placement: AgentLaunchPlacement,
  ): void {
    stageActions.run(agentIds, {}, placement);
  }

  function pickStageLauncherProject(path: string): boolean | void {
    return stageActions.pickProject(path);
  }

  function openFolderFromStageLauncher(): Promise<void> {
    return stageActions.openFolder();
  }

  function showStageLauncherAt(path: string): void {
    stageActions.showAt(path);
  }

  function leaveStageForm(path: string | null): void {
    stageActions.leaveForm(path);
  }

  function newWorktreeFromStageLauncher(): void {
    stageActions.newWorktree();
  }

  function retargetStageLauncher(path: string): boolean {
    return stageActions.retarget(path);
  }

  /** Editor confirm: save the preset, then materialize a new tab. */
  async function handleEditorCreate(name: string, artifact: PresetArtifact): Promise<void> {
    const preset: Preset = {
      id: crypto.randomUUID(),
      name,
      layout: artifact.layout,
      ...(artifact.cwds ? { cwds: artifact.cwds } : {}),
    };
    savePreset(preset);
    const request = editorRequest.value;
    editorRequest.value = null;
    if (request === null) {
      return;
    }
    if (!livePresetOpensATab(boardOpen.value)) {
      return; // preset saved; the board stays up showing the new card
    }
    // Live window: inherit panes resolve to the focused pane's CWD;
    // the new tab stays in the active tab's workspace, not a nameless one.
    // Agent is null — the board is the only place an agent is chosen.
    const inherit = (await tabsRef.current?.activePaneCwd()) ?? null;
    const workspace = tabsRef.current?.activeWorkspacePath() ?? null;
    await tabsRef.current?.openFromPreset(
      preset.layout,
      resolveInheritedCwds(preset.layout, preset.cwds, inherit),
      {
        agent: null,
        ...(workspace !== null ? { workspacePath: workspace } : {}),
      },
    );
  }

  /** ⌘⇧S / menu: capture live layout into a new or existing preset. */
  async function handleSavePreset(target: SaveTarget, includeCwds: boolean): Promise<void> {
    const captured = await tabsRef.current?.captureActiveLayout();
    saveDialogOpen.value = false;
    if (!captured) {
      return;
    }
    const cwds =
      includeCwds && captured.cwds.some((cwd) => cwd !== null) ? captured.cwds : undefined;
    if (target.kind === "new") {
      savePreset({
        id: crypto.randomUUID(),
        name: target.name,
        layout: captured.layout,
        ...(cwds ? { cwds } : {}),
      });
      return;
    }
    const existing = presetsData.value.presets.find((preset) => preset.id === target.id);
    if (existing) {
      savePreset({
        id: existing.id,
        name: existing.name,
        layout: captured.layout,
        ...(cwds ? { cwds } : {}),
      });
    }
  }

  const sidebar = updatePreview?.sidebar ?? settings.value.tabBarPosition === "left";
  const railWithoutTabs = stageLauncherEnabled();
  const railAvailable = liveRailAvailable(tabViews.value.length, railWithoutTabs);
  const effectiveSidebarCollapsed = (): boolean =>
    sidebarEffectivelyCollapsed({
      liveTabCount: tabViews.value.length,
      railWithoutTabs,
      savedCollapsed: settings.value.sidebarCollapsed,
      dragCollapsed: sidebarWidthLive.value === null ? null : sidebarCollapseArmed.value,
    });
  // DL-28 (restored 2026-10-07): the rail's tools row exists only while a live
  // rail exists to hold it. Everywhere else — top-tab mode, an empty window —
  // `More` keeps the global group, so Settings and the Prompt Board never lose
  // their only pointer route.
  const railToolsMounted = sidebar && railAvailable;
  const sidebarPaintWidth = (): number =>
    sidebarPaintWidthFor({
      liveTabCount: tabViews.value.length,
      railWithoutTabs,
      savedCollapsed: settings.value.sidebarCollapsed,
      dragCollapsed: sidebarWidthLive.value === null ? null : sidebarCollapseArmed.value,
      savedWidth: settings.value.sidebarWidth,
      liveWidth: sidebarWidthLive.value,
    });
  // Written to `:root`, not handed to the shell as props — see
  // `sidebar-shell.ts` for the defect that forces it and the evidence behind
  // it. Reading the signals INSIDE the effect is what subscribes it, so a
  // drag and a settings flip both reach the column.
  useSignalEffect(() => {
    applySidebarShell(document.documentElement, {
      width: sidebarPaintWidth(),
      collapsed: effectiveSidebarCollapsed(),
      // The project rail has no avatar column: collapsed hides the rail, the strip's control returns it.
      column: railAvailable && !projectRailEnabled(),
      sidebar,
    });
  });
  useLayoutEffect(() => applyShellFrame(document.documentElement), []);
  const toggleSidebarCollapsed = (): void => {
    // Straight at the setting, unlike `toggle-explorer`: the explorer's chord
    // owns a focus guard because that panel can take focus off a pane, and a
    // second unguarded way in would bypass it. Collapsing the sidebar covers
    // no pane and moves no focus — the same reasoning `focusExpand`'s toolbar
    // button already runs on.
    updateSettings({ sidebarCollapsed: !settings.value.sidebarCollapsed });
  };
  const selectTab = (index: number): void => {
    agentLaunchPage.close();
    usageOpen.value = false;
    boardOpen.value = false;
    tabsRef.current?.selectTab(index);
  };
  /** A space's name (DL-35.3) is the tab's own; every surface reads it back. */
  const renameTab = (index: number, name: string | null): void => {
    tabsRef.current?.renameTab(index, name);
  };
  /**
   * The chrome's one tab-close entry point (RepositoryRail's "Close
   * workspace" row and TabBar's close button) — captures
   * `workspaceOrphanedByClose` BEFORE the close (indexes shift once
   * `tabViews` updates), then closes the file surface left behind, if any.
   * `closeWorkspace` has its own dirty guard (one `confirmDiscard` for the
   * whole workspace), so this never asks twice for the same files. `closeTab`
   * still runs the terminal-side busy guard on its own; nothing here bypasses
   * it.
   *
   * ⌘⇧W (`close-tab`) does NOT go through this — that action runs entirely
   * inside `TabManager`, which has no notion of a file surface's workspace.
   * Flagged in the report rather than fixed here: closing it means widening
   * `SurfaceStrip`, out of this task's file scope.
   */
  const closeTab = async (index: number): Promise<void> => {
    const orphaned = workspaceOrphanedByClose(tabViews.value, index);
    await tabsRef.current?.closeTab(index);
    if (orphaned !== null) {
      await fileController.closeWorkspace(orphaned);
    }
  };
  /**
   * The rail's per-agent ✕ (close model, 2026-08-22, table row 1).
   *
   * It goes through `closeTab`'s orphan sweep the same way, because the pane
   * may be the tab's last one and the tab would then go with it (row 2) —
   * which `TabManager` decides from the tab's real pane count, not from here.
   * Reading the orphan BEFORE the close is the same index-shift rule; when the
   * tab survives, no workspace is orphaned and the sweep is a no-op.
   */
  const closePaneAt = async (index: number, paneId: number): Promise<void> => {
    const orphaned = workspaceOrphanedByClose(tabViews.value, index);
    await tabsRef.current?.closePaneAt(index, paneId);
    // The tab survived (the pane was not its last) → nothing was orphaned,
    // whatever the pre-close read said.
    if (orphaned !== null && !tabViews.value.some((tab) => tab.workspacePath === orphaned)) {
      await fileController.closeWorkspace(orphaned);
    }
  };
  /**
   * The rail's project-header ✕ (table row 4): every tab of the project —
   * secondary worktrees included — then the project off the rail.
   *
   * Order matters in one direction only: the history removal is the SECOND
   * half of one act and must not happen when the first half did not.
   * `closeTabs` answers `false` for a cancelled busy dialog and disposes
   * nothing, so a user who backs out of "close 5 agents" keeps both their tabs
   * and their project row.
   */
  const closeProject = async (
    tabIndexes: readonly number[],
    historyPaths: readonly string[],
  ): Promise<void> => {
    const orphaned = workspacesOrphanedByClose(tabViews.value, tabIndexes);
    const closed = await tabsRef.current?.closeTabs(tabIndexes);
    if (closed !== true) {
      return;
    }
    for (const workspacePath of orphaned) {
      await fileController.closeWorkspace(workspacePath);
    }
    if (historyPaths.length > 0) {
      removeWorkspaceRecents(historyPaths);
    }
  };
  /**
   * The agent pane header's own buttons (DL-32.9). They act on the pane whose
   * header was pressed, so each handler resolves that pane's tab and goes
   * through the entry point the rail already uses for a pane-exact act.
   *
   * `createPaneHeaderHandlers` holds the rules; this only hands it the entry
   * points. Close goes through `closePaneAt`, so the pane's own ✕ and the
   * rail's ✕ are one close model. Re-registered each render so the handlers
   * never close over a stale `App`.
   */
  useEffect(() =>
    registerPaneHeaderActions(
      createPaneHeaderHandlers({
        tabIndexOf: (paneId) =>
          tabViews
            .peek()
            .findIndex((tab) => (tab.panes ?? []).some((pane) => pane.paneId === paneId)),
        focusPane: focusRailPane,
        activePaneId: () => tabsRef.current?.activePaneId() ?? null,
        splitActive: (direction) => void tabsRef.current?.splitActive(direction),
        toggleFocusExpand: () => updateSettings({ focusExpand: !settings.peek().focusExpand }),
        closePaneAt: (index, paneId) => void closePaneAt(index, paneId),
      }),
    ),
  );
  /**
   * The browser chip's select: the browser takes the stage, the file surface
   * steps back — App is the one module that sees both stores, so this is
   * where the "exactly one surface owns the stage" rule runs for chip clicks
   * (TabManager-initiated paths run it inside `composeSurfaceStrip`).
   * `notifySurfacesChanged` mirrors the file controller's `onSurfacesChanged`
   * wiring: a store-signal transition is invisible to `syncViews` otherwise.
   */
  const selectBrowserTab = (): void => {
    agentLaunchPage.close();
    // One body for both chips (`takeStageForSurface`), because the asymmetry
    // is the defect: this one used to leave the Board on the stage, so a press
    // left both flags true and ⌘W closed the Board's chip while the user was
    // looking at the browser.
    if (takeStageForSurface("browser", { files: fileController, client: defaultBrowserClient })) {
      tabsRef.current?.notifySurfacesChanged();
    }
  };
  /**
   * A dev server's Open in Deck: navigate the browser to exactly that URL.
   * `openBrowserAt` runs `takeStageForOpenedPage` BEFORE it flips its own flags,
   * so the launch page, the file surface, the Board and Mission Control are off
   * the stage by the time the browser claims it — unlike `toggle-browser`, which
   * restores the old page and swallows a failed open.
   */
  const openDevServerInDeck = (url: string) =>
    openBrowserAt(url, {
      client: defaultBrowserClient,
      prepareStage: () => {
        agentLaunchPage.close();
        takeStageForOpenedPage({ files: fileController, client: defaultBrowserClient });
      },
      onChanged: () => tabsRef.current?.notifySurfacesChanged(),
    });
  /** The browser chip's ✕: the chip leaves the strip, the page is kept. */
  const closeBrowserTab = (): void => {
    void closeBrowser(defaultBrowserClient);
    tabsRef.current?.notifySurfacesChanged();
    tabsRef.current?.focusActive();
  };
  /**
   * The Agent Board chip: it takes the stage from whichever surface has it.
   * Same reason as `selectBrowserTab` for living here — App is the one module
   * that sees all three surface stores, so "exactly one surface owns the
   * stage" runs here for chip clicks and inside `composeSurfaceStrip` for
   * TabManager-initiated paths.
   */
  const selectAgentBoardTab = (): void => {
    agentLaunchPage.close();
    if (
      takeStageForSurface("agent-board", { files: fileController, client: defaultBrowserClient })
    ) {
      tabsRef.current?.notifySurfacesChanged();
    }
  };
  /**
   * The Board chip's ✕: the chip leaves the strip and the Board's own state
   * resets (spec §4.4). Every pane it listed keeps running — the Board is a
   * view of the agents, never their owner.
   */
  const closeAgentBoardTab = (): void => {
    closeAgentBoard();
    tabsRef.current?.notifySurfacesChanged();
    tabsRef.current?.focusActive();
  };
  /**
   * The Board's notice line and its in-flight flag (spec §7). Window-scoped
   * and unpersisted, like every other surface-local signal in this component:
   * a reply that failed is a fact about this window's last press.
   *
   * The notice carries the pane it was said about, so selecting another card
   * cannot inherit it — see `BoardNotice`.
   */
  const boardNotice = useSignal<BoardNotice | null>(null);
  const boardSending = useSignal(false);
  /**
   * ONE call, shared with the panel state below, so the panel and the grid can
   * never disagree about which card is selected. `useAgentBoardView` is named
   * for its call site but is not a hook — it holds no state and calls none.
   */
  const boardView = useAgentBoardView();
  /**
   * The selected card's state, for the snapshot timer below.
   *
   * A ref rather than a closure over `boardView`, because the effect installs
   * ONCE and a captured `boardView` would be the one from the render that
   * installed it — permanently. The ref is written every render, so the timer
   * always asks about the selection the user is actually looking at.
   */
  const boardSelectedStateRef = useRef<string | null>(null);
  boardSelectedStateRef.current = boardView.selected?.state ?? null;
  const boardDeps: BoardActionDeps = {
    // The one production client, for Stop. Its `killForeground` is optional
    // because the channel is Electron-only; the action calls it with `?.()`.
    pty: defaultPtyClient,
    // A per-render snapshot: `null` until the manager is constructed, which
    // every member that uses it has to handle.
    manager: tabsRef.current,
    openTaskLauncher: () => openTaskLauncher(tabsRef.current?.activeWorkspacePath() ?? null),
    notifySurfacesChanged: () => tabsRef.current?.notifySurfacesChanged(),
    focusActive: () => tabsRef.current?.focusActive(),
    setNotice: (notice) => {
      boardNotice.value = notice;
    },
    notice: () => boardNotice.value,
    setSending: (sending) => {
      boardSending.value = sending;
    },
    isSending: () => boardSending.value,
    clearSelection: () => selectBoardCard(null, []),
    selectedPaneId: () => boardSelectedPaneId.value,
  };
  const boardActions = createBoardActions(boardDeps);
  const boardPanel = boardPanelState(boardDeps, boardView.selected);
  /**
   * The Board's half of the stage's exclusion backstop, beside the file/browser
   * one above. Same reason it exists: a click reaching one store directly — an
   * explorer row, a chip — never goes through `composeSurfaceStrip`'s mutual
   * exclusion.
   *
   * ONE effect, and the Board is the one that YIELDS. The winner is stated
   * rather than left to whichever signal moved last: a document and the browser
   * are opened by naming a THING (a file, a page), the Board by naming a VIEW.
   * The mirror image would close the document the user just opened.
   */
  useSignalEffect(() => {
    if (!agentBoardSurfaceActive.value) {
      return;
    }
    if (browserSurfaceActive.value) {
      stepAgentBoardBack();
      tabsRef.current?.notifySurfacesChanged();
    }
  });
  /**
   * Spec §7.3's refresh cadence. The timer only EXISTS while the Board holds
   * the stage — installing it unconditionally would leave a 500ms interval
   * running for the life of every window, and `installSnapshotRefresh`'s own
   * `onStage` guard covers the frames between the signal moving and this
   * effect re-running.
   */
  /* oxlint-disable react-hooks/exhaustive-deps -- Preact signal: agentBoardSurfaceActive.value is the reactive dep (the timer exists only while the board holds the stage) */
  useEffect(() => {
    if (!agentBoardSurfaceActive.value) {
      return;
    }
    return installSnapshotRefresh({
      selectedPaneId: () => boardSelectedPaneId.value,
      paneState: () => boardSelectedStateRef.current,
      onStage: () => agentBoardSurfaceActive.value,
    });
  }, [agentBoardSurfaceActive.value]);
  /* oxlint-enable react-hooks/exhaustive-deps */
  /**
   * Zero tabs = no Board (spec §4.2). `disposeTab`'s empty branch activates
   * surface 0 while `surfaces.total() > 0`, so a Board left open would take
   * the stage where the Open board belongs — and its chord is `scope: "pane"`,
   * so nothing could leave it. Closing the chip here keeps `total()` honest
   * WITHOUT touching close coordination, which is a fork this work does not
   * open.
   *
   * The second half is what makes that safe. `disposeTab` reads
   * `surfaces.total()` SYNCHRONOUSLY, a frame before this runs, and the
   * Board's chip is what makes that total 1 — so it activated the BOARD and
   * never reached its own `boardOpen.value = true`. Closing the chip here and
   * stopping would leave a window with no tab, no surface and no start
   * screen. `startSurfaceFollowsBoardClose` raises exactly what that branch
   * would have raised, and only when the Board was the last surface standing.
   */
  useSignalEffect(() => {
    const zeroTabs = {
      liveTabCount: tabViews.value.length,
      agentBoardOpen: agentBoardOpen.value,
      otherSurfaces: fileController.total() + (browserOpen.value ? 1 : 0),
    };
    if (!agentBoardClosesWithLastTab(zeroTabs)) {
      return;
    }
    closeAgentBoard();
    // With `stageLauncher` on, the launcher slot is the start surface, not the board.
    if (startSurfaceFollowsBoardClose(zeroTabs) && !stageLauncherEnabled()) {
      // `boardOpen` is the OPEN board's signal (chrome/events), never the
      // Agent Board's — the same write `disposeTab`'s else arm makes.
      boardOpen.value = true;
    }
  });
  // `stageLauncher` (plan F1): the last tab's close does not leave the Open board standing.
  useEffect(() => installStageLauncherCloseGuard(), []);
  const updateAction = (
    <UpdateAction
      view={updatePreview ?? updater.view.value}
      onCheck={() => {
        if (updatePreview === null) void updater.checkNow();
      }}
      onDownload={() => {
        if (updatePreview === null) void updater.download();
      }}
      onInstall={() => {
        if (updatePreview === null) void updater.installAndRelaunch();
      }}
      onRelaunch={() => {
        if (updatePreview === null) void updater.relaunch();
      }}
    />
  );
  /**
   * Every overlay that covers the terminal grid. The Prompt Board targets the
   * FOCUSED pane, so it must not open — or stay open — while one of these
   * hides it. The keyboard path is already gated by `scope: "pane"`; a button
   * onClick is a direct call and needs this guard of its own.
   *
   * One function, read in two places: the render body (for `promptsDisabled`)
   * and INSIDE the effect below. It has to be a function, not a captured
   * boolean — see the effect's own comment.
   *
   * The dock is deliberately absent: it is a column of the stage (DL-19.1),
   * so the pane a popover would paste into is still on screen beside it.
   * Only surfaces that COVER the pane belong here.
   */
  const overlayCoversPane = (): boolean =>
    agentLaunchPage.request.value !== null ||
    boardOpen.value ||
    settingsOpen.value ||
    // The page covers the stage's content area, and a native browser view wins
    // that contest whatever the z-index (`panelObscured` below).
    usageOpen.value ||
    editorRequest.value !== null ||
    saveDialogOpen.value ||
    // DL-35.1: Mission Control covers the stage, so it also hides the
    // browser's native view through `panelObscured` below.
    missionControlOpen.value;

  /**
   * Close an ALREADY OPEN popover the moment an overlay opens over it —
   * otherwise it keeps painting at z-100, above the Settings screen (z-35) it
   * is now covering nothing behind.
   *
   * The overlay signals are read INSIDE this callback on purpose.
   * `useSignalEffect` subscribes to exactly the signals its callback touches,
   * and it is created once; a boolean captured from the render body would make
   * this effect depend on `promptsOpen` alone, so opening Settings with ⌘,
   * would re-render App and never re-run this.
   */
  useSignalEffect(() => {
    if (promptsOpen.value && overlayCoversPane()) {
      promptsOpen.value = false;
    }
  });

  /**
   * Everything that must hide the browser surface's native view.
   *
   * Wider than `overlayCoversPane()` on purpose: that one answers "is the
   * FOCUSED PANE covered", which is about whether a pane-scoped action still
   * makes sense. This one answers "is any DOM pixel trying to paint over the
   * stage", because a native view wins that contest no matter the z-index.
   */
  // Electron-only, like the store behind it. No dismissed flag — the dialog
  // leaves when consent stops being unanswered, which main broadcasts to
  // every window (owner-decided 2026-08-22: a modal, not the notice row the
  // spec's §6 first shipped).
  //
  // Read off the store rather than recomputed here (2026-08-23): the same
  // answer has to reach `openOverlayRanks()`, and two call sites deciding
  // separately whether a modal is up is how the guard came to disagree with
  // the screen in the first place.
  const showUsageConsent = usageConsentOpen.value;
  const panelObscured = (): boolean =>
    browserPanelObscured({
      overlayCoversPane: overlayCoversPane(),
      // A launch-time modal on the shared scrim: same reason as the quick
      // picker below — it paints over the stage, so the native browser view
      // must go or the dialog draws underneath it.
      usageConsentOpen: showUsageConsent,
      // Same reason, one surface later (2026-08-27): a worktree card's segment
      // and actions menus are `position: fixed` and placed to the RIGHT of the
      // rail, i.e. over the stage — so the native browser view must go or they
      // draw underneath it.
      railCardMenuOpen: railCardMenuOpen.value,
      // A DOM surface cannot cover a native `WebContentsView`: with the Board
      // on the stage the browser's view must go, or the Board draws underneath
      // the page it just replaced.
      agentBoardActive: agentBoardSurfaceActive.value,
      // `agentQuickPickerOpen` is deliberately here and NOT in
      // `overlayCoversPane()`: it is a modal on the same scrim as the other two
      // (`openOverlayRanks()` already ranks it as one), so it paints over the
      // stage and the native view must go — but it opens a NEW tab rather than
      // covering the focused one, so the pane-scoped question that
      // `overlayCoversPane()` answers is a different one. Missing from here
      // until 2026-08-16, which meant ⌘T over an open browser tab drew the
      // picker underneath the `WebContentsView`.
      agentQuickPickerOpen: agentQuickPickerOpen.value,
      promptsOpen: promptsOpen.value,
      // The explorer's naming dialog (design §5.2): the dock stays visible
      // while a browser tab covers the stage, so without this the modal draws
      // underneath the native view.
      createEntryOpen: createEntryRequest.value !== null,
      persistErrorVisible: persistError.value !== null,
      settingsLoadError: settingsLoadState.value.status === "error",
    });

  /**
   * Live drag width while resizing, the persisted setting otherwise. The stacked dock rests at
   * 320px until the user drags it, and is a 32px handle in a narrow window (`dockStageWidth`).
   */
  const dockWidth = (): number => dockStageWidth(settings.value.dockWidth, dockWidthLive.value);

  /**
   * The tab the dock actually shows: the stored one, re-checked against
   * host support on every read. A profile carrying `"sessions"` that moves
   * to a host with no `sessions_list` must not paint an empty column, and
   * resolving here rather than rewriting the setting means moving back to a
   * host that has it restores the user's own choice.
   */
  const dockTab = (): DockTab => resolveDockTab(settings.value.dockTab, sessionsSupported.value);

  /**
   * The Explorer over one folder: the legacy dock roots it at the tab's folder, the stacked dock
   * at the checkout the focused agent stands in (`agent-dock/dock-root.ts`).
   */
  const explorerAt = (workspacePath: string | null, changesAvailable: boolean) => (
    <ExplorerTab
      controller={fileController}
      onDocumentEmpty={() => tabsRef.current?.focusActive()}
      workspacePath={workspacePath}
      canCreate={fileCreateAvailable}
      changesAvailable={changesAvailable}
    />
  );
  /** What each dock surface shows: the legacy column mounts one, the stacked dock all of them. */
  const dockBodies = {
    files: explorerAt(activeWorkspace.value, gitChangesAvailable),
    usage: <UsageDockTab onOpenDetails={() => tabsRef.current?.runAction("open-usage")} />,
    history: <SessionsDockTab onResume={(entry) => void resumeSessionEntry(entry)} />,
  };

  /** Why Prompts cannot run, or null — one answer, read by both mounts. */
  const promptsUnavailable = (): string | null =>
    tabViews.value.length === 0
      ? "no pane to paste into"
      : overlayCoversPane()
        ? "a surface is covering the pane"
        : null;

  const closePrompts = (): void => {
    promptsOpen.value = false;
    tabsRef.current?.focusActive();
  };

  const togglePrompts = (): void => {
    if (promptsOpen.value) {
      closePrompts();
      return;
    }
    promptsOpen.value = true;
  };

  const promptPopover = promptsOpen.value ? (
    <PromptPopover
      capture={() =>
        capturePromptTarget(
          tabsRef.current?.activePaneId() ?? null,
          defaultPtyClient,
          agentProcessMatchers(settings.value.customAgents),
        )
      }
      loadAssets={(target) => defaultPromptAssetsClient.list(target.agent ?? "", target.cwd)}
      inject={(target, text, autoSend) =>
        tabsRef.current?.injectIntoPane(target.paneId, text, {
          autoSend,
          expectedAgent: target.agent,
        }) ?? Promise.resolve("no-target" as const)
      }
      isAlive={(paneId) => tabsRef.current?.allPaneIds().includes(paneId) ?? false}
      onClose={closePrompts}
    />
  ) : null;

  /**
   * The rail's tools row (DL §28). Built here beside `chromeActions` because
   * it is the same job: `App` owns Prompts and Settings, and every layout must
   * show the same state for them — the rail on Electron's sidebar, the
   * toolbar's `More` menu in top-tab mode and on Tauri. The props are kept as
   * a value too, so the project-first rail draws its own foot from the same
   * callbacks (`AgentRail`'s `tools`).
   */
  // MPR-4: `More` lists Prompts too. The project rail has no avatar column, so collapsing it
  // hides the whole rail and its foot with it; the Prompt Board popover then hangs from `More`
  // instead, and exactly one of the two renders it.
  const railToolsOnScreen =
    railToolsMounted && !(effectiveSidebarCollapsed() && projectRailEnabled());
  const railToolProps: SidebarActionsProps = {
    // `railToolsMounted` already implies the Electron column, so collapsed
    // here is exactly the avatar column's `Tools` button (DL-28.6).
    collapsed: effectiveSidebarCollapsed(),
    // Every callback here OPENS and stops. Pressing the row of something
    // already on screen is a no-op, so none of them can be the thing that
    // puts a surface away — that stays with each surface's own control.
    onOpenBrowser: () => {
      if (!browserSurfaceActive.value) {
        tabsRef.current?.runAction("toggle-browser");
      }
    },
    onOpenUsage: () => openDockTab("usage"),
    onOpenExplorer: () => openDockTab("explorer"),
    sessionsAvailable: sessionsSupported.value,
    onOpenSessions: () => openDockTab("sessions"),
    promptsOpen: promptsOpen.value,
    promptsUnavailable: promptsUnavailable(),
    promptPopover: railToolsOnScreen ? promptPopover : undefined,
    onOpenPrompts: () => {
      if (!promptsOpen.value) {
        togglePrompts();
      }
    },
    onOpenSettings: () => {
      if (!settingsOpen.value) {
        toggleSettings();
      }
    },
  };
  const railActions = <SidebarActions {...railToolProps} />;

  // One element, both layouts: DesktopChrome mounts it in the frame in
  // sidebar mode, TabBar mounts the same element in top-tab mode. Building it
  // once is what keeps the two mounts from drifting apart.
  /**
   * The external-app split-button (new DL-23.11). Built here rather than in
   * `DeckToolbar` because it needs two things the toolbar has no access to:
   * the installed-app scan, and the workspace the active tab is on — which is
   * what the icon half opens. Absent entirely where nothing is installed or
   * the host cannot answer, which is every Tauri build (design §4.1).
   */
  const externalAppControl = (
    <ExternalAppButton
      // Installed apps only, and only once the scan has answered — the
      // catalog fallback inside `externalAppChoices` exists for the SETTINGS
      // picker, which has to stay usable on a host that cannot answer. Here an
      // empty list means the control does not render at all, which is both the
      // Tauri rule (design §4.1) and what keeps the button from flashing ten
      // unusable rows for the frame before the scan lands.
      choices={
        externalAppsAvailable && externalAppsScanned.value
          ? externalAppChoices(installedExternalApps.value, true)
          : []
      }
      selected={settings.value.externalAppId}
      workspacePath={activeWorkspace.value}
      onOpen={() => {
        const target = activeWorkspace.value;
        if (target === null) {
          return;
        }
        void openInApp({
          appId: settings.value.externalAppId,
          path: target,
          // The button always names a FOLDER, which is what selects each app's
          // folder rule — a git client resolves it to its repository, a
          // terminal opens it, an editor opens the project.
          isDirectory: true,
          line: 1,
          column: 1,
        }).catch((error: unknown) => {
          reportPersistError(
            `Couldn't open ${externalAppLabel(settings.value.externalAppId)}: ${String(error)}`,
          );
        });
      }}
      onSelect={(externalAppId) => {
        // The same one field Settings writes (design §5), so the chrome and
        // Settings cannot disagree about what a path opens in.
        updateSettings({ externalAppId });
      }}
    />
  );

  const chromeActions = (
    <DeckToolbar
      missionControl={
        // Only once a tab exists — with zero tabs there is nothing to zoom out
        // of. Hidden on the Open board and behind Settings, where the bar is
        // not the way out (DL-35.1, DL-34.1's view control). Hidden outright
        // while `MISSION_CONTROL_BUTTON_HIDDEN` is on; ⌘⇧O still works.
        !MISSION_CONTROL_BUTTON_HIDDEN &&
        tabViews.value.length > 0 &&
        !boardOpen.value &&
        !settingsOpen.value
          ? {
              open: missionControlOpen.value,
              // The action goes both ways, so the press is unconditional,
              // exactly as ⌘⇧O is.
              onToggle: () => {
                tabsRef.current?.runAction("toggle-mission-control");
              },
            }
          : undefined
      }
      externalApp={externalAppControl}
      // DL-27.26 (amended 2026-10-06): the needs-you chip rides the strip's
      // trailing end in both layouts, because `chromeActions` is the one
      // element either mounts. It takes the rail's own pane-exact callback, so
      // a choice walks the same overlay preflight a rail row does and then
      // `activateForAttention`, which acknowledges that pane and no other.
      // The flush stage's bar carries the "N need you" pill in the same slot instead
      // (`StageAttentionPill`), so the toolbar reads bell, servers, open-in-app, more (MPR-4).
      attention={
        sidebar && stageAttentionPillEnabled() ? (
          <StageAttentionPill onFocusPane={focusRailPane} onSelectTab={selectTab} />
        ) : (
          <AttentionStripChip onFocusPane={focusRailPane} />
        )
      }
      // DL-36.1: the dev servers chip rides the same trailing end, after it.
      devServers={<DevServersStripChip openInDeck={openDevServerInDeck} />}
      compact={!sidebar}
      railToolsMounted={railToolsOnScreen}
      browserActive={browserSurfaceActive.value}
      settingsOpen={settingsOpen.value}
      expandActive={settings.value.focusExpand}
      onToggleBrowser={() => tabsRef.current?.runAction("toggle-browser")}
      onSplitRow={() => void tabsRef.current?.splitActive("row")}
      onSplitColumn={() => void tabsRef.current?.splitActive("column")}
      onClosePane={() => void tabsRef.current?.closePane()}
      onToggleExpand={() => updateSettings({ focusExpand: !settings.value.focusExpand })}
      promptsOpen={promptsOpen.value}
      promptsUnavailable={promptsUnavailable()}
      promptPopover={promptPopover}
      onTogglePrompts={togglePrompts}
      onToggleSettings={toggleSettings}
      updateAction={updateAction}
    />
  );

  const maximizeMacWindow = (): void => {
    getCurrentWindow()
      .toggleMaximize()
      .catch((err: unknown) => {
        console.warn("toggleMaximize failed:", err);
      });
  };
  const dockState = {
    boardOpen: boardOpen.value,
    dockOpen: settings.value.dockOpen,
  };
  // A drag past the floor closes the column UNDER THE POINTER, the way the
  // navigation sidebar's seam always has (2026-08-19): while a drag is in
  // flight the armed flag answers instead of the setting, and the setting is
  // written on release. `dockDragging` is also what holds the mount open —
  // pointer capture survives the panel going off-stage, but not unmounting.
  const dockDragging = dockWidthLive.value !== null;
  const dockPainted = dockPaintedOpen({
    ...dockState,
    dragCollapsed: dockDragging ? dockCollapseArmed.value : null,
  });
  // The column outlives its own close by the length of DL §7's slide-over, so
  // it can animate out instead of blinking away. `mounted` is what decides
  // whether the panel is in the DOM; `entered` is what it is painted at.
  const dockPresence = useDockPresence(dockPainted, dockDragging);

  // The page covers the dock and a docked diff column; inert keeps Tab and
  // assistive tech off controls nobody can see. Re-run when the dock mounts
  // under an open page (its toggle chord stays live).
  const usageCovering = usageOpen.value;
  useLayoutEffect(() => {
    setUsageCoverInert(usageCovering);
    return () => setUsageCoverInert(false);
  }, [usageCovering, dockPresence.mounted, dockPresence.entered]);

  useTitleBarOverlaySync({
    settings: settings.value,
    sidebar,
    settingsOpen: settingsOpen.value,
  });
  // The chrome carries the dock's hide control only while the column is gone
  // — an open panel holds its own at its outer edge (DL-19.3, amended). Gated
  // on the MOUNT, not the setting: during the slide-out the panel still holds
  // its own control, and the two must never be on screen together.
  const stripDockToggle = dockToggleOnStage(dockState) && !dockPresence.mounted;
  // MPR-4: the flush stage's toolbar carries the toggle in both states, so it does not wait for
  // the column to be gone.
  const flushDockToggle = shellStageEnabled();
  // The tab strip's props, shared by its two stage mounts: the breadcrumb in the frame row and,
  // while the flush stage is on, the tab bar under it (MPR-4).
  const stageStripProps: TabStripProps = {
    transientPageOpen: agentLaunchPage.request.value !== null,
    onBeforeSelect: () => agentLaunchPage.close(),
    onSelectTab: selectTab,
    onRenameTab: renameTab,
    onCloseTab: closeTab,
    onCloseTabs: async (indexes) => (await tabsRef.current?.closeTabs(indexes)) ?? false,
    fileController,
    onSelectBrowser: selectBrowserTab,
    onCloseBrowser: closeBrowserTab,
    onSelectAgentBoard: selectAgentBoardTab,
    onCloseAgentBoard: closeAgentBoardTab,
    // LBX-6: with the command bar, a `+` on the tab strip means a space of its own, so its run
    // starts at New space; ⌘T and the menu keep splitting beside the focused pane.
    onNewTab: () =>
      stageLauncherEnabled()
        ? openTaskLauncher(tabsRef.current?.activeWorkspacePath() ?? null, { newSpace: true })
        : tabsRef.current?.runAction("new-tab"),
    // The breadcrumb names the launcher's target while no tab is open (LAU-09), and only while a
    // command bar is aimed at one.
    crumbPath:
      stageBarModeNow() === "none"
        ? null
        : (agentLaunchPage.request.value?.target.workspacePath ?? residentLauncherPath()),
    // DL-35.3 (amended 2026-10-07, owner): the strip shows the current project's spaces only,
    // reversing 2026-09-28's every-workspace marks; other projects are reached through the rail.
    scopeToActiveRepository: true,
    hideMarks: true,
  };
  const quickAgents = quickAgentOptions(launcherAgents(), settings.value.quickAgentIds);
  /**
   * The worktree card's actions menu (spec
   * `docs/internals/agent-rail.md`) — every row
   * on a seam that already exists, so this menu adds **no new IPC**.
   *
   * Each optional callback is the DL-19.7 gate for its own row: a host that
   * cannot create a worktree or reach an external app simply has no such row,
   * which is what leaves Tauri with the agent rows and the split row alone.
   * (The card path is Electron-only in practice anyway — `AgentRail` routes
   * Tauri to `RepositoryRail` — but the gate is on the capability, not on the
   * host name.)
   */
  /**
   * The model a new task for this agent would start with, or null.
   *
   * `""` is a real stored value meaning "whatever the CLI defaults to" — the
   * same guard `runtime-catalog.ts` applies — so it must not short-circuit the
   * caller's fallback chain the way `??` alone did.
   */
  const runtimeModel = (agentId: string): string | null => {
    const stored = settings.value.agentRuntimeDefaults[agentId]?.model;
    return stored === undefined || stored === null || stored === "" ? null : stored;
  };
  // DL-19.7: offer the folder action only after discovery confirms its app.
  const appsScanned = externalAppsScanned.value;
  const filesApp = appsScanned
    ? installedExternalApps.value.find((app) => app.group === "files")
    : undefined;
  const railCardActions: CardActions = {
    agents: quickAgents.map((agent) => ({
      id: agent.id,
      label: agent.label,
      // Spec §8.1: the default MODEL where the settings carry one, and the
      // command the row will actually run where they do not. A vendor name
      // or a restatement of the scope is not a fact the row can promise.
      // Two corrections here (code review, 2026-08-31). `?? ` only skips
      // `null`/`undefined`, but `AgentRuntimeDefault.model` stores `""` as a
      // real value — `runtime-catalog.ts` guards `stored.model !== ""` for
      // exactly that reason — so a stored empty string short-circuited the
      // whole chain and the row rendered a BLANK second line. And
      // `agentModels[id]` is the list of models the USER declared they can
      // reach, not a default; its first entry is an arbitrary element, so
      // printing it as "the default model" was a promise this row cannot
      // keep. It is gone: with no stored default, the honest fact is the
      // command the row will actually run.
      detail:
        runtimeModel(agent.id) ??
        agentLaunchCommand(
          agent.id,
          settings.value.launchProfiles,
          settings.value.defaultLaunchProfiles,
          settings.value.customAgents,
        ) ??
        agent.detail,
    })),
    // The third state, not a guess at one: `agentOptions` emits a built-in
    // only when the probe returned a path for it, so "still probing" and
    // "nothing installed" both arrive above as an empty list. The menu drew
    // neither — it dropped the group — which is how the surface built to
    // launch agents came to offer none.
    agentsResolved: agentsProbed.value,
    ...(agentLaunchPageAvailable ? { onOpenAgentLauncher: openAgentLaunchPage } : {}),
    ...(stageLauncherEnabled() ? { onRetargetLauncher: retargetStageLauncher } : {}),
    onRunAgent: (agentId, workspacePath) => {
      agentLaunchPage.close();
      void tabsRef.current?.openQuickAgent(agentId, workspacePath);
    },
    onOpenShell: (workspacePath) => {
      agentLaunchPage.close();
      void tabsRef.current?.openQuickAgent(null, workspacePath);
    },
    onManageAgents: () => {
      openSettingsAt("agents");
    },
    onSplitHere: (workspacePath) => {
      agentLaunchPage.close();
      void tabsRef.current?.splitInWorkspace(workspacePath);
    },
    // Rendered by the FREE-STANDING placement only (`rail-create-consolidation`,
    // design D1): ⌘T's list has to reach the Open board on its own, because the
    // tab strip's `+` is gone and top-tab mode has no sidebar `+ New`.
    onOpenBoard: openTaskBoard,
    ...(externalAppsAvailable && filesApp !== undefined
      ? {
          onOpenFolder: (path: string) => {
            void openInApp({ appId: filesApp.id, path, isDirectory: true, line: 0, column: 0 });
          },
          filesAppLabel: filesApp.label,
        }
      : {}),
  };
  const currentLaunchAttempt = launchAttempt.value;
  const launchTargetExists =
    currentLaunchAttempt !== null &&
    tabsRef.current?.canFocusTaskPrompt(currentLaunchAttempt.tabKey) === true;
  const launchAttemptMatches =
    currentLaunchAttempt !== null && attemptMatchesDraft(currentLaunchAttempt, newTaskDraft.value);
  const canRetryTaskDelivery =
    launchTargetExists &&
    launchAttemptMatches &&
    currentLaunchAttempt !== null &&
    launchCanRetryPrompt(currentLaunchAttempt.outcome) &&
    tabsRef.current?.canRetryTaskPrompt(currentLaunchAttempt.tabKey) === true;

  // Dragging `Agent` (the rail's create row) onto a pane adds an agent there. Shared with
  // Tauri's `New` launcher inside the legacy rail.
  const newPaneDrop: NewPaneDropDeps = {
    // Read at pointer time, so the rects belong to whatever tab is on
    // the stage right now rather than to the one that was there when
    // the rail last rendered.
    //
    // `panelObscured()`, not `overlayCoversPane()`: the question here
    // is the native view's question — "is anything painting over the
    // stage" — because the rail keeps its column while the board, the
    // full-bleed Settings screen and every modal cover the panes.
    // Reporting no targets is how the drag goes inert; a pane docked
    // behind an opaque screen is the ⌘T-under-`WebContentsView` bug in
    // another shape.
    slotRects: () => (panelObscured() ? [] : (tabsRef.current?.activeSlotRects() ?? [])),
    onDrop: (paneId, edge) => {
      void tabsRef.current?.dropAgentPane(paneId, edge);
    },
  };

  return (
    <DesktopChrome
      sidebar={sidebar}
      sidebarWidth={railAvailable ? sidebarPaintWidth() : undefined}
      onSidebarWidthChange={
        railAvailable ? (width) => updateSettings({ sidebarWidth: width }) : undefined
      }
      onSidebarCollapsedChange={
        railAvailable ? (value) => updateSettings({ sidebarCollapsed: value }) : undefined
      }
      sidebarToggle={
        railAvailable && !effectiveSidebarCollapsed() ? (
          <SidebarFrameActions collapsed={false} onToggle={toggleSidebarCollapsed} />
        ) : null
      }
      // Sidebar layout keeps the frame row for the traffic lights and the
      // sidebar identity: hide control, then the Deck brand (DL-18.9). The
      // feature toolbar remains on the stage strip's trailing end, so it is
      // not squeezed by the column's width and does not fold into `More` the
      // moment that column narrows. Top-tab mode is unchanged: `TabBar` still
      // mounts the same element.
      toolbar={sidebar ? null : chromeActions}
      sidebarNavigation={
        railAvailable ? (
          <AgentRail
            newPaneDrop={newPaneDrop}
            footer={railToolsMounted ? railActions : undefined}
            tools={railToolsMounted ? railToolProps : undefined}
            collapsed={effectiveSidebarCollapsed()}
            usageSummary={
              effectiveSidebarCollapsed() ? null : (
                <RailAgentLimits onOpenUsage={() => openDockTab("usage")} />
              )
            }
            onSelectTab={selectTab}
            onRenameTab={renameTab}
            legacy={{
              onOpenWorkspace: openTaskBoard,
              openWorkspaceDisabled: taskOperationPending.value !== null,
              onFocusAttention: requestAttentionFocus,
              onResumeWorktree: resumeArchivedWorktreeForRail,
            }}
            onCloseTab={(index) => void closeTab(index)}
            // Close model table row 1: the agent row's ✕ closes that pane, and
            // the tab only when it was the last one in it (row 2).
            onClosePane={(index, paneId) => void closePaneAt(index, paneId)}
            // Table row 4: the whole project, then the project off the rail.
            onCloseProject={(tabIndexes, historyPaths) =>
              void closeProject(tabIndexes, historyPaths)
            }
            onFocusPane={focusRailPane}
            cardActions={railCardActions}
            remembered={
              stageLauncherEnabled()
                ? {
                    panes: rememberedPanes.value,
                    onResume: (pane) => void rememberedPress.current?.(pane),
                    onForget: (pane) => void forgetRememberedPane(pane.id),
                  }
                : undefined
            }
            // A remembered header's close: forget the folder by dropping its
            // history entries; the rail re-derives from `workspacesData`.
            onRemoveWorkspace={removeWorkspaceRecents}
            fileController={fileController}
          />
        ) : null
      }
      topTabs={
        <TabBar
          transientPageOpen={agentLaunchPage.request.value !== null}
          onBeforeSelect={() => agentLaunchPage.close()}
          onSelectTab={selectTab}
          onRenameTab={renameTab}
          onCloseTab={closeTab}
          onCloseTabs={async (indexes) => (await tabsRef.current?.closeTabs(indexes)) ?? false}
          toolbar={chromeActions}
          fileController={fileController}
          onSelectBrowser={selectBrowserTab}
          onCloseBrowser={closeBrowserTab}
          onSelectAgentBoard={selectAgentBoardTab}
          onCloseAgentBoard={closeAgentBoardTab}
          trailing={
            // Only while the column is gone: an open panel carries its own
            // hide control at its outer edge (`DockPanel`), the way the
            // sidebar's rides the frame row.
            stripDockToggle ? (
              <DockToggle open={false} onToggle={() => tabsRef.current?.runAction("toggle-dock")} />
            ) : null
          }
        />
      }
      stage={
        <main
          class={`stage ${
            // The MOUNT, not the setting: the terminal grid keeps its inset
            // until the column has finished sliding out, so the panes resize
            // once — after the animation — instead of jumping out from under
            // a panel that is still on screen. DURING a drag the mount is held
            // open on purpose, so the painted state answers instead and the
            // terminals reclaim the space the moment the gesture arms.
            (dockDragging ? dockPainted : dockPresence.mounted) ? "stage--dock" : ""
          } ${sidebar ? "stage--strip" : ""} ${shellStageEnabled() ? STAGE_FLUSH_CLASS : ""}`}
          // One number, two consumers: the panel's own column and the inset
          // that keeps the terminal grid clear of it. A drag updates the
          // live signal, so both move together instead of the terminals
          // catching up when the pointer is released.
          style={{
            "--dock-w": `${dockWidth()}px`,
            // The open diff column's width, docked left of the dock; 0 while it
            // is closed or folded over the Explorer (DL-19.11).
            "--diff-w": `${diffColumnInset.value}px`,
          }}
        >
          {/* DL-18.6: sidebar mode's half of the frame row. The stage spans
              row 1 of column 2, which used to be empty — the tab strip
              occupies it, so the same chip component exists in both layouts
              and the row keeps its single-row count (DL-18.1). Its sidebar
              projection follows the active worktree; top-tab mode keeps the
              global strip inside `TabBar`, so nothing else mounts here. */}
          {sidebar ? (
            // Drag region for the same reason `.tabbar` is one: this is chrome
            // now, not stage. `[data-tauri-drag-region]`'s own rule exempts
            // buttons and `role="tab"`, so every chip and the add button stay
            // clickable without listing them here (styles.css).
            <div class="stage__strip" data-tauri-drag-region>
              {/* DL-18.9: while the column is shown its hide control sits in
                  the frame row beside the traffic lights. A HIDDEN column has
                  no frame row, so the control moves here — first in the strip,
                  after the inset that keeps it clear of the OS buttons — and
                  is the way back out. */}
              {/* DL-34.1 omits this control while the Board holds the stage.
                  The guard is needed BECAUSE of the predicate change above:
                  `effectiveSidebarCollapsed()` now answers true for the
                  Board, which would turn this branch on and draw the one
                  control that un-hides a column the Board hid — one click
                  would produce a state neither the user nor the Board asked
                  for. The other arm (`!effectiveSidebarCollapsed()`, the
                  frame row's `SidebarFrameActions`) goes false on its own. */}
              {railAvailable && effectiveSidebarCollapsed() && !agentBoardSurfaceActive.value ? (
                <SidebarToggle collapsed onToggle={toggleSidebarCollapsed} />
              ) : null}
              {/* The window's controls survive a full-window surface; the
                  chips do not — see `stripShowsTabs`. The strip itself stays
                  mounted either way, because the row it occupies is the frame
                  row while the sidebar is hidden. */}
              {stripShowsTabs({
                boardOpen: boardOpen.value,
                settingsOpen: settingsOpen.value,
              }) ? (
                <TabStrip
                  {...stageStripProps}
                  // The flush stage draws the frame row's half only: the breadcrumb. Its tabs sit
                  // in the bar below the row (MPR-4).
                  part={shellStageEnabled() ? "crumbs" : undefined}
                />
              ) : null}
              {/* The feature toolbar's sidebar-mode mount (2026-08-16). It
                  rides the strip's trailing end rather than the frame row so
                  the sidebar's width stops deciding how many of its controls
                  are visible. One element, both layouts, still — `TabBar`
                  mounts this same `chromeActions` in top-tab mode. */}
              {/* MPR-4: the flush stage's toolbar always ends in the dock toggle, whether the
                  dock is open or closed, and shows it pressed while the dock is open. */}
              <div class="stage__strip-actions">
                {chromeActions}
                {flushDockToggle && !dockState.boardOpen ? (
                  <DockToggle
                    open={dockPainted}
                    onToggle={() => tabsRef.current?.runAction("toggle-dock")}
                  />
                ) : null}
              </div>
              {/* DL-18.9's arrangement, applied to the other edge: while the
                  dock is SHOWN its hide control rides the dock's own header
                  (`DockPanel`), and only a CLOSED column hands its way back
                  out to the strip — a closed column cannot hold its own
                  control. So this mount is the closed half, and `showDock`
                  is what tells the two apart. First in the strip brings the
                  sidebar back, last in it brings the dock back; each control
                  still sits on the side of the thing it acts on. The flush
                  stage's toolbar carries the toggle itself, above. */}
              {!flushDockToggle && stripDockToggle ? (
                <DockToggle
                  open={false}
                  onToggle={() => tabsRef.current?.runAction("toggle-dock")}
                />
              ) : null}
            </div>
          ) : null}
          {/* MPR-4, P12: the flush stage's tab bar, a row of its own under the frame row. It is
              absent with no tab at all, so the launcher stands alone, and under Settings and the
              Board, as the chips are (`stripShowsTabs`). */}
          {sidebar &&
          shellStageEnabled() &&
          stripShowsTabs({ boardOpen: boardOpen.value, settingsOpen: settingsOpen.value }) ? (
            <TabStrip {...stageStripProps} part="bar" />
          ) : null}
          <div class="stage__tabs" ref={stagesRef} />
          {stageFormOpen && stageForm.value !== null && (
            <StageLauncherForm
              form={stageForm.value}
              recents={shownWorkspaces.value}
              onLeave={leaveStageForm}
              onResumeSession={(entry) => resumeSessionEntry(entry)}
            />
          )}
          {!stageFormOpen && stageBarModeNow() !== "none" && (
            <StageLauncherBar
              mode={stageBarModeNow() as "resident" | "floating"}
              targetPath={
                agentLaunchPage.request.value?.target.workspacePath ?? residentLauncherPath()
              }
              target={agentLaunchPage.request.value?.target ?? null}
              startNewSpace={agentLaunchPage.request.value?.startNewSpace === true}
              recents={workspacesData.value.recents}
              livePaths={tabViews.value.flatMap((tab) =>
                tab.workspacePath === null ? [] : [tab.workspacePath],
              )}
              scans={repositoryScans.value}
              tabs={tabViews.value}
              now={Date.now()}
              agents={launchPageAgents(launcherAgents(), settings.value.quickAgentIds, {
                probed: agentsProbed.value,
                disabledAgents: settings.value.disabledAgents,
              })}
              commands={launchPageCommands()}
              pending={agentLaunchPage.pending.value}
              failure={agentLaunchPage.failure.value?.message ?? stageLauncherNotice.value}
              active={
                !settingsOpen.value &&
                !boardOpen.value &&
                editorRequest.value === null &&
                !saveDialogOpen.value &&
                !agentQuickPickerOpen.value &&
                !usageConsentOpen.value
              }
              onRun={runFromStageLauncher}
              onPickProject={pickStageLauncherProject}
              onOpenFolder={() => void openFolderFromStageLauncher()}
              onNewWorktree={newWorktreeFromStageLauncher}
              newWorktreeRequest={stageBarWorktreeRequest.value}
              openInNewWorktree={stageBarOpensForWorktree.value}
              onOpenedInNewWorktree={() => {
                stageBarOpensForWorktree.value = false;
              }}
              onClone={openCloneForm}
              onRetry={() => {
                if (agentLaunchPage.failure.value === null) stageLauncherNotice.value = null;
                else void agentLaunchPage.retry();
              }}
              onClose={() => {
                if (agentLaunchPage.request.value !== null) agentLaunchPage.close(true);
              }}
            />
          )}
          {!stageLauncherEnabled() && agentLaunchPage.request.value !== null && (
            <AgentLaunchPage
              target={agentLaunchPage.request.value.target}
              contextRow={launchContextRow(agentLaunchPage.request.value.target)}
              agents={launchPageAgents(launcherAgents(), settings.value.quickAgentIds, {
                probed: agentsProbed.value,
                disabledAgents: settings.value.disabledAgents,
              })}
              commands={launchPageCommands()}
              resolved={agentsProbed.value}
              pending={agentLaunchPage.pending.value}
              error={agentLaunchPage.failure.value?.message ?? null}
              onRetry={() => {
                void agentLaunchPage.retry();
              }}
              active={
                !settingsOpen.value &&
                !boardOpen.value &&
                editorRequest.value === null &&
                !saveDialogOpen.value &&
                !agentQuickPickerOpen.value &&
                !usageConsentOpen.value
              }
              onRun={(id, override) => {
                void agentLaunchPage.run(id, "target", override);
              }}
              onRunInNewSpace={(id, override) => {
                void agentLaunchPage.run(id, "new-space", override);
              }}
              onBack={() => agentLaunchPage.close(true)}
              onSettings={() => {
                openSettingsAt("agents");
              }}
            />
          )}
          {/* The browser, on the stage the same way the document is — its
              own component owns the mount condition (browser-surface.tsx).
              The native view paints above every DOM layer, so "something
              floats over the stage" has to reach the host as a hide — CSS
              cannot put anything in front of it. `overlayCoversPane()` alone
              was not enough, and the gap was not cosmetic: the Prompt Board
              popover is `right: 0` and 320px wide, so it opens INSIDE the
              surface and the user types into something they cannot see. */}
          <BrowserSurface hidden={panelObscured()} onClose={closeBrowserTab} />
          <BrowserSideSlot />
          {/* The Agent Board, on the stage the same way the other two are
              (spec §4.1) — its own component owns the mount condition, so it
              is testable without an `<App>` harness. `boardView` is built once
              above and shared with `boardPanel`, so the grid and the panel
              cannot disagree about the selected card. Retired 2026-09-28 by
              `AGENT_BOARD_RETIRED`: nothing raises it any more, so this mount
              is what a revert of that switch brings back. */}
          <AgentBoardSurface view={boardView} actions={boardActions} panel={boardPanel} />
          {/* DL-35.1: Mission Control covers the stage above a document or the
              browser (the latter hidden through `overlayCoversPane`). */}
          {missionControl.view}
          {/* Left of the dock, while a Changes row is selected and only while the
              dock is at rest open, so it never floats where a sliding dock used
              to be. Before the panel in the DOM, so the dock's resize grip, which
              overhangs its inner edge, stays on top of the column's seam. */}
          {dockPresence.entered ? (
            <DiffColumn
              controller={fileController}
              dockWidth={dockWidth()}
              onFocusReleased={() => tabsRef.current?.focusActive()}
            />
          ) : null}
          {/* Gated on the `dockOpen` setting. The column hosts three
              surfaces since 2026-08-16, so `App` picks the body — that is
              what keeps `DockPanel` from importing every feature it can
              show. `resolveDockTab` re-checks host support on every render:
              a profile that stored "sessions" and then moved to a host with
              no `sessions_list` must not paint an empty column. */}
          {dockPresence.mounted ? (
            <DockSlot
              legacy={
                <DockPanel
                  entered={dockPresence.entered}
                  tabs={availableDockTabs(sessionsSupported.value)}
                  activeTab={dockTab()}
                  onSelectTab={(tab) => updateSettings({ dockTab: tab })}
                  width={dockWidth()}
                  onWidthChange={(width) => updateSettings({ dockWidth: width })}
                  // Through the action for the same reason the toolbar button is
                  // (see `chromeActions` above): the chord path owns the focus
                  // guard, so the drag-past-the-floor gesture must not flip
                  // `dockOpen` on its own.
                  onClose={() => tabsRef.current?.runAction("toggle-dock")}
                >
                  {dockTab() === "explorer"
                    ? dockBodies.files
                    : dockTab() === "usage"
                      ? dockBodies.usage
                      : dockBodies.history}
                </DockPanel>
              }
              // `agentDock` switch: one strip and one body. Closing goes
              // through the action too, so the focus guard stays the one way out.
              stacked={
                <AgentDock
                  entered={dockPresence.entered}
                  selection={{ onFocusPane: focusRailPane, onSelectTab: selectTab }}
                  onClose={() => tabsRef.current?.runAction("toggle-dock")}
                  bodies={{
                    changes: gitChangesAvailable
                      ? {
                          watch: (root) => <DockChangesWatch root={root} />,
                          section: (root) => (
                            <DockChanges root={root} controller={fileController} />
                          ),
                          count: changedFileCount,
                        }
                      : null,
                    // Changes is its own view here; the files are tabs, with the tree behind +.
                    files: {
                      controller: fileController,
                      explorer: (root) => (
                        <DockFileTree
                          controller={fileController}
                          workspacePath={root}
                          canCreate={fileCreateAvailable}
                        />
                      ),
                      document: (root) => (
                        <DockFileBody
                          controller={fileController}
                          workspacePath={root}
                          canCreate={fileCreateAvailable}
                        />
                      ),
                    },
                    usage: ({ item, space }) => (
                      <DockUsage
                        item={item}
                        space={space}
                        onOpenDetails={() => tabsRef.current?.runAction("open-usage")}
                      />
                    ),
                    history: sessionsSupported.value
                      ? ({ item, cwd }) => (
                          <DockHistory
                            item={item}
                            cwd={cwd}
                            onResume={(entry) => void resumeSessionEntry(entry)}
                          />
                        )
                      : null,
                  }}
                />
              }
            />
          ) : null}
          <DockSections />
          <HunkQueue />
          {boardOpen.value ? (
            <OpenBoard
              canBrowseSessions={sessionsSupported.value}
              lastSession={stageLauncherEnabled() ? null : lastSession.value}
              onReopenLastSession={async () => {
                const manager = tabsRef.current;
                if (manager === null) {
                  return;
                }
                if (await reopenLastSession({ manager, files: fileController })) {
                  boardOpen.value = false;
                }
              }}
              onDismissLastSession={discardLastSession}
              // Spec §5: the board opens on the active tab's workspace, and
              // falls back to the newest live recent when there is no tab.
              contextWorkspacePath={activeWorkspace.value}
              openWorkspacePaths={
                new Set(
                  tabViews.value.flatMap((tab) =>
                    tab.workspacePath === null ? [] : [tab.workspacePath],
                  ),
                )
              }
              onResumeSession={async (entry) => {
                const resumed = await resumeSessionEntry(entry);
                if (boardClosesAfterResume(resumed)) {
                  boardOpen.value = false;
                }
                return resumed;
              }}
              canCancel={tabViews.value.length > 0}
              onCancel={() => {
                boardOpen.value = false;
                tabsRef.current?.focusActive();
              }}
              onStartTask={(draft) => handleLaunchTask(draft, true)}
              onOpenAgent={(draft) => handleLaunchTask(draft, false)}
              canRetryDelivery={canRetryTaskDelivery}
              canFocusOpenedAgent={launchTargetExists}
              hasUserDraftContent={taskDraftTouched.value}
              externalPending={
                taskOperationPending.value ??
                (workspaceDropChecking.value ? "selecting-workspace" : null)
              }
              onPendingChange={(pending) => {
                boardSelectionPending.value = pending;
              }}
              onRetryDelivery={handleRetryTaskPrompt}
              onFocusOpenedAgent={focusTaskLaunchTarget}
              onClearDraft={clearTaskLaunchDraft}
              onManageAgents={() => {
                settingsOpen.value = true;
              }}
            />
          ) : null}
          {/* The consent question (spec §6, reshaped to a modal 2026-08-22):
              asked over whatever the launch shows — the Open board for a
              fresh install, restored tabs otherwise. Mounted BEFORE the other
              modals so a user-invoked one (⌘T, a preset draft) paints above
              it in DOM order on the shared z-40 scrim. */}
          {showUsageConsent ? <UsageConsentModal /> : null}
          {/* ⌘T's agent list (`rail-create-consolidation`, design D1/D7): the
              rail card's own actions menu, free-standing under the stage strip
              with a heading that states the destination, since no card is
              beside it. Its subject comes from the same scans the rail reads,
              so the chord and the card cannot name one checkout two ways. It
              sets `railCardMenuOpen` itself, so the browser's native view is
              already hidden under it. */}
          {railKeyboardMenuFor.value !== null ? (
            <CardActionsMenu
              placement="free-standing"
              subject={subjectForWorkspace(railKeyboardMenuFor.value, repositoryScans.value)}
              actions={railCardActions}
              rect={null}
              trigger={null}
              onClose={() => {
                railKeyboardMenuFor.value = null;
              }}
            />
          ) : null}
          {editorRequest.value !== null ? (
            <PresetEditor
              onCancel={() => {
                editorRequest.value = null;
              }}
              onCreate={(name, artifact) => void handleEditorCreate(name, artifact)}
            />
          ) : null}
          {createEntryRequest.value !== null ? (
            <CreateEntryDialog
              workspacePath={createEntryRequest.value.workspacePath}
              parent={createEntryRequest.value.parent}
              kind={createEntryRequest.value.kind}
              onCancel={() => {
                createEntryRequest.value = null;
              }}
              onCreate={(workspacePath, parent, name, kind) =>
                fileController.createEntry(workspacePath, parent, name, kind)
              }
            />
          ) : null}
          {saveDialogOpen.value ? (
            <SavePresetDialog
              existing={presetsData.value.presets}
              onCancel={() => {
                saveDialogOpen.value = false;
              }}
              onSave={(target, includeCwds) => void handleSavePreset(target, includeCwds)}
            />
          ) : null}
          {settingsLoadState.value.status === "error" && !settingsOpen.value ? (
            <div class="settings-load-alert">
              <LoadError
                message={settingsLoadState.value.message}
                onRetry={() => void initSettings()}
              />
            </div>
          ) : null}
          <PersistErrorBar />
          <WorkspaceDrop
            enabled={taskOperationPending.value === null && !boardSelectionPending.value}
            onChecking={(checking) => {
              workspaceDropChecking.value = checking;
            }}
            onSelect={(path, paths) => {
              settingsOpen.value = false;
              usageOpen.value = false;
              // `stageLauncher`: a dropped folder joins the rail and the launcher aims at it,
              // instead of raising the Open board.
              if (stageLauncherEnabled()) {
                dropIntoStageLauncher(path, paths, showStageLauncherAt);
                return;
              }
              for (const root of [...paths].reverse()) recordWorkspaceOpen(root);
              selectDraftWorkspace(path);
              openTaskBoard();
            }}
          />
          <AttentionSwitcher />
          <UsagePage open={usageOpen.value} onClose={closeUsage} />
          <SettingsSurface open={settingsOpen.value} onClose={closePanel} />
          <RepoConfigShell
            materialize={(intent) => tabsRef.current?.materialize(intent) ?? Promise.resolve(false)}
          />
        </main>
      }
      // Off by default since 2026-08-16 (`showStatusBar`): the row is pure
      // readout, so the window keeps its height instead.
      status={settings.value.showStatusBar ? <StatusBar /> : null}
      onMacTitlebarDoubleClick={maximizeMacWindow}
    />
  );
}
