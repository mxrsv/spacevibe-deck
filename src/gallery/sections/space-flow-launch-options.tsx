import { useEffect, useState } from "preact/hooks";
import { ArrowRight, CaretDown, PlusCircle, SquareHalf, type Icon } from "@phosphor-icons/react";
import { AgentLaunchCards } from "../../launcher/agent-launch-cards";
import type { AgentOption } from "../../lib/agent-catalog";
import { AgentGlyph } from "../../ui/controls/agent-glyph";
import { CHROME_ICON, DeckIcon } from "../../ui/controls/deck-icon";
import { Specimen } from "../specimen";
import { Column, Pair } from "./before-after-2026-09-23-frame";
import "./space-flow-launch-options.css";

/**
 * Launch-card placement options, registered 2026-10-03. The card's two equal
 * buttons ask the same question N times — WHERE the agent goes — although the
 * answer belongs to the launch, not to the agent. Four ways to ask it once or
 * to stop asking, over the shipped card as the control. Gallery markup, with
 * local state only: nothing here reaches a tab. Constraint from DL-32.6
 * (2026-09-30): no state to set and none to remember, and Enter keeps
 * splitting; each note says how its candidate stands against that.
 */

const AGENTS = [
  { id: "claude", label: "Claude Code" },
  { id: "codex", label: "Codex" },
  { id: "opencode", label: "OpenCode" },
  { id: "agy", label: "Antigravity" },
  { id: "gemini", label: "Gemini CLI" },
] as const;

const OPTIONS: readonly AgentOption[] = AGENTS.map((agent) => ({
  ...agent,
  detail: agent.id,
  missing: false,
}));

type Place = "Split" | "New space";

const labelOf = (id: string): string => AGENTS.find((agent) => agent.id === id)?.label ?? id;

/** What the last press would have done, so a demo answers when you press it. */
function Outcome({ last }: { readonly last: string | null }) {
  return (
    <p class="sfo-outcome" data-empty={last === null ? "true" : undefined}>
      {last ?? "Press a card to see what it would open."}
    </p>
  );
}

function useOutcome() {
  const [last, setLast] = useState<string | null>(null);
  const pick = (id: string, place: Place): void => setLast(`${labelOf(id)} → ${place}`);
  return { last, pick };
}

function Logo({ id }: { readonly id: string }) {
  return <AgentGlyph agent={id} className="agent-launch-page__logo" />;
}

function Ico({ icon }: { readonly icon: Icon }) {
  return <DeckIcon icon={icon} size={CHROME_ICON} />;
}

/** Control: the shipped card, two buttons on every agent. */
function Today() {
  const { last, pick } = useOutcome();
  return (
    <div class="sfo sfo--today">
      <AgentLaunchCards
        agents={OPTIONS}
        pending={false}
        onRun={(id) => pick(id, "Split")}
        onRunInNewSpace={(id) => pick(id, "New space")}
      />
      <Outcome last={last} />
    </div>
  );
}

/** A: place it once, above the cards; every card is then a single press. */
function Switch() {
  const [place, setPlace] = useState<"split" | "space">("split");
  const { last, pick } = useOutcome();
  return (
    <div class="sfo">
      <div class="sfo-seg" role="radiogroup" aria-label="Where it opens">
        <button type="button" role="radio" aria-checked={place === "split"} onClick={() => setPlace("split")}>
          <Ico icon={SquareHalf} />
          Split
        </button>
        <button type="button" role="radio" aria-checked={place === "space"} onClick={() => setPlace("space")}>
          <Ico icon={PlusCircle} />
          New space
        </button>
      </div>
      <div class="sfo-grid">
        {AGENTS.map((agent) => (
          <button
            type="button"
            class="sfo-card"
            key={agent.id}
            onClick={() => pick(agent.id, place === "split" ? "Split" : "New space")}
          >
            <Logo id={agent.id} />
            <span class="sfo-card__name">{agent.label}</span>
            <Ico icon={place === "split" ? SquareHalf : PlusCircle} />
          </button>
        ))}
      </div>
      <Outcome last={last} />
    </div>
  );
}

/** B: one press per card; holding ⌥ turns the same press into New space. */
function Modifier() {
  const [alt, setAlt] = useState(false);
  const { last, pick } = useOutcome();
  useEffect(() => {
    const sync = (event: KeyboardEvent): void => setAlt(event.altKey);
    window.addEventListener("keydown", sync);
    window.addEventListener("keyup", sync);
    return () => {
      window.removeEventListener("keydown", sync);
      window.removeEventListener("keyup", sync);
    };
  }, []);
  return (
    <div class="sfo">
      <div class="sfo-grid">
        {AGENTS.map((agent) => (
          <button
            type="button"
            class="sfo-card"
            key={agent.id}
            onClick={(event) => pick(agent.id, event.altKey ? "New space" : "Split")}
          >
            <Logo id={agent.id} />
            <span class="sfo-card__name">{agent.label}</span>
            <Ico icon={alt ? PlusCircle : SquareHalf} />
          </button>
        ))}
      </div>
      <Outcome last={last} />
      <p class="sfo-hint">
        Click or Enter splits · hold <kbd>⌥</kbd> and the icon turns into New space (try it)
      </p>
    </div>
  );
}

