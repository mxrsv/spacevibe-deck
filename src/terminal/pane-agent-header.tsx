import { effect } from "@preact/signals";
import { render } from "preact";
import { AgentGlyph } from "../ui/controls/agent-glyph";
import { tabViews, type PaneView } from "./tabs-store";
import { paneTails } from "./session-tail-store";
import { displayAgent, sessionTitlesFor, stateWord } from "../ui/agent-rail-card-model";
import { sessionEntries } from "../sessions/sessions-store";
import { paneSignal } from "../ui/agent-rail-model";
import { AgentStateMark } from "../ui/blocks/agent-state-mark";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/controls/tooltip";
import { railStatus, type RailStatus } from "../ui/rail-view-model";

/** RCP-20: the DL-27.2 word a pane header prints beside its mark. */
const STATUS_WORD: Readonly<Record<RailStatus, string>> = {
  "needs-input": "Needs you",
  working: "Working",
  failed: "Failed",
  unread: "Finished",
  done: "Ready",
  idle: "Ready",
  ended: "Ended",
};

/** Which status ink the word reads in; the rest stay muted (RCP-10). */
const STATUS_TONE: Readonly<Partial<Record<RailStatus, "need" | "fail">>> = {
  "needs-input": "need",
  unread: "need",
  failed: "fail",
};
import { shellStageEnabled } from "../ui/shell-stage";
import { PaneMoreMenu } from "./pane-more-menu";
import { PaneQuickAgents } from "./pane-quick-agents";
import "./pane-agent-header.css";

interface PaneHeaderInput {
  send(data: string): Promise<boolean>;
  focus(): void;
}

/**
 * What the header prints between the agent's name and its state (MPR-4): the title the rail row
 * wears (`rail-view-model.ts`), so the two agree. A name the user gave the tab wins; else the
 * agent's own latest sentence; else the session's first prompt. Null when the app has none, so
 * the line carries nothing the name has not said.
 */
export function paneHeaderTitle(
  tabName: string | null,
  message: string,
  sessionTitle: string | null,
): string | null {
  const named = tabName?.trim();
  if (named) return named;
  return message.trim() || sessionTitle || null;
}

export function PaneAgentHeader({
  pane,
  message,
  input,
  title = null,
  shell = false,
}: {
  pane: PaneView;
  message: string;
  input: PaneHeaderInput;
  /** The title for the flush header (`paneHeaderTitle`); the shipped header prints the sentence. */
  title?: string | null;
  /** A shell pane in a split tab: the header offers the quick agents instead of a message. */
  shell?: boolean;
}) {
  if (!pane.agent) {
    if (!shell) return null;
    return (
      <div class="pane-agent-header">
        <PaneQuickAgents paneId={pane.paneId} input={input} />
        <span class="pane-agent-header__message" />
      </div>
    );
  }
  const name = displayAgent(pane.agent);
  const flush = shellStageEnabled();
  if (flush) {
    return (
      <FlushIdentity pane={pane} agent={pane.agent} name={name} message={message} title={title} />
    );
  }
  return (
    <div class="pane-agent-header">
      <span class="pane-agent-header__identity" title={pane.agent}>
        <AgentGlyph agent={pane.agent} className="pane-agent-header__logo" />
      </span>
      <span class="pane-agent-header__message" title={message.trim() || name}>
        {message.trim() || name}
      </span>
    </div>
  );
}

/**
 * The flush stage's header (LAY-5, MPR-4): logo, name, the title when the app has one, the state
 * as its mark and word, and one "more" button. The latest sentence also rides a tooltip on the
 * name, in full when the title is cut short; an agent that has said nothing shows its state word
 * there instead of the name twice. A tooltip reaches no screen reader and no keyboard, so the
 * state and the sentence also sit in the header as visually hidden text, and the visible title
 * is hidden from them rather than read twice.
 */
function FlushIdentity({
  pane,
  agent,
  name,
  message,
  title,
}: {
  pane: PaneView;
  agent: NonNullable<PaneView["agent"]>;
  name: string;
  message: string;
  title: string | null;
}) {
  const signal = paneSignal(pane);
  const state = stateWord({
    ...signal,
    detail: pane.detail ?? null,
    exitCode: pane.exitCode ?? null,
  });
  const sentence = message.trim();
  const tip = sentence || state;
  const status = railStatus({ state: signal.state, attention: pane.attention });
  return (
    <div class="pane-agent-header">
      <span class="pane-agent-header__identity">
        <AgentGlyph agent={agent} className="pane-agent-header__logo" />
      </span>
      <Tooltip>
        <TooltipTrigger render={<span class="pane-agent-header__name" />}>{name}</TooltipTrigger>
        <TooltipContent side="bottom" align="start">
          {tip}
        </TooltipContent>
      </Tooltip>
      <span class="pane-agent-header__title" aria-hidden="true">
        {title}
      </span>
      {/* Always solid: beside the name a hollow ring (the inferred look) reads as the letter "O".
          The tooltip and the rail still carry how sure Deck is. The word is for the eye; the
          hidden line below says it to a screen reader with the sentence (RCP-20). */}
      <span class="pane-agent-header__status" data-tone={STATUS_TONE[status]} aria-hidden="true">
        <AgentStateMark status={status} />
        {STATUS_WORD[status]}
      </span>
      <span class="pane-agent-header__message pane-agent-header__message--hidden">
        {sentence ? `${state}. ${sentence}` : state}
      </span>
      <PaneMoreMenu paneId={pane.paneId} />
    </div>
  );
}

/** Reuse the pane bar; legacy cwd nodes remain available to the drag ghost. */
export function mountPaneAgentHeader(
  id: number,
  element: HTMLElement,
  bar: HTMLElement,
  input: PaneHeaderInput,
): () => void {
  if ((globalThis as { __deckHost?: unknown }).__deckHost === undefined) return () => {};
  const host = document.createElement("div");
  host.className = "pane-agent-header-host";
  bar.append(host);
  const stop = effect(() => {
    const tab = tabViews.value.find((candidate) =>
      candidate.panes?.some((pane) => pane.paneId === id),
    );
    const pane = tab?.panes?.find((candidate) => candidate.paneId === id);
    // A lone shell keeps the bare terminal; the header arrives with the first split.
    const shell = !pane?.agent && (tab?.panes?.length ?? 0) >= 2;
    const message = paneTails.value.get(id) ?? "";
    // Only this tab's panes are searched for the session's first prompt.
    const sessionTitle =
      tab && pane?.agent ? (sessionTitlesFor([tab], sessionEntries.value).get(id) ?? null) : null;
    const title = paneHeaderTitle(tab?.name ?? null, message, sessionTitle);
    element.classList.toggle("pane--agent-header", Boolean(pane?.agent) || shell);
    render(
      pane && (pane.agent || shell) ? (
        <PaneAgentHeader pane={pane} message={message} input={input} title={title} shell={shell} />
      ) : null,
      host,
    );
  });
  return () => {
    stop();
    render(null, host);
    host.remove();
    element.classList.remove("pane--agent-header");
  };
}
