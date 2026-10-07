import { AgentLaunchCards } from "../../launcher/agent-launch-cards";
import type { AgentOption } from "../../lib/agent-catalog";
import { SectionHead, Specimen } from "../specimen";
import { Column, Pair } from "./before-after-2026-09-23-frame";
import {
  FlowShelf,
  FlowStrip,
  NAMES_AUTO,
  NAMES_TODAY,
} from "./space-flow-strip";
import { IconSpecimen } from "./space-flow-icons";
import { LaunchOptionsSpecimen } from "./space-flow-launch-options";
import "./space-flow.css";

/**
 * Space-workflow before / after, registered 2026-10-03. Six proposals from the
 * review of "two kinds of workspace": what ships today beside the candidate.
 * `before` columns use the shipping strip, shelf and launch cards; an `after`
 * is the same markup with the proposal applied, and its note says which parts
 * are only drawn. Nothing here ships; each note names the file a chosen
 * candidate would change.
 */

const noop = (): void => undefined;

const AGENTS: readonly AgentOption[] = [
  { id: "claude", label: "Claude Code", detail: "/usr/local/bin/claude", missing: false },
  { id: "codex", label: "Codex", detail: "/usr/local/bin/codex", missing: false },
  { id: "opencode", label: "OpenCode", detail: "/usr/local/bin/opencode", missing: false },
];

/** The three installed agents plus one whose binary is gone, as the real launcher shows. */
const COMPACT_AGENTS: readonly AgentOption[] = [
  ...AGENTS,
  { id: "agy", label: "Antigravity", detail: "agy", missing: true },
];

/** The shipping grid (four columns) under a variant class; `plain` is today's. */
function CompactCards({ variant }: { variant: "plain" | "A" | "B" }) {
  return (
    <div class={`sfl-compact sfl-compact--${variant}`}>
      <AgentLaunchCards
        agents={COMPACT_AGENTS}
        pending={false}
        onRun={noop}
        onRunInNewSpace={noop}
      />
    </div>
  );
}

function Cards({ lastUsed, tips = false }: { lastUsed?: "split" | "new-space"; tips?: boolean }) {
  return (
    <div class={`sfl-cards${tips ? " sfl-tips" : ""}`} data-last={lastUsed}>
      <AgentLaunchCards agents={AGENTS} pending={false} onRun={noop} onRunInNewSpace={noop} />
    </div>
  );
}

function Grouping() {
  return (
    <Specimen
      name="1 · Group by project, in capsules"
      note="One capsule per sidebar project; a worktree sits with its repo. Strip, shelf and sidebar share one grouping key."
    >
      <Pair>
        <Column
          side="before"
          title="Grouped by path, a 10px gap"
          note="The worktree `scroll fix` splits off from its repo, and nothing says which dots share a folder."
        >
          <FlowStrip currentKey={2} group="path" />
          <FlowShelf group="path" currentKey={2} />
        </Column>
        <Column
          side="after"
          title="One capsule per project cluster"
          note="Capsule = sidebar cluster; outlined while it holds the current space. Needs `space-model.ts` to carry the rail's `orderKey`; the shelf's `byWorkspace` switches to it too."
        >
          <FlowStrip currentKey={2} group="cluster" capsule />
          <FlowShelf group="cluster" currentKey={2} />
        </Column>
      </Pair>
    </Specimen>
  );
}

function AutoName() {
  return (
    <Specimen
      name="2 · A new space names itself"
      note="`New space` today yields `spacevibe-deck 2`, a name that says nothing."
    >
      <Pair>
        <Column
          side="before"
          title="Folder and index"
          note="Space 2 and the second academy space are indistinguishable until the user renames them."
        >
          <FlowStrip currentKey={2} group="cluster" capsule names={NAMES_TODAY} />
          <FlowStrip currentKey={6} group="cluster" capsule names={NAMES_TODAY} />
        </Column>
        <Column
          side="after"
          title="Folder · agent"
          note="Named at creation from the folder and the agent that launched it; any name the user types wins. Touches `tab-manager.ts` (`launchAgentAtTarget`) and the default in `space-model.ts`."
        >
          <FlowStrip currentKey={2} group="cluster" capsule names={NAMES_AUTO} />
          <FlowStrip currentKey={6} group="cluster" capsule names={NAMES_AUTO} />
        </Column>
      </Pair>
    </Specimen>
  );
}