/** C: a split button — Split on the face, the caret opens New space. */
function SplitButton() {
  const [open, setOpen] = useState<string | null>("claude");
  const { last, pick } = useOutcome();
  const choose = (id: string, place: Place): void => {
    pick(id, place);
    setOpen(null);
  };
  return (
    <div class="sfo">
      <div class="sfo-grid">
        {AGENTS.map((agent) => (
          <div class="sfo-card sfo-card--stack" key={agent.id}>
            <Logo id={agent.id} />
            <span class="sfo-card__name">{agent.label}</span>
            <div class="sfo-split">
              <button type="button" class="sfo-split__face" onClick={() => choose(agent.id, "Split")}>
                <Ico icon={SquareHalf} />
                Split
              </button>
              <button
                type="button"
                class="sfo-split__caret"
                aria-label="More ways to open"
                aria-expanded={open === agent.id}
                onClick={() => setOpen(open === agent.id ? null : agent.id)}
              >
                <Ico icon={CaretDown} />
              </button>
              {open === agent.id && (
                <div class="sfo-menu" role="menu">
                  <button type="button" role="menuitem" onClick={() => choose(agent.id, "Split")}>
                    <Ico icon={SquareHalf} />
                    Split into this tab
                  </button>
                  <button type="button" role="menuitem" onClick={() => choose(agent.id, "New space")}>
                    <Ico icon={PlusCircle} />
                    New space
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <Outcome last={last} />
    </div>
  );
}

/** D: the card is Split; a quiet icon beside it is New space. */
export function QuietAlternate() {
  const { last, pick } = useOutcome();
  return (
    <div class="sfo">
      <div class="sfo-grid">
        {AGENTS.map((agent, at) => (
          <div class="sfo-card sfo-card--pair" key={agent.id}>
            <button type="button" class="sfo-card__main" onClick={() => pick(agent.id, "Split")}>
              <Logo id={agent.id} />
              <span class="sfo-card__name">{agent.label}</span>
              <Ico icon={ArrowRight} />
            </button>
            <button
              type="button"
              class="sfo-card__alt"
              aria-label={`Run ${agent.label} in a new space`}
              data-tip="New space"
              onClick={() => pick(agent.id, "New space")}
              data-pinned={at === 1 ? "true" : undefined}
            >
              <Ico icon={PlusCircle} />
            </button>
          </div>
        ))}
      </div>
      <Outcome last={last} />
    </div>
  );
}

export function LaunchOptionsSpecimen() {
  return (
    <Specimen
      name="8 · Split or New space, asked once or not at all"
      note="Every option is live: press a card, a menu item or an icon and the line under the cards says what it would have opened. The question is where the agent opens, and the answer belongs to the launch, not to each agent."
    >
      <Pair>
        <Column
          wide
          side="before"
          title="Today: two buttons on every card"
          note="Ten buttons of equal weight for five agents; no default reads as the default."
        >
          <Today />
        </Column>
        <Column
          wide
          side="after"
          title="A · Choose where once, above the cards"
          note="One control, then every card is a single press. Each choice is two presses for New space. The control opens on Split every time, so nothing is remembered, but it is a state to set, which the 2026-09-30 decision avoided."
        >
          <Switch />
        </Column>
        <Column
          wide
          side="after"
          title="B · One press per card; ⌥ for New space"
          note="Cleanest: no extra control, and the icon shows what the press will do. Split and Enter are untouched. Cost: New space is hidden behind a modifier until the hint is read."
        >
          <Modifier />
        </Column>
        <Column
          wide
          side="after"
          title="C · Split button with a caret"
          note="Split is the face, New space is one menu away (the first menu is pinned open). Keeps one button per card, but New space costs two presses and a menu per card."
        >
          <SplitButton />
        </Column>
        <Column
          wide
          side="after"
          title="D · The card is the default; a quiet icon is the alternate"
          note="Each card is one press (Split) with a small New space icon beside it, tooltip on hover (Codex's is pinned). Both stay one press, no state, no modifier; the alternate stays visible but quiet."
        >
          <QuietAlternate />
        </Column>
      </Pair>
    </Specimen>
  );
}
