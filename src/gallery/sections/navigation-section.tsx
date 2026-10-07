import { useSignal } from "@preact/signals";
import { AgentUsageSummary } from "../../ui/usage/agent-usage-summary";
import { agentLimitsFixture } from "../chrome-fixtures";
import { agentStatusRailChromeSpecimen, agentStatusRailSpecimen } from "../agent-status-rail";
import {
  agentRailVariantsSpecimen,
  multiAgentGroupingSpecimen,
  paneTreeSpecimen,
  restingMarkVariantsSpecimen,
  statePaletteSpecimen,
} from "../agent-rail-variants";
import { railSimplicityLadderSpecimen, railStructureSpecimen } from "../rail-structure-variants";
import {
  railColorRuleSpecimen,
  railActiveWorkspaceSpecimen,
  railFocusMarkSpecimen,
  railWorktreeCardsSpecimen,
} from "../rail-worktree-cards";
import { paneHeadFocusSpecimen } from "../pane-head-focus";
import { SIDEBAR_WIDTH_MIN } from "../../settings/settings-schema";
import { SectionHead, Specimen } from "../specimen";

export function NavigationSection() {
  return (
    <>
      <SectionHead
        title="Navigation"
        blurb="The shipped AgentRail rendered from seeded stores: one cluster per project in open order (DL-27.9), each checkout grouped under its own worktree card since 2026-08-26 (DL-27.23/DL-27.24, amended) — a checkout is a boxed, expandable card whose agent rows are every pane running in it, flattened across whichever tabs hold them. There is no tab tier and no per-agent chip any more, and DL-27.19's neutral frame around a multi-agent tab is deleted along with the tab row it used to wrap. The retired pane-tree markup stays only as a historical comparison below; the constant that used to gate it (PANE_TREE_HIDDEN) no longer exists in the source."
      />
      <Specimen
        name="Agent status rail"
        note="project → worktree → agent, all three on one 31px left edge (DL-27.23); a group is a label with one launcher and no caret (DL-27.24). One static dot shape: red fails · yellow needs your eyes · neutral means working; done and idle paint no mark. Rows never dim by state."
        surface="none"
      >
        {agentStatusRailSpecimen()}
      </Specimen>
      <Specimen
        name="Worktree card"
        note="the shipped WorktreeCard in isolation, at rail width: closed and open side by side. ai-terminal's five panes are fed by three different tabs, flattened onto one card — the card's load-bearing claim, invisible in a fixture where every card's panes come from a single tab."
        surface="none"
      >
        {railWorktreeCardsSpecimen()}
      </Specimen>
      <Specimen
        name="Worktree card · the colour rule"
        note="the one value the card sheet still leaves open (design §13, Task 10's gate): which hue --asr-card-busy takes. A is the shipped default; B and C restate that one custom property under a gallery-only override."
        surface="none"
      >
        {railColorRuleSpecimen()}
      </Specimen>
      <Specimen
        name="Worktree card · the focused agent row"
        note="which agent holds the keyboard (DL-27.22), drawn nine ways after the owner asked for it louder (2026-08-26, again 2026-10-03). G, the inverted row, was picked and ships; the other eight are a historical comparison. The busy rim no longer exists in production, so no column draws it. Each column is one override of --asr-card-focus-bg / -ink; the focused row is deliberately a WORKING row."
        surface="none"
      >
        {railFocusMarkSpecimen()}
      </Specimen>
      <Specimen
        name="Worktree card · the active workspace"
        note="three open checkouts on the rail, one focused, drawn nine ways after the owner reported on 2026-10-03 that the focused card reads the same as its neighbours. H, the head that inverts, was picked and ships (DL-27.25 amended); Before is what shipped until then, and the other columns are a historical comparison, each one override in gallery.css."
        surface="none"
      >
        {railActiveWorkspaceSpecimen()}
      </Specimen>
      <Specimen
        name="Pane header · the focused agent"
        note="the pane the rail row points at, three panes stacked and the first one focused, nine ways after the owner reported on 2026-10-03 that the focused pane's header looks like every other. G, the header that joins its terminal, was picked and ships (DL-18.11, DL-18.12 and DL-32.7 amended); the other columns are a historical comparison, each one override in gallery.css on `.pane-slot.is-active`."
        surface="none"
      >
        {paneHeadFocusSpecimen()}
      </Specimen>
      <Specimen
        name="Row-structure candidates"
        note="historical comparison only — A records the retired two-line shape; B–D are unselected proposals and none is the shipping rail"
        surface="none"
      >
        {agentRailVariantsSpecimen()}
      </Specimen>
      <Specimen
        name="Resting mark candidates"
        note="historical comparison only — every candidate is retired; done and idle now paint no mark"
        surface="none"
      >
        {restingMarkVariantsSpecimen()}
      </Specimen>
      <Specimen
        name="State palette · current vocabulary"
        note="five semantic states remain, but only failed · asked · working paint the shared dot; title and accessible text retain all five words"
        surface="none"
      >
        {statePaletteSpecimen()}
      </Specimen>
      <Specimen
        name="Pane tree · parked proposal"
        note="not current: the worktree card renders multi-agent panes as flat rows with no tree at all, and the PANE_TREE_HIDDEN constant that used to gate this direction is gone from the source; this retained specimen shows the elbow-tree direction only, as a historical comparison"
        surface="none"
      >
        {paneTreeSpecimen()}
      </Specimen>
      <Specimen
        name="Multi-agent grouping · candidates"
        note="B3 shipped on 2026-08-20 as DL-27.19 — the neutral frame — and was retired 2026-08-26 when the worktree card replaced the tab tier; the card's own box now says what the frame said. A is the flat rail it replaced; B1/B2 are the hairline rule and the wash it was judged against; B4 is the same frame in the tab's own dot colour, turned down because the status dot owns red and yellow; C is the parked elbow tree. Two multi-agent tabs sit back to back on purpose — that pair is what a grouping mark has to survive."
        surface="none"
      >
        {multiAgentGroupingSpecimen()}
      </Specimen>
      <Specimen
        name="Rail simplicity ladder · candidates"
        note="three amounts of the same information, same fixture, same width. L1 removes ink (no sentence, no age); L2 removes rows (one per tab, agents as glyphs badged only when loud); L3 is the floor (name and mark). L0 is the shipped rail mounted above. Stopping at L1 means the problem was text density; stopping at L2 means it was row count."
        surface="none"
      >
        {railSimplicityLadderSpecimen()}
      </Specimen>
      <Specimen
        name="Rail structure · candidates"
        note="the unit itself changes: M1/M2 draw each tab as a small split map with one region per pane, at 275px and at the 200px sidebar floor; P makes the project the row and names the agent that wants you. Proposals from the 2026-08-19 review — none is selected, and the map has no DL rule yet."
        surface="none"
      >
        {railStructureSpecimen()}
      </Specimen>
      <Specimen
        name="Agent usage · normal sidebar"
        note="Compact agent badges with illustrative remaining allowance. The gallery never reads your account."
        surface="none"
        tall
      >
        {agentStatusRailChromeSpecimen()}
      </Specimen>
      <Specimen
        name="Agent usage · compact sidebar"
        note="The same badge row at the persisted sidebar floor."
        surface="none"
        tall
      >
        <div style={{ height: "100%", "--sidebar-w": `${SIDEBAR_WIDTH_MIN}px` }}>
          {agentStatusRailChromeSpecimen()}
        </div>
      </Specimen>
    </>
  );
}

