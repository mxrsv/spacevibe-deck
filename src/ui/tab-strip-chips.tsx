/** The strip's tabs as data: the terminal tabs of the scope in the rail's order, then the stage's
 * surfaces in the strip's merged order (DL-35.3). The shipped strip, the flush stage's tab bar and
 * its breadcrumb all read this one model, so they can never disagree about which tab is "the third
 * one". Async actions resolve targets by identity; display positions never replace the indexes
 * owned by TabManager/files. */
import type { ComponentChildren } from "preact";
import {
  ComputerTerminal01Icon,
  DashboardSquare01Icon,
  GlobeIcon,
} from "@hugeicons/core-free-icons";
import { activeTabIndex, tabViews } from "../terminal/tabs-store";
import type { SignalConfidence } from "../terminal/agent-attention";
import { UNSEQUENCED } from "../lib/open-sequence";
import { mergeStripOrder, stripPreferences } from "../lib/strip-order";
import { AgentGlyph } from "./controls/agent-glyph";
import { DeckIcon, GLYPH_ROW } from "./controls/deck-icon";
import { browserState, browserSurfaceActive } from "../browser/browser-store";
import { agentBoardSurfaceActive } from "./agent-board-store";
import { stageSurfaceDescriptors } from "./stage-surface-strip";
import { repositoryScans } from "../repositories/repositories-store";
import { activeRepositoryTabIndexes } from "../repositories/repository-model";
import { paneTails } from "../terminal/session-tail-store";
import { tabTail, tabVoice } from "./agent-rail-model";
import { sessionTitlesFor } from "./agent-rail-card-model";
import { railStatus, type RailStatus } from "./rail-view-model";
import { sessionEntries } from "../sessions/sessions-store";
import { buildSpaces, type Space } from "./spaces/space-model";
import { currentSpaceLayout } from "./spaces/space-order";
import type { TabStripProps } from "./tab-strip";

export interface Chip {
  readonly key: string;
  readonly openedAt: number;
  readonly label: string;
  readonly closeLabel: string;
  readonly kind: "terminal" | "file" | "browser" | "agent-board";
  readonly active: boolean;
  /** The chip's leading glyph; `logoClass` is the class an agent's logo wears in this surface. */
  readonly glyph: (logoClass: string) => ComponentChildren;
  readonly dirty?: boolean;
  readonly preview?: boolean;
  readonly terminalKey?: number;
  /** A terminal tab's state, read from the pane its rail row speaks for (DL-27.3). */
  readonly status?: RailStatus;
  readonly confidence?: SignalConfidence;
  readonly workspace?: string;
  readonly path?: string;
  readonly select: () => void;
  readonly close: () => void | Promise<void>;
}

export interface StripModel {
  /** Every terminal chip first, in the rail's order, then the surface chips in the strip's order. */
  readonly chips: readonly Chip[];
  /** The scope's spaces in the same order: what the breadcrumb and the marks read. */
  readonly spaces: readonly Space[];
}

function terminalChips(props: TabStripProps, surfaceActive: boolean): readonly Chip[] {
  const tabs = tabViews.value;
  const active = activeTabIndex.value;
  const indexes = props.scopeToActiveRepository
    ? activeRepositoryTabIndexes(tabs, active, repositoryScans.value)
    : tabs.map((_, index) => index);
  return indexes.flatMap((index) => {
    const tab = tabs[index];
    if (!tab) return [];
    const tail = tabTail(tab, paneTails.value);
    const agent = tab.agents.find((item) => item === tab.process) ?? tab.agents[0];
    const voice = tabVoice(tab);
    return [
      {
        key: `tab-${tab.key}`,
        openedAt: tab.openedAt ?? UNSEQUENCED,
        label: tab.name ?? (tail || tab.process || "shell"),
        closeLabel: "Close tab",
        kind: "terminal" as const,
        terminalKey: tab.key,
        status: voice === null ? ("idle" as const) : railStatus(voice),
        confidence: voice?.confidence,
        active: index === active && !surfaceActive,
        glyph: (logoClass: string) =>
          agent ? (
            <AgentGlyph agent={agent} className={logoClass} />
          ) : (
            <DeckIcon icon={ComputerTerminal01Icon} size={GLYPH_ROW} />
          ),
        select: () => {
          if (
            index !== active ||
            surfaceActive ||
            props.fileController.activeIndex() >= 0 ||
            props.transientPageOpen
          )
            props.onSelectTab(index);
        },
        close: () => {
          const current = tabViews.value.findIndex((item) => item.key === tab.key);
          if (current >= 0) return props.onCloseTab(current);
        },
      },
    ];
  });
}

