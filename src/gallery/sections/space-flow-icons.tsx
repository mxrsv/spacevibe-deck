import { AppWindow, PlusCircle, SquareHalf, StackPlus, type Icon } from "@phosphor-icons/react";
import { AgentGlyph } from "../../ui/controls/agent-glyph";
import { CHROME_ICON, DeckIcon } from "../../ui/controls/deck-icon";
import { Specimen } from "../specimen";
import { Column, Pair } from "./before-after-2026-09-23-frame";

/**
 * Icons for the launch card's two buttons, registered 2026-10-03. `Split`
 * keeps `SquareHalf`, the glyph the owner chose for the same action on
 * 2026-08-30 (`ACTION_GLYPHS.split` in `worktree-card-menus.tsx`), so the card
 * and the card menu say one thing. Only `New space` has candidates. The
 * buttons are drawn with the shipping `agent-launch-page__*` classes; the
 * shipping cards print text alone, so these are gallery markup, not the
 * component.
 */

interface IconChoice {
  readonly name: string;
  readonly note: string;
  readonly icon: Icon | null;
}

/** The owner's pick for `New space` (2026-10-03). */
const CHOSEN = "PlusCircle";

const CHOICES: readonly IconChoice[] = [
  { name: "Today", note: "Text only.", icon: null },
  {
    name: "AppWindow",
    note: "A window: the nearest picture of a tab of its own. Also the glyph most apps give a new window.",
    icon: AppWindow,
  },
  {
    name: "PlusCircle",
    note: "A dot with a plus: echoes the strip's round marks, and says 'add'. Says nothing about what is added.",
    icon: PlusCircle,
  },
  {
    name: "StackPlus",
    note: "A stack with a plus: reads as 'another layer', which is close to how a space sits beside the others.",
    icon: StackPlus,
  },
];

function Buttons({ icon }: { readonly icon: Icon | null }) {
  return (
    <div class="agent-launch-page__choices">
      <button type="button" tabIndex={-1}>
        {icon !== null && <DeckIcon icon={SquareHalf} size={CHROME_ICON} />}
        Split
      </button>
      <button type="button" tabIndex={-1}>
        {icon !== null && <DeckIcon icon={icon} size={CHROME_ICON} />}
        New space
      </button>
    </div>
  );
}

function Option({ choice }: { readonly choice: IconChoice }) {
  return (
    <div class="sfl-iconopt" data-chosen={choice.name === CHOSEN ? "true" : undefined}>
      <p class="sfl-iconopt__name">
        {choice.name}
        {choice.name === CHOSEN && <span class="sfl-iconopt__chosen">chosen</span>}
      </p>
      <div class="sfl-compact--A sfl-icons">
        <article class="agent-launch-page__card">
          <AgentGlyph agent="claude" className="agent-launch-page__logo" />
          <strong>Claude Code</strong>
          <Buttons icon={choice.icon} />
        </article>
      </div>
      <div class="sfl-zoom sfl-icons" aria-hidden="true">
        <div class="agent-launch-page__card">
          <Buttons icon={choice.icon} />
        </div>
      </div>
      <p class="sfl-iconopt__note">{choice.note}</p>
    </div>
  );
}

export function IconSpecimen() {
  return (
    <Specimen
      name="7 · Icons on Split and New space"
      note="Phosphor only (DL-14.1), 13px, regular weight. The stack under each card is the same two buttons magnified ×2."
    >
      <Pair>
        <Column
          wide
          side="after"
          title="Chosen 2026-10-03: SquareHalf for Split, PlusCircle for New space"
          note="Today's card is the first column. `SquareHalf` is already the Split glyph in the card menu, so the card and the menu agree. Applied 2026-10-03 in `agent-launch-cards.tsx`. The first column is the old text-only card; the other candidates stay as the record."
        >
          <div class="sfl-iconrow">
            {CHOICES.map((choice) => (
              <Option key={choice.name} choice={choice} />
            ))}
          </div>
        </Column>
      </Pair>
    </Specimen>
  );
}
