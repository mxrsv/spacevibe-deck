import {
  ComputerTerminal01Icon,
  Folder01Icon,
  GitBranchIcon,
  Pin02Icon,
} from "@hugeicons/core-free-icons";
import { useEffect, useRef, useState } from "preact/hooks";
import { cn } from "@/lib/cn";
import { AgentGlyph } from "../controls/agent-glyph";
import { DeckIcon, GLYPH_INLINE } from "../controls/deck-icon";
import { STATE_NEEDS_YOU, stateClasses } from "../blocks/recipe-classes";
import { displayAgent } from "../agent-rail-card-model";
import { formatShortAge } from "../agent-rail-model";
import type { RailItem, RailStatus } from "../rail-view-model";
import type { RowCommands } from "./project-rail-commands";
import { isRailItemFocused, statusLabel } from "./project-rail-model";
import { ProjectRailRenameField } from "./project-rail-rename-field";
import { ProjectRailRowActions } from "./project-rail-row-actions";
import { railNow } from "./project-rail-state";
import { SetupFailedMark } from "../../repo-config/setup-failed-mark";

/** Time in the current state. Its own component so a clock tick wakes this text and no row. */
function StateAge({ changedAt }: { readonly changedAt: number }) {
  return <>{formatShortAge(changedAt, railNow.value)}</>;
}

/**
 * The two-line rail row (SR-1, RCP-7): 36 high, so the two lines keep 3 above and below inside the
 * hover and selected frame, no status mark (SR-3), the agent's 16 logo box
 * holding a 12 glyph, 4 from the row's left edge, then the title over the meta line 4 after the box
 * (`--rail-agent-pad`). Shared with the remembered
 * variant (`remembered-row.tsx`).
 */
export const ROW_LAYOUT =
  "flex h-(--row-36) w-full min-w-0 items-center gap-(--rail-agent-pad) rounded-(--radius-control) pr-(--space-pad-row) pl-(--rail-agent-pad) text-left hover:inset-ring hover:inset-ring-(--control-frame) focus-visible:inset-ring focus-visible:inset-ring-(--control-frame)";
/**
 * The selected agent row keeps the hover's 1px frame on top of its wash, so the row stands out
 * from the rail (owner, 2026-11-07: DL-21.1's scoped exception for the project rail's agent rows).
 * Inset, so the frame never moves the row.
 */
export const ROW_SELECTED_FRAME = "inset-ring inset-ring-(--control-frame)";
/** The age at a row's end: one step under the meta line (owner, 2026-11-07). */
export const ROW_DATE = "text-(length:--type-rail-date)";
/**
 * The row's wrapper. It is indented so the logo starts where the workspace name does and the
 * hover and selected ground covers only the row's own content, not the indent (owner,
 * 2026-11-07); the row actions sit at its right edge.
 */
export const ROW_ITEM = "group/item relative ml-(--rail-agent-indent)";
/** The agent's logo in a 16 box. */
export const ROW_LOGO = "flex size-(--icon-16) shrink-0 items-center justify-center";
/** The title over the meta line, 2 apart (owner, 2026-11-07); two 14 lines and the gap fit the 36 row. */
export const ROW_MAIN = "flex min-w-0 flex-1 flex-col gap-(--space-2)";
/** The 11px title (RH-12); weight and ink are the row's. */
export const ROW_TITLE = "truncate text-(length:--type-rail-title) leading-(--leading-rail-line)";
/** The 11px meta line under the title; a row sets its ink (RH-21). */
export const ROW_META =
  "flex min-w-0 items-center gap-(--space-icon-label) text-(length:--type-rail-meta) leading-(--leading-rail-line) text-(--text-faint)";

/**
 * The meta line's ink per status (RH-21): the branch icon and the branch take it, the date keeps
 * the faint ink. With no mark in the row this is how a status reads next to the title's weight.
 */
const META_INK: Readonly<Record<RailStatus, string>> = {
  "needs-input": "text-(--ink-need)",
  unread: "text-(--ink-need)",
  failed: "text-(--ink-fail)",
  done: "text-(--ink-ok)",
  working: "text-(--status-working)",
  ended: "text-(--text-faint)",
  idle: "text-(--text-faint)",
};

/** What the meta line says where git has no branch to give (RH-24). */
export const FOLDER_ONLY = "folder only";

/** The agent's logo, or the terminal glyph of a shell tab, in the logo box. */
export function RowLogo({
  entry,
  className,
}: {
  readonly entry: RailItem["entry"];
  readonly className?: string;
}) {
  return (
    <span className={cn(ROW_LOGO, className)}>
      {entry.kind === "agent" ? (
        <AgentGlyph agent={entry.agent} className="size-(--icon-12) shrink-0" />
      ) : (
        <DeckIcon icon={ComputerTerminal01Icon} size={GLYPH_INLINE} class="shrink-0" />
      )}
    </span>
  );
}

export interface ProjectRailRowProps {
  readonly item: RailItem;
  /** The one row of the list Tab reaches; arrow keys move between the others. */
  readonly tabStop: boolean;
  readonly pinned: boolean;
  readonly commands: RowCommands;
  /** A row of the Archived section: its title is quieter. */
  readonly archived?: boolean;
  /** Set when the list is not grouped by project, so the row names its own project (LAY-3). */
  readonly projectName?: string;
  readonly onSelect: () => void;
}