const NORMAL_SIDEBAR_WIDTH = 275;

/** The same compact limit badges used in the app. */
function AgentUsageDemo({ width }: { readonly width: number }) {
  const result = useSignal("Illustrative remaining allowance. Hover a logo for reset details.");
  return (
    <div style={{ width, maxWidth: "100%" }}>
      <div style={{ background: "var(--sidebar-bg)", padding: "8px" }}>
        <AgentUsageSummary
          snapshot={agentLimitsFixture()}
          onOpenUsage={() => {
            result.value = "In Deck, this opens the Usage tab with detailed statistics.";
          }}
        />
      </div>
      <p role="status" style={{ color: "var(--text-muted)", minHeight: "3em" }}>
        {result}
      </p>
    </div>
  );
}

export function AgentUsageSection() {
  return (
    <>
      <SectionHead
        title="Agent usage"
        blurb="Sidebar preview · one compact badge per agent. Only logos and remaining allowance; figures are illustrative. Hover for reset details."
      />
      <Specimen
        name="Normal sidebar · 275px"
        note="The production component. Select a badge to open usage details."
        surface="none"
      >
        <AgentUsageDemo width={NORMAL_SIDEBAR_WIDTH} />
      </Specimen>
      <Specimen
        name="Compact sidebar · 200px"
        note="The badges share one row and scroll horizontally when needed. Use the theme picker to compare Light and Dark."
        surface="none"
      >
        <AgentUsageDemo width={SIDEBAR_WIDTH_MIN} />
      </Specimen>
    </>
  );
}
