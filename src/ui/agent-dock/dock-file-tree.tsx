import { FileAddIcon, Folder01Icon, RefreshIcon, Search01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useState } from "preact/hooks";
import { createEntryRequest } from "../../chrome/events";
import { changesController, type ChangesController } from "../../files/changes/changes-controller";
import type { FileSurfaceController } from "../../files/file-surface-controller";
import { clearExplorerStatus, explorerStatus } from "../../files/file-surface-store";
import { foldersWithChanges } from "../../files/tree-filter";
import { FileTreeView } from "../../files/ui/file-tree-view";
import { TreeMetricsContext, type TreeMetrics } from "../../files/ui/tree-metrics";
import type { ChangeStatus } from "../../host/git-changes-host";
import { EmptyState } from "../blocks/empty-state";
import { Button } from "../controls/button";
import { DeckIcon, GLYPH_FEATURE, type DeckGlyph } from "../controls/deck-icon";
import { Input } from "../controls/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "../controls/tooltip";
import { watchedRoot } from "./dock-changes-watch";
import { DockFileTreeMenu, useTreeMenu } from "./dock-file-tree-menu";
import { DOCK_ROW_HEIGHT } from "./dock-row-height";

export interface DockFileTreeProps {
  readonly controller: FileSurfaceController;
  /** The folder the tree is rooted at, or null when no agent stands in one. */
  readonly workspacePath: string | null;
  readonly canCreate: boolean;
  /** Test seam; the window's own Changes controller otherwise. */
  readonly changes?: ChangesController;
  /**
   * Whether the 40 band (search, Refresh, New file) heads the tree. The Files view has it; the pane
   * beside a file does not, as the mock draws it (`dock.js:257`).
   */
  readonly band?: boolean;
}

/**
 * The rows of the Files tree, in the numbers the windowing math needs: 24 high (`--row-24`), 2
 * apart (`--space-list`), indented 12 a level (`--tree-indent`) from an 8 inset
 * (`--space-pad-row`). They mirror the tokens the stylesheet and the Changes list read.
 */
const DOCK_TREE_METRICS: TreeMetrics = {
  rowHeight: DOCK_ROW_HEIGHT,
  inset: 8,
  rowGap: 2,
  indent: 12,
};

/**
 * The Files view (DOCK, MPR-5) and the pane beside a file: the project tree with the one status
 * line a failed create reports on, under a 40 band of search, Refresh and New file. The search
 * narrows the rows already shown, folders holding changes carry a dot, and a changed file ends in
 * its status mark (P11), both from the dock's Changes snapshot. The tree draws no row for the
 * project itself, so the root row's other actions (New folder, the two filters, Collapse all) are
 * in a right-click menu ([`DockFileTreeMenu`](./dock-file-tree-menu.tsx)).
 */
export function DockFileTree({
  controller,
  workspacePath,
  canCreate,
  changes,
  band = true,
}: DockFileTreeProps) {
  const [query, setQuery] = useState("");
  // A message belongs to the tree it was raised in.
  useEffect(() => () => clearExplorerStatus(), [workspacePath]);
  // So does a search.
  useEffect(() => setQuery(""), [workspacePath]);

  const state = (changes ?? changesController()).state.value;
  const watched = watchedRoot(workspacePath);
  const live = watched !== null && state.root === watched ? state.snapshot?.entries : undefined;
  const markedFolders = useMemo(
    () => (live === undefined ? undefined : foldersWithChanges(live.map((entry) => entry.path))),
    [live],
  );
  const changeStatuses = useMemo(
    () =>
      live === undefined
        ? undefined
        : new Map<string, ChangeStatus>(live.map((entry) => [entry.path, entry.status])),
    [live],
  );

  const menu = useTreeMenu(workspacePath !== null);
  const status = explorerStatus.value;
  const line =
    workspacePath !== null && status !== null && status.workspacePath === workspacePath
      ? status
      : null;
  return (
    <div
      className="dock-tree relative flex h-full min-h-0 flex-col"
      // New folder, the two filters and Collapse all: the root row's actions, by right-click.
      {...menu.triggerProps}
    >
      {band ? (
        <div className="flex h-(--control-h-40) shrink-0 items-center gap-(--space-4) px-(--space-in-lg)">
          <div className="relative min-w-0 flex-1">
            <DeckIcon
              icon={Search01Icon}
              size={GLYPH_FEATURE}
              class="pointer-events-none absolute top-1.5 left-2 text-(--text-faint)"
            />
            <Input
              size={28}
              aria-label="Search files"
              placeholder="Search files"
              className="pl-(--field-icon-pad)"
              value={query}
              disabled={workspacePath === null}
              onInput={(event) => setQuery((event.currentTarget as HTMLInputElement).value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && query !== "") {
                  event.preventDefault();
                  event.stopPropagation();
                  setQuery("");
                }
              }}
            />
          </div>
          <BandButton
            label="Refresh files"
            icon={RefreshIcon}
            disabled={workspacePath === null}
            onPress={() => workspacePath !== null && controller.refreshTree(workspacePath)}
          />
          {canCreate ? (
            <BandButton
              label="New file"
              icon={FileAddIcon}
              disabled={workspacePath === null}
              onPress={() => {
                if (workspacePath !== null) {
                  createEntryRequest.value = {
                    workspacePath,
                    parent: workspacePath,
                    kind: "file",
                  };
                }
              }}
            />
          ) : null}
        </div>
      ) : null}
      {workspacePath === null ? (
        <EmptyState icon={Folder01Icon}>No folder to show.</EmptyState>
      ) : (
        <>
          {line === null ? null : (
            <p
              className={`file-tree-shell__status${line.failed ? " is-failure" : ""}`}
              role="status"
            >
              {line.text}
            </p>
          )}
          {/* The top 8 of the list pad: the rows scroll beneath this edge, not through the band. */}
          <div className="min-h-0 flex-1 pt-(--space-8)">
            <TreeMetricsContext.Provider value={DOCK_TREE_METRICS}>
              <FileTreeView
                bare
                controller={controller}
                workspacePath={workspacePath}
                canCreate={canCreate}
                filter={query}
                markedFolders={markedFolders}
                changeStatuses={changeStatuses}
              />
            </TreeMetricsContext.Provider>
          </div>
          <DockFileTreeMenu
            controller={controller}
            workspacePath={workspacePath}
            canCreate={canCreate}
            anchor={menu.anchor}
            onClose={menu.close}
          />
        </>
      )}
    </div>
  );
}

/** One of the band's 28 icon buttons, with the tooltip that names it. */
function BandButton({
  label,
  icon,
  disabled,
  onPress,
}: {
  readonly label: string;
  readonly icon: DeckGlyph;
  readonly disabled: boolean;
  onPress(): void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            disabled={disabled}
            className="text-(--text-muted)"
            onClick={onPress}
          />
        }
      >
        <DeckIcon icon={icon} />
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}
