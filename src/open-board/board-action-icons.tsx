import {
  ClockCounterClockwise,
  FolderPlus,
  Gear,
  GitBranch,
  type Icon,
} from "@phosphor-icons/react";
import { useRef } from "preact/hooks";
import {
  ActionTooltip,
  tooltipTriggerProps,
  useTooltipVisibility,
} from "../ui/controls/action-tooltip";
import { DeckIcon, ROW_ICON } from "../ui/controls/deck-icon";
import type { BoardComposerProps } from "./board-composer";

/**
 * The folder row's secondary actions (DL-32.1): icon-only, each with a DL-23
 * tooltip, so the actions sit beside the folder they act on instead of behind
 * a disclosure. Host-only actions are omitted, never shown inert (DL-19.7).
 */
interface ActionIconProps {
  readonly label: string;
  readonly icon: Icon;
  readonly disabled: boolean;
  onPress(): void;
}

function ActionIcon({ label, icon, disabled, onPress }: ActionIconProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const tooltip = useTooltipVisibility();
  const tipId = `board-action-tip-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <>
      <button
        ref={ref}
        type="button"
        class="nt-icon-action"
        aria-label={label}
        aria-describedby={tooltip.anchor === null ? undefined : tipId}
        disabled={disabled}
        {...tooltipTriggerProps(tooltip, ref)}
        onClick={() => {
          tooltip.close();
          onPress();
        }}
      >
        <DeckIcon icon={icon} size={ROW_ICON} />
      </button>
      {tooltip.anchor !== null && (
        <ActionTooltip
          id={tipId}
          label={label}
          shortcut={null}
          reason={null}
          anchor={tooltip.anchor}
        />
      )}
    </>
  );
}

export function BoardActionIcons(props: BoardComposerProps) {
  const busy = props.pending !== null;
  return (
    <div class="nt-board__actions" role="group" aria-label="Workspace actions">
      {props.canCreateWorkspace ? (
        <ActionIcon
          label="Create workspace"
          icon={FolderPlus}
          disabled={busy}
          onPress={props.onCreateWorkspace}
        />
      ) : null}
      {props.canCreateWorktree ? (
        <ActionIcon
          label="Create worktree"
          icon={GitBranch}
          disabled={busy}
          onPress={props.onCreateWorktree}
        />
      ) : null}
      {props.canBrowseSessions ? (
        <ActionIcon
          label="Resume a session"
          icon={ClockCounterClockwise}
          disabled={busy}
          onPress={props.onBrowseSessions}
        />
      ) : null}
      <ActionIcon
        label="Manage agents"
        icon={Gear}
        disabled={busy}
        onPress={props.onManageAgents}
      />
    </div>
  );
}
