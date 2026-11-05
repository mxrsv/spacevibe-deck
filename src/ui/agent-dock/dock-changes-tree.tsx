import { ArrowDown01Icon, ArrowRight01Icon, File01Icon } from "@hugeicons/core-free-icons";
import { useState } from "preact/hooks";
import { cn } from "@/lib/cn";
import type { ChangeEntry } from "../../host/git-changes-host";
import { baseName } from "../../files/changes/changes-model";
import {
  buildChangesTree,
  fileKey,
  folderKey,
  visibleRows,
  type ChangeFolder,
} from "../../files/changes/changes-tree-model";
import { ChangeStatusMark } from "../blocks/change-status-mark";
import { stateClasses } from "../blocks/recipe-classes";
import { DeckIcon, GLYPH_INLINE, GLYPH_ROW } from "../controls/deck-icon";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../controls/collapsible";
import type { DockChangesMode } from "./dock-changes-mode";
import { DockChangesFileMenu, useFileMenu } from "./dock-changes-file-menu";

/** RCP-6: rows 2 apart, in the group and inside an open folder. */
const STACK = "flex flex-col gap-(--space-list)";
/** The row's start inset: the row padding, plus one tree indent per level (`--tree-indent`). */
const insetOf = (depth: number): string =>
  `calc(var(--space-pad-row) + ${depth} * var(--tree-indent))`;
/** RCP-7, RCP-9: a dense 24 row; keyboard focus paints as hover, no ring (CMP-11). Titles are 14. */
const ROW = `flex h-(--row-24) w-full items-center gap-(--space-in-lg) pr-(--space-pad-row) rounded-(--radius-control) text-left text-sm text-(--text-primary) ${stateClasses(false)}`;

export interface DockChangesTreeProps {
  /** The folder the entries are relative to. */
  readonly root: string;
  readonly entries: readonly ChangeEntry[];
  /** Folders (the Dock tab's tree) or one flat list of paths (P14); the panel footer picks. */
  readonly mode?: DockChangesMode;
  /** Brings the entry's card up in the stack; the list only navigates. */
  onOpen(entry: ChangeEntry): void;
  /** Opens an entry's file as a dock tab, from the row's menu. */
  onOpenFile(entry: ChangeEntry): void;
}

interface TreeState {
  readonly root: string;
  readonly flat: boolean;
  readonly closed: ReadonlySet<string>;
  readonly tabStop: string | undefined;
  toggle(path: string): void;
  onOpen(entry: ChangeEntry): void;
  onOpenFile(entry: ChangeEntry): void;
  onFocus(key: string): void;
}

function FileRow({ entry, depth, tree }: { entry: ChangeEntry; depth: number; tree: TreeState }) {
  const key = fileKey(entry);
  const menu = useFileMenu();
  const deleted = entry.status === "deleted";
  return (
    <>
      {/* raw-control: a whole-row press target; no Button variant spans a tree row */}
      <button
        type="button"
        data-change-row={key}
        tabIndex={tree.tabStop === key ? 0 : -1}
        onClick={() => tree.onOpen(entry)}
        onFocus={() => tree.onFocus(key)}
        {...menu.triggerProps}
        style={{ paddingLeft: insetOf(tree.flat ? 0 : depth) }}
        className={cn(ROW, "relative")}
      >
        {tree.flat ? (
          <span className="text-(--text-muted)">
            <DeckIcon icon={File01Icon} size={GLYPH_ROW} />
          </span>
        ) : (
          // The width of a folder's caret, so a name lines up with its siblings' names.
          <span aria-hidden="true" className="w-3 shrink-0" />
        )}
        <span
          className={cn("min-w-0 flex-1 truncate", deleted && "text-(--text-muted) line-through")}
        >
          {tree.flat ? entry.path : baseName(entry.path)}
          {entry.status === "renamed" && entry.oldPath !== null ? (
            <span className="sr-only"> (from {entry.oldPath})</span>
          ) : null}
        </span>
        <ChangeStatusMark status={entry.status} />
        <DockChangesFileMenu
          root={tree.root}
          entry={entry}
          open={menu.open}
          onOpenChange={menu.setOpen}
          onOpenFile={tree.onOpenFile}
        />
      </button>
    </>
  );
}

