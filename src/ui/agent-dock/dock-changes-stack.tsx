import { ArrowDown01Icon, ArrowRight01Icon, ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { cn } from "@/lib/cn";
import { readHeadFile, type ChangeEntry } from "../../host/git-changes-host";
import {
  absolutePath,
  baseName,
  countsFor,
  dirName,
  STATUS_WORD,
} from "../../files/changes/changes-model";
import { createDiffSides, type DiffSidesPorts } from "../../files/changes/diff-sides";
import { defaultFileClient } from "../../files/file-client";
import type { FileSurfaceController } from "../../files/file-surface-controller";
import { ChangeCounts } from "../blocks/change-counts";
import { stateClasses } from "../blocks/recipe-classes";
import { Button } from "../controls/button";
import { DeckIcon } from "../controls/deck-icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "../controls/tooltip";
import { cardKey, dockFoldedCards, selectDockFile, toggleDockCardFold } from "./agent-dock-state";
import { CardBody } from "./dock-changes-card-body";
import { DockChangesFileMenu, useFileMenu } from "./dock-changes-file-menu";
import { DOCK_CARD } from "./dock-view-parts";

/** How far past the viewport a card starts reading its two sides. */
const NEAR_MARGIN = "600px 0px";

/** The sides' two reads over the window's real file and git channels. */
export const defaultStackPorts: DiffSidesPorts = {
  statFiles: (root, paths) => defaultFileClient.statFiles(root, paths),
  readFile: (root, path) => defaultFileClient.readFile(root, path),
  readHeadFile,
};

interface CardProps {
  readonly root: string;
  readonly entry: ChangeEntry;
  readonly initial: boolean;
  readonly controller: FileSurfaceController;
  readonly ports: DiffSidesPorts;
  /** The controller's read counter: a read that left the entry's counts alone can still change its text. */
  readonly reads: number;
}

/**
 * The header's repo-relative path, clipped from the left so the file name always shows in full:
 * the folder part is muted and gives way first, the name keeps the button's weight. The folder
 * clips inside an RTL box so the ellipsis lands on the left; its text stays an LTR run, or a
 * leading dot (`.github/…`) would move to the end.
 */
function CardPath({ entry }: { entry: ChangeEntry }) {
  const folder = dirName(entry.path);
  return (
    <>
      {folder === "" ? null : (
        <>
          <span dir="rtl" className="min-w-0 truncate text-left font-normal text-(--text-muted)">
            <bdi dir="ltr">{folder}</bdi>
          </span>
          <span className="shrink-0 font-normal text-(--text-muted)">/</span>
        </>
      )}
      <span
        className={cn(
          "max-w-full shrink-0 truncate",
          entry.status === "deleted" ? "text-(--text-muted) line-through" : "text-(--text-primary)",
        )}
      >
        {baseName(entry.path)}
      </span>
      <span className="sr-only"> ({STATUS_WORD[entry.status]})</span>
    </>
  );
}

const stampOf = (entry: ChangeEntry): string =>
  [entry.status, entry.oldPath, entry.added, entry.removed, entry.binary].join("\0");

function Card({ root, entry, initial, controller, ports, reads }: CardProps) {
  const key = cardKey(root, entry.path);
  const folded = dockFoldedCards.value.has(key);
  const sides = useMemo(() => createDiffSides(ports), [ports]);
  const host = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(typeof IntersectionObserver === "undefined");
  // What the sides were last read for: unfolding, or scrolling back, must not read them again.
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    const element = host.current;
    if (element === null || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      (changes) => setNear(changes[changes.length - 1].isIntersecting),
      { rootMargin: NEAR_MARGIN },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => () => sides.clear(), [sides]);

  const tag = `${root}\0${stampOf(entry)}\0${initial}\0${reads}`;
  useEffect(() => {
    if (near && !folded && loadedFor.current !== tag) {
      loadedFor.current = tag;
      void sides.load({ root, entry, initial });
    }
    // `entry`, `root` and `initial` are read through `tag`: a snapshot that left this entry alone must not read again.
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `tag` encodes root, entry stamp, initial and the read counter
  }, [near, folded, tag, sides]);

  const counts = countsFor(entry);
  const label = folded ? "Unfold" : "Fold";
  const menu = useFileMenu();
  const absolute = absolutePath(root, entry.path);
  // A press on the path adds a preview tab (DOCK-6) and the diffs stay on screen; the open icon
  // and the menu's Open keep the tab and show it.
  const preview = (): void => {
    void controller.openFileInBackground(root, absolute, false);
  };
  const keep = (): void => {
    void controller.openFile(root, absolute, true).then(selectDockFile);
  };
  return (
    <div
      ref={host}
      data-card-path={entry.path}
      // `data-flash` is set and cleared by the Changes view on a list press, outside rendering.
      // RCP-22: a rounded card on `--card-bg`; it clips (`overflow: clip`, not `hidden`) so its
      // head sticks to the stack's scroller. `.dock-card[data-flash]` draws the flash bar.
      className={cn("dock-card", DOCK_CARD)}
    >
      {/* The sticky ground is opaque, so the diff never shows through; the row on it is what
          hovers (RCP-9), as the mock's `.card-head > .row` does. The header's one verb is the
          fold: a press anywhere but on a button folds the card. The chevron folds on its own
          press, which is the keyboard's way in; the path opens instead. */}
      <div
        className="sticky top-0 z-10 bg-(--card-bg)"
        onClick={(event) => {
          if ((event.target as Element).closest("button") === null) {
            toggleDockCardFold(key);
          }
        }}
        {...menu.triggerProps}
      >
        <div
          role="group"
          aria-label={entry.status === "deleted" ? `${entry.path} (deleted)` : entry.path}
          className={cn(
            "group/card-header relative flex h-(--row-24) items-center gap-(--space-in-lg) rounded-(--radius-control) px-(--space-pad-row) text-(--text-primary)",
            stateClasses(false),
          )}
        >
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={`${label} ${entry.path}`}
            aria-expanded={!folded}
            onClick={() => toggleDockCardFold(key)}
          >
            <DeckIcon icon={folded ? ArrowRight01Icon : ArrowDown01Icon} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title={entry.path}
            disabled={entry.status === "deleted"}
            className="h-full min-w-0 shrink gap-0 rounded-(--radius-control) px-1 py-0"
            onClick={preview}
          >
            <CardPath entry={entry} />
          </Button>
          <span className="flex-1" />
          {counts.kind === "counts" ? (
            <ChangeCounts added={counts.added} removed={counts.removed} sans />
          ) : counts.kind === "binary" ? (
            <span className="shrink-0 text-xs text-(--text-faint)">binary</span>
          ) : null}
          {entry.status === "deleted" ? null : (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Open in File"
                    // Hidden, not removed, until the row is under the pointer or the keyboard: a
                    // narrow header keeps its path and nothing shifts (the mock's `.ib-hit`).
                    className="invisible group-focus-within/card-header:visible group-hover/card-header:visible"
                    onClick={keep}
                  />
                }
              >
                <DeckIcon icon={ArrowUpRight01Icon} />
              </TooltipTrigger>
              <TooltipContent side="left">Open in File</TooltipContent>
            </Tooltip>
          )}
          <DockChangesFileMenu
            root={root}
            entry={entry}
            open={menu.open}
            onOpenChange={menu.setOpen}
            onOpenFile={keep}
          />
        </div>
      </div>
      {folded ? null : near || loadedFor.current !== null ? (
        <CardBody view={sides.view.value} />
      ) : null}
    </div>
  );
}

export interface DockChangesStackProps {
  readonly root: string;
  readonly entries: readonly ChangeEntry[];
  readonly initial: boolean;
  readonly controller: FileSurfaceController;
  readonly reads: number;
  /** Test seam; the window's file and git channels otherwise. */
  readonly ports?: DiffSidesPorts;
}

/**
 * The Changes view as one stack of per-file cards (DOCK-10). Every entry mounts its header; a
 * card reads its two sides only once it is within `NEAR_MARGIN` of the viewport, so a 65-file
 * stack loads a handful of bodies. The caller owns the scroller the sticky headers stick to.
 */
export function DockChangesStack({
  root,
  entries,
  initial,
  controller,
  reads,
  ports = defaultStackPorts,
}: DockChangesStackProps) {
  return (
    <div role="group" aria-label="File diffs" className="flex flex-col gap-2 p-2">
      {entries.map((entry) => (
        <Card
          key={entry.path}
          root={root}
          entry={entry}
          initial={initial}
          controller={controller}
          ports={ports}
          reads={reads}
        />
      ))}
    </div>
  );
}
