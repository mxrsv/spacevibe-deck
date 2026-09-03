import type { BoardProjectRow, BoardStatusFilter, BoardStatusRow } from "./agent-board-model";

/** STATUS then PROJECTS (spec §6, DL-34.8): two listboxes, totals not filtered. */
export interface AgentBoardNavProps {
  readonly status: readonly BoardStatusRow[];
  readonly projects: readonly BoardProjectRow[];
  readonly onStatusFilter: (filter: BoardStatusFilter) => void;
  readonly onProjectFilter: (key: string | null) => void;
}

export function AgentBoardNav({
  status,
  projects,
  onStatusFilter,
  onProjectFilter,
}: AgentBoardNavProps) {
  return (
    <nav class="agent-board__nav" aria-label="Agent Board filters">
      <div class="board-nav__group">
        <span class="board-label" id="board-nav-status">
          Status
        </span>
        <div role="listbox" aria-labelledby="board-nav-status">
          {status.map((row) => (
            <button
              key={row.filter}
              type="button"
              role="option"
              class="board-nav__row"
              aria-selected={row.active}
              onClick={() => onStatusFilter(row.filter)}
            >
              <span class="board-nav__label">{row.label}</span>
              <span class="board-nav__count">{row.count}</span>
            </button>
          ))}
        </div>
      </div>
      {projects.length > 0 && (
        <div class="board-nav__group">
          <span class="board-label" id="board-nav-projects">
            Projects
          </span>
          <div role="listbox" aria-labelledby="board-nav-projects">
            {projects.map((row) => (
              <button
                key={row.key}
                type="button"
                role="option"
                class="board-nav__row"
                aria-selected={row.active}
                title={row.label}
                onClick={() => onProjectFilter(row.active ? null : row.key)}
              >
                <span class="board-nav__label">{row.label}</span>
                <span class="board-nav__count">{row.count}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}
