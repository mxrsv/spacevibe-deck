import { currentLimitWindows, type AgentLimitsSnapshot } from "../../lib/agent-limits";
import type { UsageAgent } from "../../lib/usage-snapshot";
import { cn } from "@/lib/cn";
import { UsageRing } from "../blocks/usage-ring";
import { AgentGlyph } from "../controls/agent-glyph";
import { readAgentLimit } from "../usage/agent-usage-summary";
import { LOW_ALLOWANCE_PERCENT, WARM_ALLOWANCE_PERCENT } from "../usage/remaining-allowance";
import { USAGE_AGENT_LABEL } from "../usage/usage-format";
import { remainingPercent, resetsLabel, windowName } from "./dock-usage-model";
import { DOCK_CARD } from "./dock-view-parts";

export interface DockUsageCardsProps {
  readonly agents: readonly UsageAgent[];
  readonly limits: AgentLimitsSnapshot;
  readonly nowMs: number;
  /** One agent's `tokens · cost` for the repository today, as the facts print them. */
  figuresOf(agent: UsageAgent): string;
}

type MeterTone = "ok" | "warn" | "fail";

/** The same thresholds as the rail ring and the Usage page: low turns red, warm turns amber. */
function toneOf(remaining: number): MeterTone {
  if (remaining <= LOW_ALLOWANCE_PERCENT) {
    return "fail";
  }
  return remaining <= WARM_ALLOWANCE_PERCENT ? "warn" : "ok";
}

const FILL: Readonly<Record<MeterTone, string>> = {
  ok: "bg-(--text-primary)",
  warn: "bg-(--status-unread)",
  fail: "bg-(--status-failed)",
};

/** A 4 high bar of what is left; the figure beside it says the same, so the bar is `meter` only. */
function Meter({ remaining, label }: { readonly remaining: number; readonly label: string }) {
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={remaining}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1 overflow-hidden rounded-(--radius-flat) bg-(--hair)"
    >
      <div
        className={cn("h-full rounded-(--radius-flat)", FILL[toneOf(remaining)])}
        style={{ width: `${remaining}%` }}
      />
    </div>
  );
}

function AgentCard({
  agent,
  limits,
  nowMs,
  figures,
}: {
  readonly agent: UsageAgent;
  readonly limits: AgentLimitsSnapshot;
  readonly nowMs: number;
  readonly figures: string;
}) {
  const label = USAGE_AGENT_LABEL[agent];
  const { remaining, detail } = readAgentLimit(agent, limits, nowMs);
  const windows = [
    ...currentLimitWindows(
      limits.find((row) => row.agent === agent),
      nowMs,
    ),
  ].sort((a, b) => a.durationMinutes - b.durationMinutes);
  return (
    <section
      aria-label={label}
      className={cn(DOCK_CARD, "flex flex-col gap-(--space-group-sm) p-3")}
    >
      <div className="flex items-center gap-(--space-in-lg)">
        <UsageRing remaining={remaining} className="size-7">
          <AgentGlyph agent={agent} className="size-3.5" />
        </UsageRing>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{label}</span>
        <span className="shrink-0 text-xs leading-(--leading-meta) tabular-nums text-(--text-faint)">
          {figures}
        </span>
      </div>
      {windows.length === 0 ? (
        <span className="truncate text-xs leading-(--leading-meta) text-(--text-faint)">
          {detail}
        </span>
      ) : (
        windows.map((window) => {
          const left = remainingPercent(window.usedPercent);
          const name = windowName(window.durationMinutes);
          return (
            <div key={window.durationMinutes} className="flex flex-col gap-1">
              <div className="grid grid-cols-[var(--control-h-32)_minmax(0,1fr)_var(--control-h-40)] items-center gap-(--space-in-lg) text-xs leading-(--leading-meta) text-(--text-faint)">
                <span>{name}</span>
                <Meter remaining={left} label={`${label} ${name} remaining`} />
                <span className="text-right tabular-nums">{left}%</span>
              </div>
              <span className="truncate text-xs leading-(--leading-meta) text-(--text-faint)">
                {resetsLabel(window.resetsAtMs, nowMs)}
              </span>
            </div>
          );
        })
      )}
    </section>
  );
}

/**
 * The scanned agents as cards under the facts (MPR-5, `dock.js:169-181`): a ring around the logo,
 * today's tokens and cost in this repository, and one meter per limit window with what is left
 * and when it resets. The percentages are remaining, as the rail's rings are (DL-33.1), so a
 * meter that is nearly empty is the one that turns red; the mock draws used.
 */
export function DockUsageCards({ agents, limits, nowMs, figuresOf }: DockUsageCardsProps) {
  return (
    <>
      {agents.map((agent) => (
        <AgentCard
          key={agent}
          agent={agent}
          limits={limits}
          nowMs={nowMs}
          figures={figuresOf(agent)}
        />
      ))}
    </>
  );
}
