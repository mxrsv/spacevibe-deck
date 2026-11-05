import { Clock01Icon, Refresh01Icon } from "@hugeicons/core-free-icons";
import { useEffect } from "preact/hooks";
import { SESSION_AGENT_LABELS, type SessionEntry } from "../../lib/session-history";
import { getDesktopEnvironment } from "../../lib/platform";
import { tildify } from "../../lib/process-info";
import { filterSessions } from "../../sessions/session-filters";
import {
  deadProjects,
  refreshSessions,
  sessionEntries,
  sessionsLoading,
  sessionsLoadState,
} from "../../sessions/sessions-store";
import { formatShortAge } from "../agent-rail-model";
import { EmptyState } from "../blocks/empty-state";
import { stateClasses } from "../blocks/recipe-classes";
import type { RailItem } from "../rail-view-model";
import { usageAgentOf } from "./dock-usage-model";
import {
  DockBand,
  DockBandButton,
  DockBandMeta,
  DockBandTitle,
  DockNotice,
  DockNoticeRetry,
  DockLoading,
} from "./dock-view-parts";

export interface DockHistoryProps {
  /** The focused agent's row, or null when none holds the keyboard. */
  readonly item: RailItem | null;
  /** The focused pane's working directory: sessions are matched on it exactly. */
  readonly cwd: string | null;
  /** Resumes a past session: `App`'s `resumeSessionEntry`, the path the legacy History tab uses. */
  onResume(entry: SessionEntry): void;
}

const NAME = "History";
/** RCP-7, RCP-9: a 32 one-line row; keyboard focus paints as hover, no ring (CMP-11). */
const ROW = `flex h-(--row-32) w-full items-center gap-(--space-in-lg) px-(--space-pad-row) rounded-(--radius-control) text-left text-sm text-(--text-primary) aria-disabled:opacity-(--state-disabled-opacity) ${stateClasses(false)}`;

function rescan(): void {
  void refreshSessions();
}

/** The view with nothing to list yet: the band names the view, and one line says why. */
function Bare({ children }: { children: string }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <DockBand>
        <DockBandTitle grow>{NAME}</DockBandTitle>
        <DockBandButton label="Rescan sessions" icon={Refresh01Icon} onClick={rescan} />
      </DockBand>
      <EmptyState icon={Clock01Icon}>{children}</EmptyState>
    </div>
  );
}

/**
 * The stacked dock's History section (LAY-6): the past sessions of the focused agent in the folder
 * its pane stands in, newest first, from the same list the legacy History tab reads. Only Claude
 * Code and Codex record sessions. A row resumes that session.
 */
export function DockHistory({ item, cwd, onResume }: DockHistoryProps) {
  // Scan on open, as the legacy tab does: a history list does not move while you look at it.
  useEffect(() => {
    void refreshSessions();
  }, []);
  const agent = item !== null && item.entry.kind === "agent" ? item.entry.agent : null;
  const recorded = agent === null ? null : usageAgentOf(agent);
  if (agent === null) {
    return <Bare>Focus an agent to see its history.</Bare>;
  }
  if (recorded === null) {
    return <Bare>Sessions are recorded for Claude Code and Codex only.</Bare>;
  }
  if (cwd === null) {
    return <Bare>This pane's folder is not known yet.</Bare>;
  }
  const { homeDir } = getDesktopEnvironment();
  const label = SESSION_AGENT_LABELS[recorded];
  const rows = filterSessions(sessionEntries.value, { agent: recorded, project: cwd });
  const gone = deadProjects.value.has(cwd);
  const state = sessionsLoadState.value;
  const reading = sessionsLoading.value && rows.length === 0;
  return (
    <div aria-busy={state.status === "loading"} className="flex h-full min-h-0 flex-col">
      <DockBand>
        <DockBandTitle>{label}</DockBandTitle>
        <DockBandMeta grow>
          {reading || state.status === "error" ? "" : String(rows.length)}
        </DockBandMeta>
        <DockBandButton label="Rescan sessions" icon={Refresh01Icon} onClick={rescan} />
      </DockBand>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {state.status === "error" ? (
          <DockNotice tone="fail" action={<DockNoticeRetry onRetry={rescan} />}>
            {state.message}
          </DockNotice>
        ) : null}
        {reading ? <DockLoading label="Reading this machine's recorded sessions…" /> : null}
        {gone ? (
          <DockNotice tone="warn">This folder is gone, so its sessions cannot resume.</DockNotice>
        ) : null}
        {rows.length === 0 && state.status === "ready" && !gone && !reading ? (
          <EmptyState icon={Clock01Icon}>
            {`No ${label} sessions in ${homeDir === "" ? cwd : tildify(cwd, homeDir)}.`}
          </EmptyState>
        ) : null}
        {rows.length > 0 ? (
          <ul
            className="flex flex-col gap-(--space-list) p-(--space-pad-row)"
            aria-label={`Past ${label} sessions`}
          >
            {rows.map((entry) => {
              const name = entry.title ?? entry.sessionId;
              return (
                <li key={entry.sessionId}>
                  {/* raw-control: a whole-row press target; no Button variant spans a 32 row */}
                  <button
                    type="button"
                    aria-label={`Resume ${name}`}
                    aria-disabled={gone ? "true" : undefined}
                    className={ROW}
                    onClick={() => {
                      if (!gone) {
                        onResume(entry);
                      }
                    }}
                  >
                    <span className="min-w-0 flex-1 truncate">{name}</span>
                    <span className="shrink-0 text-xs leading-(--leading-meta) tabular-nums text-(--text-faint)">
                      {formatShortAge(entry.lastActivityMs, Date.now())}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
