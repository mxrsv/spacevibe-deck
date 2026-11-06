import type { ComponentChildren } from "preact";
import { Chord } from "../ui/blocks/chord";
import { ToggleGroup, ToggleGroupItem } from "../ui/controls/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/controls/tooltip";

type Placement = "beside" | "new-space";

export interface CommandBarPlacementProps {
  /** The agent of the focused pane the run would split beside. */
  readonly beside: string;
  readonly newSpace: boolean;
  /** Key caps of the run that lands in the other placement (⌘↵ on macOS). */
  readonly otherKeys: readonly string[];
  readonly disabled: boolean;
  readonly onChange: (newSpace: boolean) => void;
}

const ENTER_KEYS: readonly string[] = ["↵"];

/**
 * LBX-6: the destination line over a live space. A run splits beside the focused pane or opens a
 * space of its own; each option's tip names the keys that run there.
 */
export function CommandBarPlacement(props: CommandBarPlacementProps) {
  const shown: Placement = props.newSpace ? "new-space" : "beside";
  const option = (value: Placement, label: ComponentChildren) => (
    <Tooltip key={value}>
      <TooltipTrigger
        render={<ToggleGroupItem value={value} className="command-bar__placement-item" />}
      >
        {label}
      </TooltipTrigger>
      <TooltipContent>
        <Chord keys={value === shown ? ENTER_KEYS : props.otherKeys} />
      </TooltipContent>
    </Tooltip>
  );
  return (
    <ToggleGroup
      aria-label="Where the run opens"
      size="sm"
      spacing={0}
      disabled={props.disabled}
      value={[shown]}
      onValueChange={(next: string[]) => {
        // Pressing the shown option again reports nothing: keep it.
        if (next[0] === "new-space") props.onChange(true);
        else if (next[0] === "beside") props.onChange(false);
      }}
    >
      {option(
        "beside",
        <>
          Beside <b>{props.beside}</b>
        </>,
      )}
      {option("new-space", "New space")}
    </ToggleGroup>
  );
}
