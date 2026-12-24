import { Fragment } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { MENU_ROW_SIZE } from "../ui/blocks/recipe-classes";
import { AgentGlyph } from "../ui/controls/agent-glyph";
import { Button } from "../ui/controls/button";
import { DeckIcon, GLYPH_ROW } from "../ui/controls/deck-icon";
import { removalConfirm, type CleanupWorktree } from "./bar-cleanup";
import { BRANCH_GLYPH, WORKTREE_GLYPH } from "./bar-glyphs";
import { groupLabels, type BarRow } from "./bar-results";
import { confirmDetail, removalBlockReason, type BarWorktreeRemoval } from "./bar-worktree-removal";
import { CommandBarProjectLogo } from "./command-bar-project-logo";
import { BulkCleanupList, RowRemoveConfirm } from "./command-bar-row-confirm";
import { WorktreeStatusMarks } from "./command-bar-status-marks";

export const BAR_RESULTS_ID = "command-bar-results";
export const barRowId = (row: BarRow): string => `command-bar-result-${row.key}`;

function RowMark({ row }: { readonly row: BarRow }) {
  switch (row.kind) {
    case "agent":
      return (
        <AgentGlyph
          agent={row.id.startsWith("custom:") ? row.label : row.id}
          className="command-bar__hit-glyph"
        />
      );
    case "project":
      return <CommandBarProjectLogo path={row.path} />;
    case "branch":
      return <DeckIcon icon={BRANCH_GLYPH} size={GLYPH_ROW} />;
    default:
      return <DeckIcon icon={WORKTREE_GLYPH} size={GLYPH_ROW} />;
  }
}

/** What the rows need to offer removal (LW-6). */
export interface BarResultsRemoval {
  readonly state: BarWorktreeRemoval;
  readonly defaultBranch: string;
  /** The checkout the bar is aimed at: it cannot be removed from here. */
  readonly activePath: string | null;
  /** Display names of the worktrees by path, for the bulk list. */
  readonly names: Readonly<Record<string, string>>;
}

type WorktreeRow = Extract<BarRow, { kind: "worktree" }>;

export const cleanupOf = (row: WorktreeRow): CleanupWorktree => ({
  path: row.path,
  branch: row.branch,
  ...row.status,
});

export interface CommandBarResultsProps {
  readonly rows: readonly BarRow[];
  /** The highlighted row's index; null while nothing is. */
  readonly highlighted: number | null;
  readonly onHighlight: (index: number) => void;
  readonly onApply: (row: BarRow) => void;
  readonly removal?: BarResultsRemoval;
}

/** LW-3: the list under the bar. A press or Enter on a row only sets state (LW-4). */
export function CommandBarResults({
  rows,
  highlighted,
  onHighlight,
  onApply,
  removal,
}: CommandBarResultsProps) {
  const note = removal?.state.bulkNote ?? null;
  const list = useRef<HTMLDivElement>(null);
  // The list scrolls inside itself (LBX-9), so the highlight stays in view whatever moved it.
  useLayoutEffect(() => {
    list.current
      ?.querySelector<HTMLElement>("[data-highlighted]")
      ?.scrollIntoView?.({ block: "nearest" });
  }, [highlighted, rows.length]);
  if (rows.length === 0 && note === null) return null;
  const labels = groupLabels(rows);
  return (
    <div
      class="command-bar__hits"
      id={BAR_RESULTS_ID}
      role="listbox"
      aria-label="Results"
      ref={list}
    >
      {note === null ? null : (
        <p class="command-bar__hits-note command-bar__meta" role="status">
          {note}
        </p>
      )}
      {rows.map((row, at) => {
        const label = labels[at];
        // LBX-15: a merged list names its groups; the label is not an option of the listbox.
        const head =
          label === null ? null : (
            <div class="command-bar__group" role="presentation" aria-hidden="true">
              {label}
            </div>
          );
        return (
          <Fragment key={row.key}>
            {head}
            {renderRow(row, at)}
          </Fragment>
        );
      })}
    </div>
  );

  function renderRow(row: BarRow, at: number) {
    if (row.kind === "worktree" && removal?.state.confirming === row.path) {
      const target = cleanupOf(row);
      const confirm = removalConfirm(target);
      if (confirm !== null) {
        return (
          <RowRemoveConfirm
            key={row.key}
            name={row.label}
            confirm={confirm}
            detail={confirmDetail(target, removal.defaultBranch)}
            busy={removal.state.busy === row.path}
            onConfirm={removal.state.confirm}
            onCancel={removal.state.cancel}
          />
        );
      }
    }
    const message = row.kind === "worktree" ? removal?.state.messages[row.path] : undefined;
    const block =
      row.kind === "worktree" && removal !== undefined
        ? (removalBlockReason(cleanupOf(row), removal.activePath) ??
          (removal.state.frozen.has(row.path) ? "Check this worktree before removing it" : null))
        : null;
    return (
      <Fragment key={row.key}>
        <Button
          id={barRowId(row)}
          variant="ghost"
          size="sm"
          role="option"
          aria-selected={at === highlighted}
          tabIndex={-1}
          // DL-20.9: a floating list's row is the menu's row size.
          className={`command-bar__hit ${MENU_ROW_SIZE}`}
          data-kind={row.kind}
          data-highlighted={at === highlighted ? "" : undefined}
          onMouseMove={() => onHighlight(at)}
          onClick={() => onApply(row)}
          title={block ?? undefined}
          data-removable={row.kind === "worktree" ? (block === null ? "" : "no") : undefined}
        >
          <RowMark row={row} />
          <span class="command-bar__hit-name">{row.label}</span>
          {"detail" in row && row.detail ? (
            <span class="command-bar__hit-age command-bar__meta">{row.detail}</span>
          ) : null}
          {row.kind === "worktree" ? (
            <WorktreeStatusMarks
              status={row.status}
              defaultBranch={removal?.defaultBranch ?? "main"}
            />
          ) : null}
        </Button>
        {message === undefined ? null : (
          <p class="command-bar__row-note command-bar__meta" role="status">
            {message}
          </p>
        )}
        {row.kind === "cleanup" && removal?.state.bulkOpen === true ? (
          <BulkCleanupList
            names={row.paths.map(
              (path) => removal.names[path] ?? path.split("/").filter(Boolean).pop() ?? path,
            )}
            busy={removal.state.busy === "bulk"}
            onConfirm={removal.state.confirmBulk}
            onCancel={removal.state.dismiss}
          />
        ) : null}
      </Fragment>
    );
  }
}
