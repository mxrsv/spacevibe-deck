import {
  Folder01Icon,
  GitBranchIcon,
  GitCompareIcon,
  Refresh01Icon,
  SidebarLeft01Icon,
} from "@hugeicons/core-free-icons";
import { useEffect, useRef } from "preact/hooks";
import {
  changesController,
  type ChangesController,
  type ChangesState,
} from "../../files/changes/changes-controller";
import { absolutePath, failureLine, omittedLabel } from "../../files/changes/changes-model";
import type { ChangeEntry } from "../../host/git-changes-host";
import type { DiffSidesPorts } from "../../files/changes/diff-sides";
import type { FileSurfaceController } from "../../files/file-surface-controller";
import { repositoryScans } from "../../repositories/repositories-store";
import { ChangeCounts } from "../blocks/change-counts";
import { EmptyState } from "../blocks/empty-state";
import {
  cardKey,
  dockChangesList,
  pruneDockFoldedCards,
  selectDockFile,
  unfoldDockCard,
} from "./agent-dock-state";
import { dockChangesMode } from "./dock-changes-mode";
import { DockChangesFooter } from "./dock-changes-footer";
import { DockChangesStack } from "./dock-changes-stack";
import { DockChangesTree } from "./dock-changes-tree";
import { useRoomyBody } from "./dock-file-body";
import { watchedRoot } from "./dock-changes-watch";
import {
  DockBand,
  DockBandButton,
  DockBandMeta,
  DockBandTitle,
  DockNotice,
  DockLoading,
} from "./dock-view-parts";

const NOT_A_REPOSITORY = "Not a git repository.";
/** How long a list press lights the card it brought up (the mock's flash). */
const FLASH_MS = 1400;

interface Flash {
  readonly card: HTMLElement;
  readonly timer: number;
}

/** Clear the lit card: its time is up, another press took over, or the view went away. */
function endFlash(flash: { current: Flash | null }): void {
  if (flash.current !== null) {
    clearTimeout(flash.current.timer);
    flash.current.card.removeAttribute("data-flash");
    flash.current = null;
  }
}

export interface DockChangesProps {
  /** The folder the section shows (`dock-root.ts`), or null when the window has none. */
  readonly root: string | null;
  /** Opens a card's file as a dock tab. */
  readonly controller: FileSurfaceController;
  /** Test seams; the window's own controller and channels otherwise. */
  readonly changes?: ChangesController;
  readonly ports?: DiffSidesPorts;
}

/** A count the list could not show (`omittedLabel`): one meta line under the cards. */
const Omitted = ({ children }: { children: string }) => (
  <p role="status" className="px-(--space-in-lg) py-2 text-xs text-(--text-faint)">
    {children}
  </p>
);

/** The band of a view with nothing to list: its name, and the room the actions would take. */
const BareBand = () => (
  <DockBand>
    <DockBandTitle grow>Uncommitted</DockBandTitle>
  </DockBand>
);

/**
 * The Changes view of the tabbed dock: the checkout's uncommitted changes as a stack of per-file
 * diff cards (DOCK-10) under a 40 band, with the changed files as a tree or a flat list in an
 * optional pane beside them that scrolls to a card (P14), and a panel footer of totals at the
 * foot. What it reads is held by `DockChangesWatch`.
 */
export function DockChanges({ root, controller, changes: injected, ports }: DockChangesProps) {
  const changes = injected ?? changesController();
  const plain = root !== null && repositoryScans.value.get(root)?.kind === "plain";
  const watched = watchedRoot(root);
  const state = changes.state.value;
  const live = watched !== null && state.root === watched ? state : null;
  return (
    <>
      {root === null ? (
        <>
          <BareBand />
          <EmptyState icon={Folder01Icon}>This tab has no workspace to show.</EmptyState>
        </>
      ) : plain ? (
        <>
          <BareBand />
          <EmptyState icon={GitBranchIcon}>{NOT_A_REPOSITORY}</EmptyState>
        </>
      ) : (
        <DockChangesBody
          key={root}
          root={root}
          live={live}
          changes={changes}
          controller={controller}
          ports={ports}
        />
      )}
    </>
  );
}