function surfaceChips(props: TabStripProps): readonly Chip[] {
  return stageSurfaceDescriptors().flatMap((surface): Chip[] => {
    const browser = surface.kind === "browser";
    return [
      {
        key: `${surface.kind}-${surface.openedAt}`,
        openedAt: surface.openedAt,
        label: browser ? browserState.value.title || browserState.value.url || "Browser" : "Agents",
        closeLabel: browser ? "Close the browser tab" : "Close the agent board tab",
        kind: surface.kind,
        active: browser ? browserSurfaceActive.value : agentBoardSurfaceActive.value,
        glyph: () => (
          <DeckIcon icon={browser ? GlobeIcon : DashboardSquare01Icon} size={GLYPH_ROW} />
        ),
        select: () => {
          if (
            props.transientPageOpen ||
            (browser ? !browserSurfaceActive.value : !agentBoardSurfaceActive.value)
          ) {
            (browser ? props.onSelectBrowser : props.onSelectAgentBoard)();
          }
        },
        close: browser ? props.onCloseBrowser : props.onCloseAgentBoard,
      },
    ];
  });
}

export function stripModel(props: TabStripProps): StripModel {
  const surfaceActive = browserSurfaceActive.value || agentBoardSurfaceActive.value;
  const terminals = terminalChips(props, surfaceActive);
  const surfaces = surfaceChips(props);
  const preferences = stripPreferences.value;
  // DL-35.3: every terminal tab first, in the RAIL's order (owner, 2026-09-29 — a tab sits where
  // its row sits in the sidebar and never moves because something else opened), then the browser
  // and the board in the strip's merged order, so a pinned or dragged surface keeps its place among
  // surfaces. `TabManager.stripSlots` reads the same `currentSpaceLayout`, so ⌘1–9 counts what is
  // drawn.
  const merged = mergeStripOrder(terminals, surfaces, preferences).map(
    (slot) => (slot.kind === "tab" ? terminals : surfaces)[slot.index]!,
  );
  const layout = currentSpaceLayout();
  const rank = new Map<number, number>(
    layout.order.flatMap((index, position) => {
      const key = tabViews.value[index]?.key;
      return key === undefined ? [] : [[key, position] as const];
    }),
  );
  const railRank = (chip: Chip): number =>
    rank.get(chip.terminalKey ?? -1) ?? Number.MAX_SAFE_INTEGER;
  const chips = [
    ...[...merged.filter((chip) => chip.kind === "terminal")].sort(
      (left, right) => railRank(left) - railRank(right),
    ),
    ...merged.filter((chip) => chip.kind !== "terminal"),
  ];
  const spaces = buildSpaces({
    tabs: tabViews.value,
    order: chips.flatMap((chip) =>
      chip.kind === "terminal"
        ? [tabViews.value.findIndex((tab) => tab.key === chip.terminalKey)]
        : [],
    ),
    activeIndex: activeTabIndex.value,
    scans: repositoryScans.value,
    groups: layout.groups,
    // The breadcrumb's session crumb reads the rail's first prompts (DL-27.28).
    titles: sessionTitlesFor(tabViews.value, sessionEntries.value),
  });
  return { chips, spaces };
}
