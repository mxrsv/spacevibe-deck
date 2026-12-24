/**
 * What a row's pin, archive, menu and rename buttons do. Each command is a call to something
 * that already exists: the session marks in `project-rail-state.ts`, the host callbacks the
 * shipped rail's rows and menus receive, and the clipboard the dev-server chip writes to.
 * Nothing here decides how a tab closes or renames (R4); it only calls the callbacks.
 */
import { writeText } from "../../host/shell-host";
import { stageLauncherEnabled } from "../../launcher/stage-launcher-enabled";
import { subjectOf } from "../agent-rail-card-model";
import type { RailItem } from "../rail-view-model";
import { actionGroups, type CardActions } from "../worktree-card-menus";
import { archiveItem, togglePin, unarchiveItem } from "./project-rail-state";

/** The host callbacks `AgentRail` already receives, handed through unchanged. */
export interface RailRowDeps {
  onClosePane(tabIndex: number, paneId: number): void;
  onCloseTab(tabIndex: number): void;
  /** Absent where nothing owns tab names; the row then has no rename. */
  onRenameTab?(tabIndex: number, name: string | null): void;
  /** Absent where nothing opens folders; the menu then has no Open in Finder. */
  readonly cardActions?: CardActions;
}

/** The shipped checkout menu's rows, in its groups; each row's `run` is the shipped handler. */
export type CheckoutActionGroups = ReturnType<typeof actionGroups>;

export interface RowCommands {
  /** Absent on an archived row: unarchiving would not give the pin back. */
  pin?(): void;
  /** Archives a row; on an archived one it brings the row back. */
  archive(): void;
  readonly archived: boolean;
  /** The shipped row's ✕: closes the pane (agent row) or the tab (shell-only row). */
  close(): void;
  /** Tab-level, agent rows only, like the shipped rail. */
  rename?(name: string | null): void;
  copyPath(): void;
  /** Absent for a folder git does not know. */
  copyBranch?(): void;
  openFolder?(): void;
  readonly openFolderLabel: string;
  /** What the shipped checkout menu offers on this row's checkout; none where nothing wires it. */
  readonly checkoutActions: CheckoutActionGroups;
}

export function copyText(text: string): void {
  writeText(text).catch((error: unknown) => {
    console.warn("Deck: could not copy to the clipboard", error);
  });
}

export function rowCommands(item: RailItem, deps: RailRowDeps, archived = false): RowCommands {
  const { entry, checkout } = item;
  const { onRenameTab, cardActions } = deps;
  const onOpenFolder = cardActions?.onOpenFolder;
  return {
    pin: archived ? undefined : () => togglePin(item.id),
    archive: archived ? () => unarchiveItem(item.id) : () => archiveItem(item.id),
    archived,
    close: () => {
      if (entry.kind === "agent") {
        deps.onClosePane(entry.tabIndex, entry.paneId);
      } else {
        deps.onCloseTab(entry.tabIndex);
      }
    },
    rename:
      entry.kind === "agent" && onRenameTab !== undefined
        ? (name) => onRenameTab(entry.tabIndex, name)
        : undefined,
    copyPath: () => copyText(checkout.path),
    copyBranch: checkout.labelled ? () => copyText(checkout.branch) : undefined,
    openFolder: onOpenFolder === undefined ? undefined : () => onOpenFolder(checkout.path),
    openFolderLabel: cardActions?.filesAppLabel ?? "Finder",
    checkoutActions:
      cardActions === undefined ? [] : actionGroups(cardActions, subjectOf(item.project, checkout)),
  };
}

/**
 * Start an agent where the shipped create row's Agent button does: the launch page on `path`
 * when it is wired, else the board (also what a project with no checkout to name gets). With the
 * `stageLauncher` switch on there is always a launcher to open, so a missing path no longer
 * falls to the board: the launcher aims itself at the most recent project.
 */
export function launchAgent(
  path: string | null,
  actions: CardActions | undefined,
  onOpenBoard: () => void,
): void {
  const open = actions?.onOpenAgentLauncher;
  if (open !== undefined && (path !== null || stageLauncherEnabled())) {
    open(path);
    return;
  }
  onOpenBoard();
}
