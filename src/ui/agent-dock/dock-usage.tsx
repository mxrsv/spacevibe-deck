import {
  ArrowUpRight01Icon,
  ChartHistogramIcon,
  Coins01Icon,
  DollarCircleIcon,
  InformationCircleIcon,
  Timer01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { useEffect } from "preact/hooks";
import { formatUsd } from "../../lib/usage-pricing";
import { useAgentLimits } from "../usage/use-agent-limits";
import { tabViews } from "../../terminal/tabs-store";
import {
  startUsagePolling,
  stopUsagePolling,
  usageLoading,
  usageSnapshot,
  usageStale,
} from "../../usage/usage-store";
import { displayAgent } from "../agent-rail-card-model";
import { EmptyState } from "../blocks/empty-state";
import { DeckIcon, GLYPH_ROW, type DeckGlyph } from "../controls/deck-icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "../controls/tooltip";
import { railNow, runRailClock } from "../project-rail/project-rail-state";
import type { RailItem } from "../rail-view-model";
import { formatTokensCompact, USAGE_AGENT_ORDER } from "../usage/usage-format";
import { DockUsageCards } from "./dock-usage-cards";
import { repoUsageToday, runningFor, usageAgentOf, type RepoUsageToday } from "./dock-usage-model";
import {
  DockBand,
  DockBandButton,
  DockBandMeta,
  DockBandTitle,
  DockNotice,
  DOCK_CARD,
} from "./dock-view-parts";

const EM_DASH = "—";

export interface DockUsageProps {
  /** The focused agent's row, or null when none holds the keyboard. */
  readonly item: RailItem | null;
  /** The other agents of its space. */
  readonly space: readonly RailItem[];
  /** Opens the full usage page: `App` routes it through the `open-usage` action. */
  readonly onOpenDetails: () => void;
}

/**
 * One figure on a card: its glyph and value to the eye, its name to assistive technology and to
 * the tooltip (the label is not repeated on screen).
 */
function Fact({
  label,
  value,
  icon,
}: {
  readonly label: string;
  readonly value: string;
  readonly icon: DeckGlyph;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <div
            className={`${DOCK_CARD} flex min-w-0 items-center gap-(--space-icon-label) p-(--space-pad-row)`}
          />
        }
      >
        <dt className="sr-only">{label}</dt>
        <DeckIcon icon={icon} size={GLYPH_ROW} class="text-(--text-muted)" />
        <dd className="min-w-0 truncate text-sm font-semibold tabular-nums text-(--text-primary)">
          {value}
        </dd>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

const tokensOf = (usage: RepoUsageToday | null): string =>
  usage === null ? EM_DASH : formatTokensCompact(usage.tokens);
const costOf = (usage: RepoUsageToday | null): string =>
  usage === null || usage.costUsd === null ? EM_DASH : formatUsd(usage.costUsd);

/** The repository's own folder name, for the note: the usage is that repository's, not a session's. */
function repoName(path: string): string {
  const parts = path.split(/[\\/]+/).filter((part) => part !== "");
  return parts[parts.length - 1]?.replace(/\.git$/, "") || path;
}

/** When the focused pane's agent started, from the tab views, or null when it did not say. */
function startedAtOf(item: RailItem): number | null {
  const { entry } = item;
  if (entry.kind !== "agent") {
    return null;
  }
  const pane = tabViews.value[entry.tabIndex]?.panes?.find((view) => view.paneId === entry.paneId);
  return pane?.startedAt ?? null;
}

/** Loading: the tiles the facts and an agent card will fill, as grey blocks (static, DL-1.2). */
function UsageTiles() {
  const block = "h-(--leading-body) rounded-(--radius-tight) bg-(--hair)";
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-(--space-pad-row)">
      <span className="sr-only">Reading this machine's usage…</span>
      <div className="grid grid-cols-2 gap-(--space-pad-row)">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className={`${DOCK_CARD} p-3`}>
            <div className={block} />
          </div>
        ))}
      </div>
      <div className={`${DOCK_CARD} flex flex-col gap-(--space-group-sm) p-3`}>
        <div className={block} />
        <div className={block} />
      </div>
    </div>
  );
}

