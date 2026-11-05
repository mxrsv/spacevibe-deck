import { ArrowRight01Icon, FolderTreeIcon, TextWrapIcon } from "@hugeicons/core-free-icons";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { FileSurfaceController } from "../../files/file-surface-controller";
import {
  documentFor,
  requestTreeFocus,
  surfaceFor,
  toggleViewMode,
  viewModeFor,
  visibleDirectories,
} from "../../files/file-surface-store";
import { editorWordWrap, toggleEditorWordWrap } from "../../files/editor-word-wrap";
import { isMarkdownPath } from "../../files/markdown-policy";
import { ExternalChangeBarHost } from "../../files/ui/external-change-bar";
import { FilePanel } from "../../files/ui/file-panel";
import { ViewModeToggle } from "../../files/ui/view-mode-toggle";
import { baseName } from "../../lib/path-name";
import { Button } from "../controls/button";
import { DeckIcon, GLYPH_INLINE } from "../controls/deck-icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "../controls/tooltip";
import { AGENT_DOCK_SEAM, AGENT_DOCK_WIDE } from "./agent-dock-layout";
import { dockTreePane } from "./agent-dock-state";
import { crumbsFor, foldersTo, type Crumb } from "./dock-file-crumbs";
import { DockExternalChangeBar } from "./dock-external-change-bar";
import { DockFileOpenIn } from "./dock-file-open-in";
import { StripCell } from "./dock-strip-cell";
import { DockFileTree } from "./dock-file-tree";

/**
 * Below this body width a side pane gives way: the file tree starts hidden (DOCK-6), and the
 * Changes view has no list toggle at all (DOCK-10). The editor and the stack keep the room. It is
 * the body of the widened dock, the mock's 560 less the column's 1px seam, so the first width that
 * shows a side pane is the one the strip's widen control gives.
 */
export const TREE_PANE_MIN_BODY = AGENT_DOCK_WIDE - AGENT_DOCK_SEAM;
/** The tree pane takes 40% of the body beside the editor (`dock.html` `.dk-pane`). */
const TREE_PANE_WIDTH = "w-[40%]";
/** Crumbs shown before the earlier ones fold into one: the project, two folders and the file. */
const VISIBLE_CRUMBS = 4;

export interface DockFileBodyProps {
  readonly controller: FileSurfaceController;
  readonly workspacePath: string;
  readonly canCreate: boolean;
}

/** An unmeasured body (first paint, tests) counts as wide: hiding on a guess would flash. */
function roomyAt(width: number | null): boolean {
  return width === null || width >= TREE_PANE_MIN_BODY;
}

/**
 * Whether `ref`'s element has room for a side pane (`TREE_PANE_MIN_BODY`). It holds the answer,
 * not the width, so a drag-resize renders the body only when the answer flips.
 */
export function useRoomyBody(
  ref: { readonly current: HTMLElement | null },
  mounted: boolean,
): boolean {
  const [roomy, setRoomy] = useState(true);
  useLayoutEffect(() => {
    const node = ref.current;
    if (node === null) {
      return;
    }
    const measured = node.clientWidth;
    setRoomy(roomyAt(measured > 0 ? measured : null));
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      setRoomy(roomyAt(entries[entries.length - 1]?.contentRect.width ?? null));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, mounted]);
  return roomy;
}

/**
 * The active file tab's body (DOCK-6, DOCK-7, MPR-5): a 40 band holding the breadcrumb (project,
 * folders, file), Open in, Wrap lines and the tree toggle, then the external-change notice when the
 * file changed on disk, then the editor and, when toggled, the project tree beside it. The tree
 * gives way first: under 560px it starts hidden, and the band's tree button brings it back.
 */
/** A path segment reads as text and brightens on hover, 24 high on the crumb row. */
const CRUMB_CELL = "h-(--row-24) min-w-0 self-center rounded-(--radius-control) px-(--space-4)";
/** The file itself: the last crumb, at 600 on the primary ink, the first to give up room last. */
const FILE_CRUMB =
  "h-(--row-24) min-w-0 max-w-[70%] self-center truncate px-(--space-4) font-semibold leading-(--row-24) text-(--text-primary)";
const CRUMB_CARET = "shrink-0 self-center text-(--text-faint)";

/** A 28 icon button's classes: bare at rest, the selected wash while its toggle is on. */
const TOGGLE_ON =
  "bg-(--tab-active-bg) text-(--text-primary) hover:bg-(--tab-active-bg) focus-visible:bg-(--tab-active-focus-bg)";
const TOGGLE_OFF = "text-(--text-muted)";

