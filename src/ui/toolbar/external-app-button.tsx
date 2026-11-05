import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { Fragment } from "preact";
import { useRef, useState } from "preact/hooks";
import { ActionTooltip, useTooltipVisibility } from "../controls/action-tooltip";
import { DeckIcon, GLYPH_INLINE } from "../controls/deck-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGap,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "../controls/dropdown-menu";
import { groupExternalApps, type ExternalAppChoice } from "../../links/external-app-choices";
import { StageMenuGuard } from "./toolbar-overflow-menu";
import type { ExternalAppId } from "../../lib/external-app-catalog";

/**
 * The external-app control: an icon that opens the active workspace, and a
 * caret that changes which app it is (new DL-23.11).
 *
 * A SPLIT-BUTTON is a new shape for this toolbar — §23 knew icon controls and
 * the `More` menu only — and it is one because the two halves are genuinely
 * two actions on one subject: "open my project over there" is the frequent
 * one, "somewhere else" is the rare one. Collapsing them into a single control
 * would put a menu between the user and the click they make every time; two
 * separate controls would print the same app twice.
 *
 * The icon is an `<img>` carrying a `data:` URL that main read off the
 * installed bundle. That is NOT a DL-14.1 violation: the rule governs authored
 * functional vector icons, and `agent-logos.ts` is the standing precedent for
 * brand marks arriving as image assets. What is new is the SOURCE — an icon supplied
 * by the user's machine at runtime rather than by the repo — which is why the
 * fallback matters: an icon that could not be read leaves the label to carry
 * the control, and no authored logo stands in for it. The mock draws a generic arrow here as a
 * stand-in (P18): the target app's own icon is the decision.
 *
 * The picker is the shared dropdown menu (RCP-21), the chosen app marked by its trailing check.
 */

interface ExternalAppButtonProps {
  readonly choices: readonly ExternalAppChoice[];
  readonly selected: ExternalAppId | null;
  /** Null while no workspace is on the stage — the icon then says why. */
  readonly workspacePath: string | null;
  onOpen(): void;
  onSelect(id: ExternalAppId): void;
}

function AppMark({ choice }: { readonly choice: ExternalAppChoice }) {
  if (choice.iconDataUrl === null) {
    // No authored stand-in (DL-14.6): the label is the identity here.
    return <span class="extapp__initial">{choice.label.slice(0, 1)}</span>;
  }
  return <img class="extapp__icon" src={choice.iconDataUrl} alt="" aria-hidden />;
}

export function ExternalAppButton({
  choices,
  selected,
  workspacePath,
  onOpen,
  onSelect,
}: ExternalAppButtonProps) {
  const openRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const tooltip = useTooltipVisibility();

  const current = choices.find((choice) => choice.id === selected) ?? choices[0] ?? null;

  if (current === null) {
    // Nothing installed, or a host that cannot answer — the control is absent
    // rather than present and inert, the same rule the menu's rows follow.
    return null;
  }

  const reason = workspacePath === null ? "No workspace is open on this tab" : null;
  const label = `Open in ${current.label}`;
  const tooltipId = "action-tip-external-app";
  const showTooltip = tooltip.anchor !== null && !menuOpen;

  return (
    <span class="ftoolbar__slot extapp">
      <button
        ref={openRef}
        type="button"
        class={`iconbtn extapp__open ${reason !== null ? "is-unavailable" : ""}`}
        aria-label={label}
        aria-disabled={reason !== null}
        aria-describedby={showTooltip ? tooltipId : undefined}
        onPointerEnter={(event) => tooltip.open(event.currentTarget)}
        onPointerLeave={() => {
          if (document.activeElement !== openRef.current) {
            tooltip.close();
          }
        }}
        onFocus={(event) => tooltip.open(event.currentTarget)}
        onBlur={() => tooltip.close()}
        onClick={() => {
          if (reason !== null) {
            return;
          }
          onOpen();
        }}
      >
        <AppMark choice={current} />
      </button>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              class="iconbtn extapp__caret"
              aria-label="Choose which app opens a path"
            />
          }
        >
          <DeckIcon icon={ArrowDown01Icon} size={GLYPH_INLINE} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="stage-menu">
          <StageMenuGuard />
          <DropdownMenuRadioGroup
            value={current.id}
            onValueChange={(id: unknown) => onSelect(id as ExternalAppId)}
          >
            {groupExternalApps(choices).map((view, index) => (
              <Fragment key={view.group}>
                {index > 0 && <DropdownMenuGap />}
                {view.items.map((choice) => (
                  // A radio row keeps the menu open by default; a choice here is done, so it closes.
                  <DropdownMenuRadioItem key={choice.id} value={choice.id} closeOnClick>
                    <AppMark choice={choice} />
                    <span className="stage-menu__label">{choice.label}</span>
                  </DropdownMenuRadioItem>
                ))}
              </Fragment>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {showTooltip && tooltip.anchor !== null && (
        <ActionTooltip
          id={tooltipId}
          label={label}
          shortcut={null}
          reason={reason}
          anchor={tooltip.anchor}
        />
      )}
    </span>
  );
}