/**
 * The stacked dock's Usage section (LAY-6): the focused agent's repository today, in tokens and
 * estimated cost, the space's cost beside it when the space holds other agents, and how long the
 * agent has been running, then a card per scanned agent with what is left of its limits. The
 * figures are the repository's, for that agent and not one session: the scanner has no session
 * dimension, and reads Claude Code and Codex only, so any other agent has a dash and a line that
 * says why. The full page is one press away, from the band.
 */
export function DockUsage({ item, space, onOpenDetails }: DockUsageProps) {
  // Mounted only while unfolded, so a folded Usage polls nothing (the legacy tab's rule).
  useEffect(() => {
    startUsagePolling();
    return () => stopUsagePolling();
  }, []);
  useEffect(() => runRailClock(), []);
  const limits = useAgentLimits();

  const snapshot = usageSnapshot.value;
  const now = railNow.value;
  const agent = item !== null && item.entry.kind === "agent" ? item.entry.agent : null;
  const scanned = agent === null ? null : usageAgentOf(agent);
  const repo = item?.checkout.repositoryPath ?? null;

  const own =
    scanned === null || repo === null ? null : repoUsageToday(snapshot, repo, [scanned], now);
  const kinds = [item, ...space].flatMap((row) =>
    row !== null && row.entry.kind === "agent" ? [usageAgentOf(row.entry.agent)] : [],
  );
  const spaceKinds = [...new Set(kinds.filter((kind) => kind !== null))];
  const together = repo === null ? null : repoUsageToday(snapshot, repo, spaceKinds, now);
  const startedAt = item === null ? null : startedAtOf(item);
  // What the figures are the figures of: the info button's tooltip, not a paragraph under them.
  const scope =
    agent === null
      ? ""
      : scanned === null
        ? `Usage is read for Claude Code and Codex only, not ${displayAgent(agent)}.`
        : `Every ${displayAgent(agent)} session in ${repo === null ? "this folder" : repoName(repo)} today, not this one alone. Estimated at API prices.`;
  const figuresOf = (kind: (typeof USAGE_AGENT_ORDER)[number]): string => {
    const today = repo === null ? null : repoUsageToday(snapshot, repo, [kind], now);
    return `${tokensOf(today)} · ${costOf(today)}`;
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* RCP-7: the view's header band is 40; the scope rides on the info button. */}
      <DockBand>
        <DockBandTitle>Today</DockBandTitle>
        <DockBandMeta grow>{repo === null ? "" : repoName(repo)}</DockBandMeta>
        <DockBandButton
          label="What these figures cover"
          icon={InformationCircleIcon}
          tip={scope === "" ? undefined : scope}
          description={scope === "" ? undefined : scope}
        />
        <DockBandButton label="Usage details" icon={ArrowUpRight01Icon} onClick={onOpenDetails} />
      </DockBand>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {usageStale.value ? (
          <DockNotice tone="warn">Stale: showing the last good read.</DockNotice>
        ) : null}
        {agent === null ? (
          <EmptyState icon={ChartHistogramIcon}>Focus an agent to see its usage.</EmptyState>
        ) : snapshot === null && usageLoading.value ? (
          <div className="p-(--space-pad-row)">
            <UsageTiles />
          </div>
        ) : (
          <div className="flex flex-col gap-(--space-pad-row) p-(--space-pad-row)">
            <dl className="grid grid-cols-2 gap-(--space-pad-row)">
              <Fact label="Tokens today" value={tokensOf(own)} icon={Coins01Icon} />
              <Fact label="Cost today" value={costOf(own)} icon={DollarCircleIcon} />
              {space.length > 0 ? (
                <Fact label="Space cost today" value={costOf(together)} icon={UserGroupIcon} />
              ) : null}
              <Fact
                label="Running for"
                value={startedAt === null ? EM_DASH : runningFor(startedAt, now)}
                icon={Timer01Icon}
              />
            </dl>
            <DockUsageCards
              agents={USAGE_AGENT_ORDER}
              limits={limits.snapshot}
              nowMs={limits.nowMs}
              figuresOf={figuresOf}
            />
          </div>
        )}
      </div>
    </div>
  );
}