/**
 * Two lines (LAY-2, SR-1): the agent's logo, then the title over the branch (and the project, in
 * a flat list) and the time in state. There is no mark: an unread or needs-you title is 600, the
 * branch icon and text take the status ink (SR-4), a needs-you row carries the tint (RCP-9), and
 * a working row's branch is a thinking line with three dots for its date. A workspace without git
 * says "folder only" (SR-6). Hover or focus adds pin, archive and the more menu over the trailing
 * edge on an opaque ground (RCP-19); the same menu opens on right-click. F2 or a double-click
 * renames in place.
 */
export function ProjectRailRow({
  item,
  tabStop,
  pinned,
  commands,
  archived = false,
  projectName,
  onSelect,
}: ProjectRailRowProps) {
  const focused = isRailItemFocused(item);
  const { entry } = item;
  const working = item.status === "working";
  // Unread and needs-you are the rows the owner scans for: their title is 600 (SR-2).
  const loud = item.status === "needs-input" || item.status === "unread";
  const { rename } = commands;
  const [editing, setEditing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const hit = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);

  // Unmounting the field drops focus to <body>; hand it back to the row. A press elsewhere
  // that ended the edit has already moved focus, so it stays.
  useEffect(() => {
    if (wasEditing.current && !editing && document.activeElement === document.body) {
      hit.current?.focus({ preventScroll: true });
    }
    wasEditing.current = editing;
  }, [editing]);

  return (
    <div
      data-rail-item={item.id}
      className={ROW_ITEM}
      onContextMenu={(event: MouseEvent) => {
        // The field keeps the native menu (cut, copy, paste).
        if (!editing) {
          event.preventDefault();
          // The menu belongs to the row the keyboard now stands on, as for a focused row.
          hit.current?.focus({ preventScroll: true });
          setMenuOpen(true);
        }
      }}
    >
      {editing && rename !== undefined ? (
        <div className={cn(ROW_LAYOUT, "bg-(--tab-active-bg)", ROW_SELECTED_FRAME)}>
          <RowLogo entry={entry} />
          <ProjectRailRenameField
            initial={entry.kind === "agent" ? (entry.tabName ?? "") : ""}
            placeholder={entry.kind === "agent" ? (entry.taskLabel ?? entry.label) : item.title}
            onCommit={(name) => {
              setEditing(false);
              rename(name);
            }}
            onCancel={() => setEditing(false)}
          />
        </div>
      ) : (
        <>
          {/* raw-control: a whole-row click target; no Button variant spans a two-line row */}
          <button
            ref={hit}
            type="button"
            data-rail-row={item.id}
            tabIndex={tabStop ? 0 : -1}
            aria-current={focused ? "true" : undefined}
            onClick={onSelect}
            onDblClick={rename === undefined ? undefined : () => setEditing(true)}
            onKeyDown={(event: KeyboardEvent) => {
              if (event.key === "F2" && rename !== undefined) {
                event.preventDefault();
                setEditing(true);
              }
            }}
            className={cn(
              ROW_LAYOUT,
              stateClasses(focused),
              focused && ROW_SELECTED_FRAME,
              item.status === "needs-input" && !focused && STATE_NEEDS_YOU,
            )}
          >
            <RowLogo entry={entry} />
            <span className={ROW_MAIN}>
              <span
                data-rail-title
                className={cn(
                  ROW_TITLE,
                  // Grey, so the workspace name above stays the one white line (owner, 2026-11-07);
                  // an archived row steps one fainter to stay apart.
                  archived ? "text-(--text-faint)" : "text-(--text-muted)",
                  loud && "font-semibold",
                )}
              >
                {item.title}
              </span>
              <span data-rail-meta className={cn(ROW_META, META_INK[item.status])}>
                {projectName === undefined ? null : (
                  <span className="min-w-0 shrink truncate">{projectName}</span>
                )}
                <DeckIcon
                  icon={item.checkout.labelled ? GitBranchIcon : Folder01Icon}
                  size={GLYPH_INLINE}
                  class="shrink-0"
                />
                <span className={cn("min-w-0 truncate", working && "rail-thinking")}>
                  {item.checkout.labelled ? item.branch : FOLDER_ONLY}
                </span>
                <SetupFailedMark path={item.checkout.path} />
                <span
                  className={cn(
                    "ml-auto flex shrink-0 items-center gap-1 text-(--text-faint)",
                    ROW_DATE,
                  )}
                >
                  {pinned ? <DeckIcon icon={Pin02Icon} size={GLYPH_INLINE} /> : null}
                  {working ? (
                    <span className="rail-dots" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                  ) : (
                    <StateAge changedAt={item.changedAt} />
                  )}
                </span>
              </span>
            </span>
            <span className="sr-only">
              {entry.kind === "agent" ? `${displayAgent(entry.agent)}, ` : "shell, "}
              {statusLabel(item)}
              {pinned ? ", pinned" : ""}
            </span>
          </button>
          <ProjectRailRowActions
            selected={focused}
            title={item.title}
            pinned={pinned}
            tabStop={tabStop}
            commands={commands}
            menuOpen={menuOpen}
            onMenuOpenChange={setMenuOpen}
            onRename={() => setEditing(true)}
          />
        </>
      )}
    </div>
  );
}
