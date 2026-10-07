import type { ComponentChildren } from "preact";
import { SectionHead } from "../specimen";
import { FlowShelf, FlowStrip, NAMES_AUTO } from "./space-flow-strip";
import { QuietAlternate } from "./space-flow-launch-options";
import "./space-flow-recommended.css";

/**
 * The recommended set, registered 2026-10-03: one place showing each
 * proposal in the form this review recommends, so the owner can judge the
 * result as a whole instead of walking eight comparisons. Every demo is the
 * candidate itself; the before / after pairs stay in `space-flow` for the
 * comparison. Nothing here ships unless its status line says so.
 */

type Status = "shipped" | "needs approval" | "drawn only";

function Item({
  n,
  title,
  why,
  status,
  children,
}: {
  readonly n: number;
  readonly title: string;
  readonly why: string;
  readonly status: Status;
  readonly children: ComponentChildren;
}) {
  return (
    <article class="sfr-item">
      <header class="sfr-item__head">
        <span class="sfr-item__n">{n}</span>
        <h2>{title}</h2>
        <span class="sfr-item__status" data-status={status}>
          {status}
        </span>
      </header>
      <p class="sfr-item__why">{why}</p>
      <div class="sfr-item__demo">{children}</div>
    </article>
  );
}

export function SpaceFlowRecommendedSection() {
  return (
    <>
      <SectionHead
        title="Recommended · space workflow"
        blurb="The option this review recommends for each problem, together. Compare against the originals in `space workflow · before / after`."
      />
      <div class="sfr-zone">
        <p class="sfr-zone__badge">Recommended</p>
        <Item
          n={1}
          title="Capsule per project, one grouping key"
          why="Dots of one project sit in one capsule, in the sidebar's order; the worktree joins its repo. The shelf groups the same way."
          status="needs approval"
        >
          <FlowStrip currentKey={2} group="cluster" capsule />
          <FlowShelf group="cluster" currentKey={2} />
        </Item>
        <Item
          n={2}
          title="A new space names itself"
          why="Folder · agent at creation; a name the user types always wins."
          status="needs approval"
        >
          <FlowStrip currentKey={2} group="cluster" capsule names={NAMES_AUTO} />
          <FlowStrip currentKey={6} group="cluster" capsule names={NAMES_AUTO} />
        </Item>
        <Item
          n={3}
          title="A hidden space that needs you shows at the edge"
          why="When the strip scrolls, a fade and a dot on the edge say something out of sight needs you."
          status="drawn only"
        >
          <FlowStrip currentKey={1} group="cluster" capsule narrow edge="failed" />
        </Item>
        <Item
          n={4}
          title="Agent cards: tile, icons, the card is Split, the icon is New space"
          why="Tile size and the icons already ship (as two buttons); this replaces the two buttons with one press per card and a quiet alternate. Press to try."
          status="needs approval"
        >
          <QuietAlternate />
        </Item>
        <p class="sfr-left">
          Left out on purpose: ⌘1–9 counting groups (changes a shortcut users know) and "last
          choice leads" (contradicts DL-32.6's no-state rule). Split's tooltip is superseded by
          option 4's.
        </p>
      </div>
    </>
  );
}
