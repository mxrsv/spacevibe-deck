import { Download04Icon } from "@hugeicons/core-free-icons";
import type { AgentOption } from "../lib/agent-catalog";
import { AgentGlyph } from "../ui/controls/agent-glyph";
import { Button } from "../ui/controls/button";
import { DeckIcon, GLYPH_INLINE } from "../ui/controls/deck-icon";
import { Kbd } from "../ui/controls/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/controls/tooltip";
import { useAgentInstallPress } from "./agent-install-control";

/** What the trailing ⇧ means (P6): the key alone is drawn, the sentence lives here. */
export const PICK_HINT = "Hold Shift and click to pick more than one agent";

function TileGlyph({ agent }: { readonly agent: AgentOption }) {
  return (
    <AgentGlyph
      agent={agent.id.startsWith("custom:") ? agent.label : agent.id}
      className="command-bar__glyph"
    />
  );
}

interface AgentTileProps {
  readonly agent: AgentOption;
  readonly on: boolean;
  readonly disabled: boolean;
  /** The exact command a press of this agent types now. */
  readonly command: string | null;
  readonly onPress: (additive: boolean) => void;
}

/** A 36 tile, icon-only and dimmed until picked; a picked tile carries its name (RCP-3). */
export function AgentTile({ agent, on, disabled, command, onPress }: AgentTileProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size="lg"
            variant="ghost"
            className="command-bar__chip"
            aria-pressed={on}
            aria-label={agent.label}
            disabled={disabled}
            onClick={(event: MouseEvent) => onPress(event.shiftKey)}
          />
        }
      >
        <TileGlyph agent={agent} />
        <span class="command-bar__chip-name" aria-hidden={on ? undefined : "true"}>
          {agent.label}
        </span>
      </TooltipTrigger>
      <TooltipContent>
        <code class="command-bar__command">{command ?? agent.label}</code>
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * An agent Deck did not find stays in the row as a dimmed 36 tile with a download mark, and
 * pressing it installs (P2): the command in a terminal, or the agent's page when Deck has no
 * verified command. With nothing to offer (no host, not probed yet) it is a disabled tile. It
 * never joins the pick, and it takes no room beyond its own 36, so the row does not wrap.
 */
export function MissingAgentTile({
  agent,
  disabled,
}: {
  readonly agent: AgentOption;
  readonly disabled: boolean;
}) {
  const { offer, busy, press } = useAgentInstallPress(agent.id);
  const offered = offer.kind !== "none";
  const name =
    offer.kind === "install"
      ? `Install ${agent.label}`
      : offer.kind === "get"
        ? `Get ${agent.label}`
        : `${agent.label} is not installed`;
  const hint =
    offer.kind === "install" ? offer.command : offer.kind === "get" ? offer.url : agent.label;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size="lg"
            variant="ghost"
            className="command-bar__chip command-bar__chip--missing"
            aria-label={name}
            disabled={disabled || !offered || busy}
            onClick={press}
          />
        }
      >
        <TileGlyph agent={agent} />
        {offered ? (
          <DeckIcon
            icon={Download04Icon}
            size={GLYPH_INLINE}
            class="size-3 command-bar__download"
          />
        ) : null}
      </TooltipTrigger>
      {offered ? (
        <TooltipContent>
          <code class="command-bar__command">{hint}</code>
        </TooltipContent>
      ) : null}
    </Tooltip>
  );
}

/**
 * The row's trailing ⇧ key. It is the key only; what it does is in the tooltip and in the
 * accessible name, so the row carries no word (P6). `Kbd` ignores pointer events, so the trigger
 * is the span around it.
 */
export function PickHint() {
  return (
    <Tooltip>
      <TooltipTrigger render={<span class="command-bar__hint" role="img" aria-label={PICK_HINT} />}>
        <Kbd>⇧</Kbd>
      </TooltipTrigger>
      <TooltipContent>{PICK_HINT}</TooltipContent>
    </Tooltip>
  );
}