export function DockFileBody({ controller, workspacePath, canCreate }: DockFileBodyProps) {
  const body = useRef<HTMLDivElement>(null);
  const path = surfaceFor(workspacePath).activePath;
  // The element exists only while a file is active, so the measure follows that.
  const roomy = useRoomyBody(body, path !== null);
  if (path === null) {
    return null;
  }
  const treeOpen = dockTreePane.value ?? roomy;
  // The project leads the path; a file outside the root has no project to name.
  const inside = path.startsWith(workspacePath);
  const crumbs: readonly Crumb[] = [
    ...(inside ? [{ name: baseName(workspacePath), folder: workspacePath }] : []),
    ...crumbsFor(path, workspacePath),
  ];
  const hidden = crumbs.length > VISIBLE_CRUMBS ? crumbs.length - VISIBLE_CRUMBS : 0;
  const shown = crumbs.slice(hidden);
  const document = documentFor(path);
  const markdown = isMarkdownPath(path);
  const wrap = editorWordWrap.value;

  /** Show the tree with `folder` open and its row marked for the keyboard; the project just shows it. */
  const reveal = (folder: string): void => {
    dockTreePane.value = true;
    const open = new Set(visibleDirectories(workspacePath));
    for (const directory of foldersTo(folder, workspacePath)) {
      if (!open.has(directory)) {
        controller.toggleDirectory(workspacePath, directory);
      }
    }
    if (folder !== workspacePath) {
      requestTreeFocus(folder);
    }
  };

  const treeLabel = treeOpen ? "Hide the file tree" : "Show the file tree";
  return (
    <div ref={body} className="dock-file flex h-full min-h-0 flex-col">
      {/* RCP-7: the band is 40, parts 4 apart, with no line under it (RCP-12). */}
      <div className="flex h-(--control-h-40) shrink-0 items-center gap-(--space-4) px-(--space-in-lg) text-xs">
        <nav
          aria-label="File path"
          className="flex min-w-0 flex-1 items-center gap-(--space-2) overflow-hidden font-sans"
        >
          {hidden === 0 ? null : (
            <>
              <StripCell
                mark="fill"
                className={CRUMB_CELL}
                aria-label="Earlier folders"
                onClick={() => reveal(crumbs[hidden - 1].folder ?? workspacePath)}
              >
                …
              </StripCell>
              <DeckIcon icon={ArrowRight01Icon} size={GLYPH_INLINE} class={CRUMB_CARET} />
            </>
          )}
          {shown.map((crumb) =>
            crumb.folder === null ? (
              <b key={crumb.name} className={FILE_CRUMB}>
                {crumb.name}
              </b>
            ) : (
              <span key={crumb.folder} className="flex min-w-0 shrink items-center gap-(--space-2)">
                <StripCell
                  mark="fill"
                  className={CRUMB_CELL}
                  onClick={() => reveal(crumb.folder as string)}
                >
                  <span className="min-w-0 truncate">{crumb.name}</span>
                </StripCell>
                <DeckIcon icon={ArrowRight01Icon} size={GLYPH_INLINE} class={CRUMB_CARET} />
              </span>
            ),
          )}
        </nav>
        {markdown ? (
          <ViewModeToggle mode={viewModeFor(path)} onToggle={() => toggleViewMode(path)} />
        ) : null}
        <DockFileOpenIn path={path} />
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                aria-label="Wrap lines"
                aria-pressed={wrap}
                className={wrap ? TOGGLE_ON : TOGGLE_OFF}
                onClick={toggleEditorWordWrap}
              />
            }
          >
            <DeckIcon icon={TextWrapIcon} />
          </TooltipTrigger>
          <TooltipContent side="bottom">Wrap lines</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                aria-label={treeLabel}
                aria-pressed={treeOpen}
                className={treeOpen ? TOGGLE_ON : TOGGLE_OFF}
                onClick={() => {
                  dockTreePane.value = !treeOpen;
                }}
              />
            }
          >
            <DeckIcon icon={FolderTreeIcon} />
          </TooltipTrigger>
          <TooltipContent side="bottom">{treeLabel}</TooltipContent>
        </Tooltip>
      </div>
      <DockExternalChangeBar
        prompt={document?.prompt ?? null}
        fileName={baseName(path)}
        onResolve={(resolution) => void controller.resolve(path, resolution)}
      />
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1">
          {/* The notice above is the dock's; the editor's own bar stays out of the way. */}
          <ExternalChangeBarHost.Provider value="dock">
            <FilePanel controller={controller} workspacePath={workspacePath} chrome="none" />
          </ExternalChangeBarHost.Provider>
        </div>
        {treeOpen ? (
          <div className={`${TREE_PANE_WIDTH} min-w-0 shrink-0`}>
            <DockFileTree
              band={false}
              controller={controller}
              workspacePath={workspacePath}
              canCreate={canCreate}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
