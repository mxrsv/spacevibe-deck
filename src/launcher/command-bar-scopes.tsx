import { AiBrain01Icon, Folder01Icon } from "@hugeicons/core-free-icons";
import { Button } from "../ui/controls/button";
import { DeckIcon, GLYPH_ROW } from "../ui/controls/deck-icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/controls/tooltip";
import { BRANCH_GLYPH, WORKTREE_GLYPH } from "./bar-glyphs";
import type { BarScope } from "./bar-scopes";

const SCOPE_VIEW: readonly {
  readonly scope: BarScope;
  readonly name: string;
  readonly icon: typeof AiBrain01Icon;
}[] = [
  { scope: "agents", name: "Agents", icon: AiBrain01Icon },
  { scope: "projects", name: "Projects", icon: Folder01Icon },
  { scope: "worktrees", name: "Worktrees", icon: WORKTREE_GLYPH },
  { scope: "branches", name: "Branches", icon: BRANCH_GLYPH },
];

export interface CommandBarScopesProps {
  readonly active: readonly BarScope[];
  readonly disabled?: boolean;
  readonly onToggle: (scope: BarScope) => void;
}

/** LW-2: four icon toggles at the filter's right edge; none on searches everything. */
export function CommandBarScopes({ active, disabled = false, onToggle }: CommandBarScopesProps) {
  return (
    <div class="command-bar__scopes" role="group" aria-label="Search in">
      {SCOPE_VIEW.map(({ scope, name, icon }) => {
        const on = active.includes(scope);
        return (
          <Tooltip key={scope}>
            <TooltipTrigger
              render={
                <Button
                  size="icon"
                  variant="ghost"
                  className="command-bar__scope"
                  data-on={on ? "" : undefined}
                  aria-pressed={on}
                  aria-label={name}
                  disabled={disabled}
                  onClick={() => onToggle(scope)}
                />
              }
            >
              <DeckIcon icon={icon} size={GLYPH_ROW} />
            </TooltipTrigger>
            <TooltipContent>{name}</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}