function DockChangesBody({
  root,
  live,
  changes,
  controller,
  ports,
}: {
  readonly root: string;
  readonly live: ChangesState | null;
  readonly changes: ChangesController;
  readonly controller: FileSurfaceController;
  readonly ports: DiffSidesPorts | undefined;
}) {
  const snapshot = live?.snapshot ?? null;
  const entries = snapshot?.entries ?? [];
  const body = useRef<HTMLDivElement>(null);
  // The list pane needs the room the file tree needs. Below it the toggle is gone, and the user's
  // choice waits for the dock to widen again.
  const roomy = useRoomyBody(body, true);
  const list = roomy && dockChangesList.value;
  const listLabel = list ? "Hide file navigation" : "Show file navigation";
  const stack = useRef<HTMLDivElement>(null);
  const flash = useRef<Flash | null>(null);
  useEffect(() => () => endFlash(flash), []);
  useEffect(() => {
    if (snapshot !== null) {
      pruneDockFoldedCards(
        root,
        snapshot.entries.map((entry) => entry.path),
      );
    }
  }, [root, snapshot]);
  // A press in the list pane unfolds that file's card, brings it to the top and flashes it once;
  // nothing opens and nothing stays marked. The flash is an attribute written here, not state, so
  // the stack does not render again and keeps its scroll.
  const showCard = (path: string): void => {
    const card = [...(stack.current?.querySelectorAll<HTMLElement>("[data-card-path]") ?? [])].find(
      (element) => element.dataset.cardPath === path,
    );
    if (card === undefined) {
      return;
    }
    unfoldDockCard(cardKey(root, path));
    endFlash(flash);
    card.setAttribute("data-flash", "");
    flash.current = { card, timer: window.setTimeout(() => endFlash(flash), FLASH_MS) };
    // After the unfold has rendered, or a folded card near the end could not reach the top.
    requestAnimationFrame(() => card.scrollIntoView({ block: "start" }));
  };
  // The file as a kept dock tab: what a row's menu offers.
  const openFile = (entry: ChangeEntry): void => {
    void controller.openFile(root, absolutePath(root, entry.path), true).then(selectDockFile);
  };
  const mode = dockChangesMode.value;
  return (
    <div ref={body} className="flex h-full min-h-0 flex-col">
      {/* RCP-7: the view's header band is 40. */}
      <DockBand>
        <DockBandTitle>Uncommitted</DockBandTitle>
        {snapshot !== null && entries.length > 0 ? (
          <span className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
            <DockBandMeta>
              {entries.length} {entries.length === 1 ? "file" : "files"}
            </DockBandMeta>
            {/* Not drawn in a flex row, but it keeps the text one reading: "6 files +25 −12". */}{" "}
            <ChangeCounts added={snapshot.totals.added} removed={snapshot.totals.removed} sans />
          </span>
        ) : (
          <span className="flex-1" />
        )}
        {roomy && entries.length > 0 ? (
          <DockBandButton
            label={listLabel}
            icon={SidebarLeft01Icon}
            pressed={list}
            onClick={() => (dockChangesList.value = !list)}
          />
        ) : null}
        <DockBandButton
          label="Refresh changes"
          icon={Refresh01Icon}
          onClick={() => changes.trigger("refresh")}
        />
      </DockBand>
      {live?.failure ? <DockNotice tone="fail">{failureLine(live.failure)}</DockNotice> : null}
      {snapshot === null && (live === null || live.reading) ? (
        <DockLoading label="Reading changes…" />
      ) : null}
      {snapshot !== null && entries.length === 0 ? (
        <EmptyState icon={GitCompareIcon}>
          {snapshot.initial ? "No files yet." : "No changes against HEAD."}
        </EmptyState>
      ) : null}
      {entries.length > 0 ? (
        <div className="flex min-h-0 flex-1">
          {list ? (
            <div className="w-2/5 shrink-0 overflow-y-auto">
              <DockChangesTree
                root={root}
                entries={entries}
                mode={mode}
                onOpen={(entry) => showCard(entry.path)}
                onOpenFile={openFile}
              />
            </div>
          ) : null}
          <div ref={stack} className="min-w-0 flex-1 overflow-y-auto">
            <DockChangesStack
              root={root}
              entries={entries}
              initial={snapshot?.initial ?? false}
              controller={controller}
              reads={changes.readCount.value}
              ports={ports}
            />
          </div>
        </div>
      ) : null}
      {snapshot !== null && snapshot.omitted > 0 ? (
        <Omitted>{omittedLabel(snapshot.omitted)}</Omitted>
      ) : null}
      {snapshot !== null && entries.length > 0 ? (
        <DockChangesFooter
          files={entries.length}
          added={snapshot.totals.added}
          removed={snapshot.totals.removed}
          mode={mode}
          onMode={(next) => (dockChangesMode.value = next)}
        />
      ) : null}
    </div>
  );
}
