import { createPortal } from "preact/compat";
import { useEffect, useLayoutEffect, useRef } from "preact/hooks";
import { Cancel01Icon, Pin02Icon, PinOffIcon } from "@hugeicons/core-free-icons";
import { DeckIcon, GLYPH_FEATURE } from "./controls/deck-icon";
import { Kbd } from "./controls/kbd";
import { shellStageEnabled } from "./shell-stage";
import {
  useDismiss,
  useStageOverlayFlag,
  useSurfacePlacement,
  type AnchorRect,
} from "./worktree-card-menus";

export type StripMenuAction = "pin" | "close" | "others" | "right";

export interface StripMenuAnchor {
  readonly key: string;
  readonly rect: AnchorRect;
  readonly trigger: HTMLElement;
}

interface Props {
  readonly anchor: StripMenuAnchor;
  readonly label: string;
  readonly pinned: boolean;
  readonly canPin: boolean;
  readonly canCloseOthers: boolean;
  readonly canCloseRight: boolean;
  /**
   * The chord that closes this tab, drawn as one badge on Close (RCP-13). Pass it only while the
   * chord does close this tab: the badge promises the key, and a chord closes the tab on the stage.
   */
  readonly closeChord?: string | null;
  readonly onAction: (action: StripMenuAction) => void;
  readonly onClose: () => void;
}

/** A portalled menu clears the strip's scroll clip and the browser's native
 * stage layer. Reuse Deck's placement, dismissal and row treatment. The flush stage
 * (`shellStage`) draws the mock's menu recipe: 240 wide, 32 items, no separator (MPR-4). */
export function TabStripMenu(props: Props) {
  const { ref, style, placed } = useSurfacePlacement(props.anchor.rect, "below");
  useDismiss(props.onClose, ref, null);
  useStageOverlayFlag();
  const flush = shellStageEnabled();
  const rows = [
    {
      id: "pin",
      label: props.pinned ? "Unpin" : "Pin",
      icon: props.pinned ? PinOffIcon : Pin02Icon,
      disabled: !props.canPin,
      chord: null,
    },
    { id: "close", label: "Close", icon: Cancel01Icon, disabled: false, chord: props.closeChord },
    {
      id: "others",
      label: "Close Others",
      icon: Cancel01Icon,
      disabled: !props.canCloseOthers,
      chord: null,
    },
    {
      id: "right",
      label: "Close to the Right",
      icon: Cancel01Icon,
      disabled: !props.canCloseRight,
      chord: null,
    },
  ] as const;

  const closeRef = useRef(props.onClose);
  closeRef.current = props.onClose;
  const menuElement = ref.current;
  useLayoutEffect(() => {
    if (placed) menuElement?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
  }, [placed, menuElement, props.anchor]);

  useEffect(() => {
    const trigger = props.anchor.trigger;
    const resize = (): void => closeRef.current();
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      if (
        trigger.isConnected &&
        (document.activeElement === document.body || menuElement?.contains(document.activeElement))
      ) {
        trigger.focus();
      }
    };
  }, [props.anchor, menuElement]);

  return createPortal(
    <div
      ref={ref}
      class={flush ? "tab-strip-menu tab-strip-menu--flush" : "toolbar-menu tab-strip-menu"}
      role="menu"
      aria-label={`Actions for ${props.label}`}
      style={style}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Tab") {
          props.onClose();
          return;
        }
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const buttons = [
          ...(ref.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []),
        ];
        const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? buttons.length - 1
              : (current + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
        buttons[next]?.focus();
      }}
    >
      {rows.map((row, index) => (
        <div key={row.id} role="none">
          {!flush && index === 1 && <span class="toolbar-menu__sep" role="separator" />}
          <button
            type="button"
            role="menuitem"
            class={flush ? "tab-strip-menu__row" : "toolbar-menu__row"}
            disabled={row.disabled}
            onClick={() => props.onAction(row.id)}
          >
            <DeckIcon icon={row.icon} size={GLYPH_FEATURE} />
            <span class={flush ? "tab-strip-menu__label" : "toolbar-menu__label"}>{row.label}</span>
            {flush && row.chord ? <Kbd className="tab-strip-menu__kbd">{row.chord}</Kbd> : null}
          </button>
        </div>
      ))}
    </div>,
    document.body,
  );
}
