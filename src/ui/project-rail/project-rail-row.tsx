import {
  AlertCircleIcon,
  CheckmarkCircle02Icon,
  ComputerTerminal01Icon,
  Folder01Icon,
  GitBranchIcon,
  Message01Icon,
  Pin02Icon,
} from "@hugeicons/core-free-icons";
import { useEffect, useRef, useState } from "preact/hooks";
import { cn } from "@/lib/cn";
import { AgentGlyph } from "../controls/agent-glyph";
import { DeckIcon, GLYPH_FEATURE, GLYPH_INLINE } from "../controls/deck-icon";
import { AgentStateMark } from "../blocks/agent-state-mark";
import { STATE_NEEDS_YOU, stateClasses } from "../blocks/recipe-classes";
import { displayAgent } from "../agent-rail-card-model";
import { formatShortAge } from "../agent-rail-model";
import type { RailItem } from "../rail-view-model";
import type { RowCommands } from "./project-rail-commands";
import { isRailItemFocused, rowStatusLine, statusLabel } from "./project-rail-model";
import { ProjectRailRenameField } from "./project-rail-rename-field";
import { ProjectRailRowActions } from "./project-rail-row-actions";
import { railNow } from "./project-rail-state";

/** The 12 glyph of a status line: the mock's message, alert and check-circle. */
const STATUS_ICON = {
  need: Message01Icon,
  fail: AlertCircleIcon,
  done: CheckmarkCircle02Icon,
} as const;

/** Time in the current state. Its own component so a clock tick wakes this text and no row. */
function StateAge({ changedAt }: { readonly changedAt: number }) {
  return <>{formatShortAge(changedAt, railNow.value)}</>;
}

/**
 * The two-line rail row (RCP-7, RCP-18): 44 high, the state mark leading in its 14 slot, the
 * agent's 28 logo box, then the title over the meta line. Shared with the remembered variant
 * (`remembered-row.tsx`), whose empty slot keeps the titles in line.
 */
export const ROW_LAYOUT =
  "flex h-(--row-44) w-full min-w-0 items-center gap-2 rounded-(--radius-control) px-(--space-pad-row) text-left";
/** A row under a linked worktree's label line: the mock's `.row-checkout`, 16 in from the edge. */
export const ROW_NESTED = "pl-(--space-16)";
/** The fixed end cell of a quiet row (RCP-18): the age sits in it, and nothing moves. */
export const ROW_END_CELL =
  "grid w-(--row-end-w) shrink-0 items-center justify-items-end text-xs leading-(--leading-meta) text-(--text-faint) tabular-nums";
/** The leading mark's 14 slot; it gives back 4 of the gap, as the mock's `.row-lead` does. */
export const ROW_LEAD = "-mr-1 flex size-(--mark-slot) shrink-0 items-center justify-center";
/** The agent's logo in a 28 box. */
export const ROW_LOGO = "flex size-(--icon-box-28) shrink-0 items-center justify-center";
/** The title over the meta line. */
export const ROW_MAIN = "flex min-w-0 flex-1 flex-col";
/** The 12px meta line under the title. */
export const ROW_META =
  "flex min-w-0 items-center gap-(--space-icon-label) text-xs leading-(--leading-meta) text-(--text-faint)";

export interface ProjectRailRowProps {
  readonly item: RailItem;
  /** The one row of the list Tab reaches; arrow keys move between the others. */
  readonly tabStop: boolean;
  readonly pinned: boolean;
  readonly commands: RowCommands;
  /**
   * A row of the Archived section: quiet like a remembered row (RCP-18). No state mark, no
   * needs-you tint, no fail ink, a dimmed logo, the project in place of the branch, and the age
   * in a fixed end cell.
   */
  readonly archived?: boolean;
  /** A row under a linked worktree's label line, indented like the label. */
  readonly nested?: boolean;
  /** Set when the list is not grouped by project, so the row names its own project (LAY-3). */
  readonly projectName?: string;
  readonly onSelect: () => void;
}

/**
 * Two lines (LAY-2, RCP-18): the state mark, the agent's logo, then the title over the branch
 * (and the project, in a flat list) and the time in state. A failed row's meta line reads in fail
 * ink, and a row that needs the user carries the needs-you tint and a 600 title (RCP-9). Hover or
 * focus adds pin, archive and the more menu over the trailing edge on an opaque ground (RCP-19);
 * the same menu opens on right-click. F2 or a double-click renames in place.
 */
