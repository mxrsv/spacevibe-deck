import type { AgentOption } from "../lib/agent-catalog";
import { AgentGlyph } from "../ui/controls/agent-glyph";
import { Button } from "../ui/controls/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/controls/tooltip";

export interface AgentChipProps {
  readonly agent: AgentOption;
  readonly on: boolean;
  readonly disabled: boolean;
  /** The exact command a press of this agent types now. */
  readonly command: string | null;
  readonly onPress: (additive: boolean) => void;
  /** Double-click: run this agent alone, as `Run` would with it picked. */
  readonly onOpen: () => void;
}

/** LBX-5: ⇧, or the platform's add-to-selection key (⌘ on macOS, Ctrl on Windows), adds. */
const isAdditive = (event: MouseEvent): boolean => event.shiftKey || event.metaKey || event.ctrlKey;

/** Icon-only and muted until picked; a picked chip carries its name. */
export function AgentChip({ agent, on, disabled, command, onPress, onOpen }: AgentChipProps) {
  const glyph = (
    <>
      <AgentGlyph
        agent={agent.id.startsWith("custom:") ? agent.label : agent.id}
        className="command-bar__glyph"
      />
      <span class="command-bar__chip-name" aria-hidden={on ? undefined : "true"}>
        {agent.label}
      </span>
    </>
  );
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size="lg"
            variant="secondary"
            className="command-bar__chip"
            data-on={on ? "" : undefined}
            aria-pressed={on}
            aria-label={agent.label}
            disabled={disabled}
            onClick={(event: MouseEvent) => onPress(isAdditive(event))}
            // An add key keeps one meaning, add or remove: two such clicks toggle twice, never run.
            onDblClick={(event: MouseEvent) => {
              if (!isAdditive(event)) onOpen();
            }}
          />
        }
      >
        {glyph}
      </TooltipTrigger>
      <TooltipContent>
        <span class="command-bar__tip">
          <code class="command-bar__command">{command ?? agent.label}</code>
          <span class="command-bar__tip-hint">Double-click to run</span>
        </span>
      </TooltipContent>
    </Tooltip>
  );
}