function FolderRow({
  folder,
  depth,
  tree,
}: {
  folder: ChangeFolder;
  depth: number;
  tree: TreeState;
}) {
  const key = folderKey(folder);
  const open = !tree.closed.has(folder.path);
  return (
    <Collapsible open={open} className={STACK} onOpenChange={() => tree.toggle(folder.path)}>
      <CollapsibleTrigger
        data-change-row={key}
        tabIndex={tree.tabStop === key ? 0 : -1}
        onFocus={() => tree.onFocus(key)}
        style={{ paddingLeft: insetOf(depth) }}
        className={ROW}
      >
        <span className="text-(--text-muted)">
          <DeckIcon icon={open ? ArrowDown01Icon : ArrowRight01Icon} size={GLYPH_INLINE} />
        </span>
        <span className="min-w-0 flex-1 truncate">{folder.label}</span>
        {/* An open folder shows what it holds; a closed one says how many. */}
        {open ? null : (
          <span className="shrink-0 text-xs tabular-nums text-(--text-faint)">
            {folder.fileCount}
          </span>
        )}
      </CollapsibleTrigger>
      <CollapsibleContent className={STACK}>
        <Rows folder={folder} depth={depth + 1} tree={tree} />
      </CollapsibleContent>
    </Collapsible>
  );
}

function Rows({ folder, depth, tree }: { folder: ChangeFolder; depth: number; tree: TreeState }) {
  return (
    <>
      {folder.folders.map((child) => (
        <FolderRow key={folderKey(child)} folder={child} depth={depth} tree={tree} />
      ))}
      {folder.files.map((entry) => (
        <FileRow key={fileKey(entry)} entry={entry} depth={depth} tree={tree} />
      ))}
    </>
  );
}

const byPath = (a: ChangeEntry, b: ChangeEntry): number =>
  a.path < b.path ? -1 : a.path > b.path ? 1 : 0;

/** The flat list as a root with no folders, so the same rows, keys and arrow keys serve it. */
function flatRoot(entries: readonly ChangeEntry[]): ChangeFolder {
  return {
    path: "",
    label: "",
    folders: [],
    files: [...entries].sort(byPath),
    fileCount: entries.length,
    added: 0,
    removed: 0,
  };
}

/**
 * The changed files as folders, for navigation only (DOCK-10): names, no line counts, and a
 * closed folder's file count. One row is a Tab stop and the arrow keys walk the rest, as the
 * legacy list's roving tabindex does; Enter and Space press a row.
 */
export function DockChangesTree({
  root: folder,
  entries,
  mode = "tree",
  onOpen,
  onOpenFile,
}: DockChangesTreeProps) {
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const [focused, setFocused] = useState<string | null>(null);
  const flat = mode === "list";
  const root = flat ? flatRoot(entries) : buildChangesTree(entries);
  const rows = visibleRows(root, closed);
  const tabStop = rows.find((row) => row.key === focused)?.key ?? rows[0]?.key;

  const toggle = (path: string): void => {
    const next = new Set(closed);
    if (!next.delete(path)) {
      next.add(path);
    }
    setClosed(next);
  };

  function onKeyDown(event: KeyboardEvent): void {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
      return;
    }
    const target = event.target;
    const key = target instanceof HTMLElement ? target.getAttribute("data-change-row") : null;
    const at = rows.findIndex((row) => row.key === key);
    if (at === -1) {
      return;
    }
    const row = rows[at];
    const move = (to: number): void => {
      const next = rows[Math.max(0, Math.min(rows.length - 1, to))];
      event.preventDefault();
      setFocused(next.key);
      [...(event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>("[data-change-row]")]
        .find((candidate) => candidate.getAttribute("data-change-row") === next.key)
        ?.focus();
    };
    if (event.key === "ArrowDown") {
      move(at + 1);
    } else if (event.key === "ArrowUp") {
      move(at - 1);
    } else if (event.key === "Home") {
      move(0);
    } else if (event.key === "End") {
      move(rows.length - 1);
    } else if (row.kind === "folder" && event.key === "ArrowRight" && closed.has(row.folder.path)) {
      event.preventDefault();
      toggle(row.folder.path);
    } else if (row.kind === "folder" && event.key === "ArrowLeft" && !closed.has(row.folder.path)) {
      event.preventDefault();
      toggle(row.folder.path);
    }
  }

  const tree: TreeState = {
    root: folder,
    flat,
    closed,
    tabStop,
    toggle,
    onOpen,
    onOpenFile,
    onFocus: setFocused,
  };
  return (
    <div
      role="group"
      aria-label="Changed files"
      className={cn(STACK, "p-(--space-pad-row)")}
      onKeyDown={onKeyDown}
    >
      <Rows folder={root} depth={0} tree={tree} />
    </div>
  );
}