function SplitOrNew() {
  return (
    <Specimen
      name="3 · Split or New space, explained"
      note="The shipping cards (commit f11d896) offer two buttons and no hint what each does."
    >
      <Pair>
        <Column
          side="before"
          title="Two buttons, no explanation"
          note="`Split` is the first button whatever the user did last time."
        >
          <Cards />
        </Column>
        <Column
          side="after"
          title="Tooltips, and the last choice leads"
          note="Gallery drawing over the real cards. Each button explains itself on hover or focus; two are pinned open here (Split on Claude Code, New space on OpenCode) so you can read them. The emphasis follows the user's previous choice (here `New space`). Changes `agent-launch-cards.tsx`, `agent-launch-page.tsx` and the page store; the real tooltip would be a DL-13.7 popover."
        >
          <Cards lastUsed="new-space" tips />
        </Column>
      </Pair>
    </Specimen>
  );
}

function CompactSize() {
  return (
    <Specimen
      name="6 · Smaller agent cards"
      note="Applied 2026-10-03: A (Tile) ships, with the chosen icons. The before column now draws the shipped component, so it matches A; the old 146px card exists only in git history."
    >
      <Pair>
        <Column
          wide
          side="before"
          title="Shipped now (A): 20px logo, tile"
          note="Real component under the shipped CSS. Before this change each card was about 146px tall."
        >
          <CompactCards variant="plain" />
        </Column>
        <Column
          wide
          side="after"
          title="A · Tile: logo beside the name"
          note="Same four-column grid, about half the height (73px). The logo drops to 20px and sits on the name's line; the buttons stay under it."
        >
          <CompactCards variant="A" />
        </Column>
        <Column
          wide
          side="after"
          title="B · Row: one line per agent"
          note="A list: logo, name, then the two buttons on one line, 34px a row. Four rows come to about 150px, no shorter than today's single grid row, and every new agent adds a row."
        >
          <CompactCards variant="B" />
        </Column>
      </Pair>
    </Specimen>
  );
}

function EdgeMarker() {
  return (
    <Specimen
      name="4 · A hidden space that needs you"
      note="Narrow window: the strip scrolls and the failed academy space is out of sight."
    >
      <Pair>
        <Column
          side="before"
          title="Nothing at the edge"
          note="The red dot is scrolled away; the strip reads as all quiet."
        >
          <FlowStrip currentKey={1} group="cluster" capsule narrow />
        </Column>
        <Column
          side="after"
          title="A red mark on the edge"
          note="Drawn only: a fade and a dot on the side the row can still scroll, in the colour of the worst hidden state (DL-3.2). `space-bar.tsx` would compute it from the row's scroll position."
        >
          <FlowStrip currentKey={1} group="cluster" capsule narrow edge="failed" />
        </Column>
      </Pair>
    </Specimen>
  );
}

function Shortcuts() {
  return (
    <Specimen
      name="5 · ⌘1–9 counts groups, not dots"
      note="Behaviour, not a component: the digits under the marks are the number ⌘ would reach, drawn to show the question rather than a finished design."
    >
      <Pair>
        <Column
          side="before"
          title="One number per dot"
          note="Six dots use ⌘1–6; with several folders open, ⌘9 runs out quickly."
        >
          <FlowStrip currentKey={1} group="cluster" capsule numerals="dots" />
        </Column>
        <Column
          side="after"
          title="One number per group; again to step inside"
          note="⌘1 jumps to the first project, a second ⌘1 steps through its spaces. Changes the shortcut users know — needs the owner's word. `tab-manager.ts` (`selectStripSlot`) and the menu registry."
        >
          <FlowStrip currentKey={1} group="cluster" capsule numerals="groups" />
        </Column>
      </Pair>
    </Specimen>
  );
}

export function SpaceFlowBeforeAfterSection() {
  return (
    <>
      <SectionHead
        title="Space workflow · before / after"
        blurb="Eight proposals for the strip, shelf and launch cards. Left is what ships, right is the candidate. The worktree `scroll fix` belongs to spacevibe-deck here, so you can see a project cluster across two paths."
      />
      <Grouping />
      <AutoName />
      <SplitOrNew />
      <CompactSize />
      <IconSpecimen />
      <LaunchOptionsSpecimen />
      <EdgeMarker />
      <Shortcuts />
    </>
  );
}
