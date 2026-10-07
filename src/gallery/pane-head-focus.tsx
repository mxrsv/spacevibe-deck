import type { PaneAgent } from "../lib/process-info";
import { PaneAgentHeader } from "../terminal/pane-agent-header";
import type { PaneView } from "../terminal/tabs-store";
import { NOOP } from "./chrome-fixtures";

/**
 * The focused pane's header (owner, 2026-10-03, from a screenshot of the real
 * app: the pane that holds the keyboard has the same header as its
 * neighbours, while the rail already marks that agent's row). The shipped
 * `PaneAgentHeader` inside the shipped `.pane` / `.pane-slot` markup, three
 * panes stacked, the first one focused. The production hook is the
 * `is-active` class `layout-engine.ts` puts on the focused `.pane-slot` when
 * a tab holds more than one pane, so every candidate in `gallery.css` selects
 * on that same class and could move into `pane-agent-header.css` unchanged.
 */

interface HeadPane {
  readonly paneId: number;
  readonly agent: PaneAgent;
  readonly message: string;
  readonly focused: boolean;
  readonly lines: readonly string[];
}

const HEAD_PANES: readonly HeadPane[] = [
  {
    paneId: 1,
    agent: "claude",
    message: "Moved the retry loop into fetch-retry.ts and updated both callers",
    focused: true,
    lines: ["⏺ Refactored the API client.", "  • Added api-client.test.ts", "> "],
  },
  {
    paneId: 2,
    agent: "codex",
    message: "Reading the rail tests before changing the focus row",
    focused: false,
    lines: ["• Searching src/ui for asr-card__row", "• 14 matches in 3 files", "> "],
  },
  {
    paneId: 3,
    agent: "claude",
    message: "Waiting for your answer on the migration order",
    focused: false,
    lines: ["⏺ Two orders work: A or B.", "  Which do you want first?", "> "],
  },
];

const HEADER_INPUT = { send: async () => true, focus: NOOP };

const HEAD_MARKS: readonly {
  readonly id: string;
  readonly title: string;
  readonly note: string;
}[] = [
  {
    id: "now",
    title: "Before — no mark",
    note: "what shipped until 2026-10-03. The focused pane's header is the same surface and the same ink as every other, so the only cue is the cursor in the terminal body.",
  },
  {
    id: "lift",
    title: "A — the header lifts a step",
    note: "the focused header sits on the selection plane (`--tab-active-bg`) with a semibold message. Neutral, no new colour, and one step above the others: DL-3.3's background ladder, not a signifier of its own.",
  },
  {
    id: "invert",
    title: "B — the header inverts, like the rail row",
    note: "the same fill and ink as the rail's focused agent row (DL-27.22), so the row in the sidebar and the header it points at are one mark in two places. The loudest option, and a light slab across the top of a dark terminal.",
  },
  {
    id: "edge",
    title: "C — an accent edge under the header",
    note: "a 2px `--accent` line along the header's bottom edge, nothing else changes. DL-3.1 reserves accent for active, and this is the only place it would sit on a pane. Reverses DL-18.11's ban on a pane focus effect, which this candidate does literally.",
  },
  {
    id: "recede",
    title: "D — the others step back",
    note: "the focused header is untouched; every other header's logo, message and Effort control drop to 55%. Focus is carried by what recedes. Dims a message that can be an attention cue, so it needs a look beside an `asked` agent.",
  },
  {
    id: "frame",
    title: "F — the card's edge takes the rail's fill",
    note: "the focused pane's 1px card border takes the colour of the rail's inverted row (DL-27.22), so the whole pane is outlined in the mark its sidebar row wears; header and terminal are untouched. A thin carrier: it marks the card rather than the header, and on a dense stage a 1px line is found by its length, not its weight. Amends DL-18.12, whose `--seam-split` edge is the same on every pane.",
  },
  {
    id: "sheet",
    title: "G — F, and the header joins its terminal (shipped 2026-10-03)",
    note: "F's edge, and the focused header drops its lid: it takes the pane's `--bg` and loses its seam, so header and terminal read as one framed sheet while every other pane keeps a header on chrome. On dark the joined header goes darker rather than lighter, so the frame does most of the work there, and it holds only while xterm's theme background equals `--bg`. Amends DL-18.12 and DL-32.7's header surface (DL-3.3's step is removed on the focused pane).",
  },
  {
    id: "tile",
    title: "H — the logo on an inverted tile",
    note: "the logo sits on a 24px tile of the rail row's inverted fill at `--radius-tight`, drawn inside the existing gap so nothing moves: the rail's mark at the size of an icon, with no slab across the terminal. Small, so it is found by scanning the left edge of each header, and Claude's orange mark on the grey tile reads a little like an app icon on dark. Extends DL-27.22's scoped exception to DL-21.1 to a second surface.",
  },
  {
    id: "ring",
    title: "I — the card's edge in the focus colour",
    note: "F's geometry in `--accent`, the colour DL-21.3 gives keyboard focus everywhere else, so the pane says where the keys go in the app's focus language. It does not echo the rail row, which is neutral, and it is the one hue on the stage. Amends DL-18.12; DL-3.1 allows accent as an active marker, as C does.",
  },
];

function paneView(pane: HeadPane): PaneView {
  return {
    paneId: pane.paneId,
    agent: pane.agent,
    attention: "none",
    phase: "idle",
    hasRun: true,
    changedAt: 0,
    sessionId: null,
    startedAt: 0,
  };
}

function HeadStage({ mark }: { readonly mark: string }) {
  return (
    <div class="gx-headfocus" data-head-mark={mark}>
      {HEAD_PANES.map((pane) => (
        <div key={pane.paneId} class={`pane-slot${pane.focused ? " is-active" : ""}`}>
          <div class="pane pane--agent-header">
            <div class="pane__bar">
              <div class="pane-agent-header-host">
                <PaneAgentHeader
                  pane={paneView(pane)}
                  message={pane.message}
                  input={HEADER_INPUT}
                />
              </div>
            </div>
            <pre class="gx-headfocus__term">{pane.lines.join("\n")}</pre>
          </div>
        </div>
      ))}
    </div>
  );
}

export function paneHeadFocusSpecimen() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "24px" }}>
      {HEAD_MARKS.map((mark) => (
        <div key={mark.id} style={{ display: "grid", gap: "8px", width: "520px" }}>
          <p style={{ margin: 0, color: "var(--gx-bright)" }}>{mark.title}</p>
          <p style={{ margin: 0, color: "var(--gx-dim)", fontSize: "11px", lineHeight: 1.45 }}>
            {mark.note}
          </p>
          <HeadStage mark={mark.id} />
        </div>
      ))}
    </div>
  );
}