export function ProjectRailRow({
  item,
  tabStop,
  pinned,
  commands,
  archived = false,
  nested = false,
  projectName,
  onSelect,
}: ProjectRailRowProps) {
  const focused = isRailItemFocused(item);
  const { entry } = item;
  const { rename } = commands;
  // A quiet (archived) row never asks; the tint gives way to the selected wash, the 600 title stays.
  const asking = item.status === "needs-input" && !archived;
  // The mock's status message under the title; a flat list keeps the branch line, which names the project.
  const status = archived || projectName !== undefined ? null : rowStatusLine(item);
  // A live row ends bare (the mock draws no age); a pinned one keeps its small mark.
  const pinMark = pinned ? (
    <DeckIcon icon={Pin02Icon} size={GLYPH_INLINE} class="ml-auto shrink-0" />
  ) : null;
  const needsYou = asking && !focused;
  const logo =
    entry.kind === "agent" ? (
      <AgentGlyph
        agent={entry.agent}
        // Opacity alone dims it: DL-1.3 bans `filter`.
        className={cn(
          "size-(--icon-16) shrink-0",
          archived && "opacity-(--state-disabled-opacity)",
        )}
      />
    ) : (
      <DeckIcon
        icon={ComputerTerminal01Icon}
        size={GLYPH_FEATURE}
        class={cn("shrink-0", archived && "opacity-(--state-disabled-opacity)")}
      />
    );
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
      className="group/item relative"
      onContextMenu={(event: MouseEvent) => {
        // The field keeps the native menu (cut, copy, paste).
        if (!editing) {
          event.preventDefault();
          setMenuOpen(true);
        }
      }}
    >
      {editing && rename !== undefined ? (
        <div className={cn(ROW_LAYOUT, nested && ROW_NESTED, "bg-(--tab-active-bg)")}>
          <span className={ROW_LEAD}>
            {archived ? null : <AgentStateMark status={item.status} confidence={item.confidence} />}
          </span>
          <span className={ROW_LOGO}>{logo}</span>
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
              nested && ROW_NESTED,
              stateClasses(focused),
              needsYou && STATE_NEEDS_YOU,
            )}
          >
            <span className={ROW_LEAD}>
              {archived ? null : (
                <AgentStateMark status={item.status} confidence={item.confidence} />
              )}
            </span>
            <span className={ROW_LOGO}>{logo}</span>
            <span className={ROW_MAIN}>
              <span
                className={cn(
                  "truncate text-sm leading-(--leading-body)",
                  archived ? "text-(--text-muted)" : "text-(--text-primary)",
                  asking && "font-semibold",
                )}
              >
                {item.title}
              </span>
              {archived ? (
                <span className={ROW_META}>
                  <DeckIcon icon={Folder01Icon} size={GLYPH_INLINE} class="shrink-0" />
                  <span className="min-w-0 truncate">{projectName ?? item.branch}</span>
                </span>
              ) : status !== null ? (
                <span className={cn(ROW_META, status.tone === "fail" && "text-(--ink-fail)")}>
                  <DeckIcon icon={STATUS_ICON[status.tone]} size={GLYPH_INLINE} class="shrink-0" />
                  <span className="min-w-0 truncate">{status.text}</span>
                  {pinMark}
                </span>
              ) : (
                <span className={cn(ROW_META, item.status === "failed" && "text-(--ink-fail)")}>
                  {projectName === undefined ? null : (
                    <span className="min-w-0 shrink truncate">{projectName}</span>
                  )}
                  <DeckIcon
                    icon={item.checkout.labelled ? GitBranchIcon : Folder01Icon}
                    size={GLYPH_INLINE}
                    class="shrink-0"
                  />
                  <span className="min-w-0 truncate">{item.branch}</span>
                  {pinMark}
                </span>
              )}
            </span>
            {archived ? (
              <span className={ROW_END_CELL}>
                <StateAge changedAt={item.changedAt} />
              </span>
            ) : null}
            <span className="sr-only">
              {entry.kind === "agent" ? `${displayAgent(entry.agent)}, ` : "shell, "}
              {statusLabel(item)}
              {pinned ? ", pinned" : ""}
            </span>
          </button>
          <ProjectRailRowActions
            selected={focused}
            needsYou={needsYou}
            beforeEndCell={archived}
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
