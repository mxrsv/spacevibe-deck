import { useLayoutEffect } from "preact/hooks";
import { Cancel01Icon, PlusSignIcon, Pin02Icon } from "@hugeicons/core-free-icons";
import { UNSEQUENCED } from "../lib/open-sequence";
import { shortcutLabel, titleWithShortcut } from "../lib/shortcut-label";
import { AgentStateMark } from "./blocks/agent-state-mark";
import { Button } from "./controls/button";
import { DeckIcon, GLYPH_INLINE } from "./controls/deck-icon";
import { isContextMenuKey } from "./context-menu-key";
import type { RailStatus } from "./rail-view-model";
import { closeTargets } from "./tab-strip-close";
import { stripModel, type Chip } from "./tab-strip-chips";
import { TabStripMenu } from "./tab-strip-menu";
import { useTabStrip, type TabStripController } from "./use-tab-strip";
import type { TabStripProps } from "./tab-strip";

/** Room kept beside the selected tab when the row scrolls to it. */
const SCROLL_MARGIN = 12;

/** The states a tab draws a mark for. A quiet agent (done, idle, ended) leaves the slot empty. */
const MARKED: Readonly<Partial<Record<RailStatus, string>>> = {
  failed: "failed",
  "needs-input": "needs you",
  unread: "unread",
  working: "working",
};

/** Scrolls the row, never the page: `scrollIntoView` would scroll `#root` too (traps.md). */
function keepInView(row: HTMLElement, tab: HTMLElement): void {
  const frame = row.getBoundingClientRect();
  const box = tab.getBoundingClientRect();
  if (box.left < frame.left) row.scrollLeft -= frame.left - box.left + SCROLL_MARGIN;
  else if (box.right > frame.right) row.scrollLeft += box.right - frame.right + SCROLL_MARGIN;
}

interface StageTabProps {
  readonly chip: Chip;
  readonly strip: TabStripController;
  readonly onBeforeSelect?: () => void;
}

function StageTab({ chip, strip, onBeforeSelect }: StageTabProps) {
  const pinned = strip.preferences.pinned.includes(chip.openedAt);
  const word = chip.status === undefined ? undefined : MARKED[chip.status];
  const terminal = chip.kind === "terminal";
  const name = [chip.label, word, pinned ? "pinned" : undefined].filter(Boolean).join(", ");
  const select = (): void => {
    onBeforeSelect?.();
    chip.select();
  };
  return (
    <div
      role="tab"
      aria-selected={chip.active}
      tabIndex={0}
      aria-label={name}
      aria-haspopup="menu"
      aria-expanded={strip.menu?.key === chip.key}
      // A terminal tab sits where the rail puts it and is never dragged; the strip's drag moves
      // surfaces among themselves.
      data-strip-key={terminal ? undefined : chip.openedAt}
      data-pinned={String(pinned)}
      class={`stage-tab${chip.status === "needs-input" ? " is-needs" : ""}${pinned ? " is-pinned" : ""}`}
      title={chip.label}
      onClick={select}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        strip.openMenu(chip, event.currentTarget, event.clientX, event.clientY);
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (isContextMenuKey(event)) {
          event.preventDefault();
          event.stopPropagation();
          const rect = event.currentTarget.getBoundingClientRect();
          strip.openMenu(chip, event.currentTarget, rect.left, rect.bottom);
        } else if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          select();
        }
      }}
    >
      {chip.glyph("stage-tab__logo")}
      <span class="stage-tab__title">{chip.label}</span>
      {word !== undefined && chip.status !== undefined ? (
        <AgentStateMark status={chip.status} confidence={chip.confidence} />
      ) : null}
      {pinned ? (
        <span class="stage-tab__pin" aria-hidden="true">
          <DeckIcon icon={Pin02Icon} size={GLYPH_INLINE} />
        </span>
      ) : (
        <Button
          variant="ghost"
          size="icon-xs"
          className="stage-tab__close"
          aria-label={chip.closeLabel}
          onClick={(event) => {
            event.stopPropagation();
            strip.close([chip]);
          }}
        >
          <DeckIcon icon={Cancel01Icon} size={GLYPH_INLINE} />
        </Button>
      )}
    </div>
  );
}

function TabBarRow(props: TabStripProps & { readonly chips: readonly Chip[] }) {
  const { chips } = props;
  const strip = useTabStrip(props, chips);
  const { menu, owner, error, list } = strip;
  const selected = chips.find((chip) => chip.active)?.key;

  useLayoutEffect(() => {
    const row = list.current;
    const tab = row?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (row && tab) keepInView(row, tab);
  }, [selected, chips.length, list]);

  return (
    <div class="stage-tabbar" data-tauri-drag-region>
      <div ref={list} class="stage-tabbar__tabs" role="tablist" aria-label="Open tabs">
        {chips.map((chip) => (
          <StageTab
            key={chip.key}
            chip={chip}
            strip={strip}
            onBeforeSelect={props.onBeforeSelect}
          />
        ))}
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label="New tab"
        title={titleWithShortcut("New tab", "new-tab")}
        onClick={() => props.onNewTab?.()}
      >
        <DeckIcon icon={PlusSignIcon} />
      </Button>
      {menu && owner && (
        <TabStripMenu
          key={menu.key}
          anchor={menu}
          label={owner.label}
          pinned={strip.preferences.pinned.includes(owner.openedAt)}
          // DL-35.3: a terminal tab is not pinned; its place is the rail's order. An earlier pin
          // can still be taken off.
          canPin={
            owner.openedAt > UNSEQUENCED &&
            (owner.kind !== "terminal" || strip.preferences.pinned.includes(owner.openedAt))
          }
          canCloseOthers={closeTargets(chips, owner.key, "others").length > 0}
          canCloseRight={closeTargets(chips, owner.key, "right").length > 0}
          // The chord closes the tab on the stage, so the badge belongs to that tab alone.
          closeChord={owner.kind === "terminal" && owner.active ? shortcutLabel("close-tab") : null}
          onAction={strip.actOnMenu}
          onClose={strip.closeMenu}
        />
      )}
      {error && (
        <span role="alert" class="tab-strip-error">
          {error}
        </span>
      )}
    </div>
  );
}

/**
 * The flush stage's tab bar (MPR-4, P12): every terminal tab of the project in the rail's order,
 * then the browser and the board, under the frame row and above the panes. Absent with no tab at
 * all, so the launcher stands alone (LAU-09). What a tab is, how it opens, closes and orders stay
 * with `TabManager` and the chips' own callbacks; this draws them.
 */
export function StageTabBar(props: TabStripProps) {
  const { chips } = stripModel(props);
  // The inner row mounts only while a tab exists, so its drag listener finds the row it measures.
  return chips.length === 0 ? null : <TabBarRow {...props} chips={chips} />;
}
