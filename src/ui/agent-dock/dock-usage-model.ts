/**
 * What the dock's Usage section can say, from the usage snapshot as it stands. Pure.
 *
 * The scanner keys usage by agent, model and repository and has no session or pane dimension
 * (`UsageBucket`), and it reads Claude Code and Codex transcripts only (`UsageAgent`). So the
 * figures are the repository's, for the agents a row names: two agents of one kind in a repository
 * share them, and an agent the scanner does not read has none. Anything finer is a scanner change.
 */
import { limitWindowLabel } from "../../lib/agent-limits";
import { agentTotals } from "../../lib/usage-aggregate";
import { totalTokens, type UsageAgent, type UsageSnapshot } from "../../lib/usage-snapshot";
import { startOfLocalDay } from "../usage/usage-ranges";

/** The scanner's agent behind a pane's agent, or null for one it does not read. */
export function usageAgentOf(agent: string): UsageAgent | null {
  return agent === "claude" || agent === "codex" ? agent : null;
}

export interface RepoUsageToday {
  readonly tokens: number;
  /** The priced part; null when something was used and none of it has a price. */
  readonly costUsd: number | null;
}

/**
 * Today's tokens and estimated cost in `repo`, by `agents`: null when there is nothing to say,
 * which is no snapshot yet, no agent the scanner reads, or no readable source for them (a
 * missing or unreadable transcript folder is not "zero tokens").
 */
export function repoUsageToday(
  snapshot: UsageSnapshot | null,
  repo: string,
  agents: readonly UsageAgent[],
  nowMs: number,
): RepoUsageToday | null {
  if (snapshot === null) {
    return null;
  }
  const readable = agents.filter(
    (agent) => snapshot.sources.find((source) => source.agent === agent)?.state === "ok",
  );
  if (readable.length === 0) {
    return null;
  }
  const buckets = snapshot.buckets.filter(
    (bucket) => bucket.repo === repo && readable.includes(bucket.agent),
  );
  const totals = agentTotals(buckets, startOfLocalDay(nowMs));
  let tokens = 0;
  let costUsd: number | null = totals.length === 0 ? 0 : null;
  for (const total of totals) {
    tokens += totalTokens(total.counters);
    if (total.costUsd !== null) {
      costUsd = (costUsd ?? 0) + total.costUsd;
    }
  }
  return { tokens, costUsd };
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** How long a pane's agent has been running: `under a minute`, `42m`, `3h 5m`, `2d`. */
export function runningFor(startedAt: number, nowMs: number): string {
  const age = Math.max(0, nowMs - startedAt);
  if (age < MINUTE) {
    return "under a minute";
  }
  if (age < HOUR) {
    return `${Math.floor(age / MINUTE)}m`;
  }
  if (age < DAY) {
    return `${Math.floor(age / HOUR)}h ${Math.floor((age % HOUR) / MINUTE)}m`;
  }
  return `${Math.floor(age / DAY)}d`;
}

const FIVE_HOUR_MINUTES = 300;
const WEEK_MINUTES = 10_080;

/** A limit window's short name: `5h`, `Week`, or its length (`1d`, `90m`) for any other. */
export function windowName(durationMinutes: number): string {
  if (durationMinutes === FIVE_HOUR_MINUTES) {
    return "5h";
  }
  if (durationMinutes === WEEK_MINUTES) {
    return "Week";
  }
  return limitWindowLabel(durationMinutes);
}

/** What is left of a window, 0 to 100: the source reports usage and every figure shown is remaining. */
export function remainingPercent(usedPercent: number): number {
  return Math.min(100, Math.max(0, Math.floor(100 - usedPercent)));
}

const TIME_PARTS: Intl.DateTimeFormatOptions = {
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
};

/**
 * When a window resets, short enough for a card's last line: `resets in 2h 10m` within the day,
 * `resets Mon 09:00` beyond it (the local weekday and clock).
 */
export function resetsLabel(resetsAtMs: number, nowMs: number): string {
  const minutes = Math.max(1, Math.ceil((resetsAtMs - nowMs) / MINUTE));
  if (minutes < 24 * 60) {
    const hours = Math.floor(minutes / 60);
    return hours === 0 ? `resets in ${minutes}m` : `resets in ${hours}h ${minutes % 60}m`;
  }
  const parts = new Map(
    new Intl.DateTimeFormat("en-US", TIME_PARTS)
      .formatToParts(new Date(resetsAtMs))
      .map((part) => [part.type, part.value]),
  );
  return `resets ${parts.get("weekday")} ${parts.get("hour")}:${parts.get("minute")}`;
}
