import { effect } from "@preact/signals";
import { render } from "preact";
import { AgentGlyph } from "../ui/controls/agent-glyph";
import { tabViews, type PaneView } from "./tabs-store";
import { paneTails } from "./session-tail-store";
import { displayAgent, stateWord } from "../ui/agent-rail-card-model";
import { paneSignal } from "../ui/agent-rail-model";
import { AgentStateMark } from "../ui/blocks/agent-state-mark";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/controls/tooltip";
import { railStatus, type RailStatus } from "../ui/rail-view-model";

/** RCP-20: the DL-27.2 word a pane header's mark names in its tooltip; the header prints no word. */
const STATUS_WORD: Readonly<Record<RailStatus, string>> = {
  "needs-input": "Needs you",
  working: "Working",
  failed: "Failed",
  unread: "Finished",
  done: "Ready",
  idle: "Ready",
  ended: "Ended",
};

import { shellStageEnabled } from "../ui/shell-stage";
import { PaneQuickAgents } from "./pane-quick-agents";
import { PaneHeaderActionButtons } from "./pane-header-action-buttons";
import "./pane-agent-header.css";

interface PaneHeaderInput {
  send(data: string): Promise<boolean>;
  focus(): void;
}

export function PaneAgentHeader({
  pane,
  message,
  input,
  shell = false,
}: {
  pane: PaneView;
  message: string;
  input: PaneHeaderInput;
  /** A shell pane in a split tab: the header offers the quick agents instead of a message. */
  shell?: boolean;
}) {
  if (!pane.agent) {
    if (!shell) return null;
    return (
      <div class="pane-agent-header">
        <PaneQuickAgents paneId={pane.paneId} input={input} />
        <span class="pane-agent-header__message" />
        <PaneHeaderActionButtons paneId={pane.paneId} />
      </div>
    );
  }
  const name = displayAgent(pane.agent);
  const flush = shellStageEnabled();
  if (flush) {
    return <FlushIdentity pane={pane} agent={pane.agent} name={name} message={message} />;
  }
  return (
    <div class="pane-agent-header">
      <span class="pane-agent-header__identity" title={pane.agent}>
        <AgentGlyph agent={pane.agent} className="pane-agent-header__logo" />
      </span>
      <span class="pane-agent-header__message" title={message.trim() || name}>
        {message.trim() || name}
      </span>
      <PaneHeaderActionButtons paneId={pane.paneId} />
    </div>
  );
}

/**
 * The flush stage's header (LAY-5): logo, name and state mark, nothing else on the line. The
 * latest sentence rides a tooltip on the name; an agent that has said nothing shows its state
 * word there instead of the name twice. A tooltip reaches no screen reader and no keyboard, so
 * the state and the sentence also sit in the header as visually hidden text.
 */
function FlushIdentity({
  pane,
  agent,
  name,
  message,
}: {
  pane: PaneView;
  agent: NonNullable<PaneView["agent"]>;
  name: string;
  message: string;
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
      {/* No confidence is passed, so the mark is always at full ink: the tooltip and the rail's
          accessible names still carry how sure Deck is. The mark alone stands on the line (owner,
          2026-11-07): its word rides a tooltip, and the hidden line below says it to a screen
          reader with the sentence (RCP-20). */}
      <Tooltip>
        <TooltipTrigger render={<span class="pane-agent-header__status" aria-hidden="true" />}>
          <AgentStateMark status={status} surface="pane" />
        </TooltipTrigger>
        <TooltipContent side="bottom" align="start">
          {STATUS_WORD[status]}
        </TooltipContent>
      </Tooltip>
      <span class="pane-agent-header__message pane-agent-header__message--hidden">
        {sentence ? `${state}. ${sentence}` : state}
      </span>
      <PaneHeaderActionButtons paneId={pane.paneId} />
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
    element.classList.toggle("pane--agent-header", Boolean(pane?.agent) || shell);
    render(
      pane && (pane.agent || shell) ? (
        <PaneAgentHeader pane={pane} message={message} input={input} shell={shell} />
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
