/** One strip for every surface. Async actions resolve targets by identity;
 * display positions never replace the indexes owned by TabManager/files.
 *
 * Behind the `shellStage` switch the stage draws the strip as two parts (`part`): the breadcrumb in
 * the frame row and the tab bar under it (`StageCrumbs`, `StageTabBar`). Without a `part` this is
 * the shipped strip, which top-tab mode and the switch-off stage still use. */
import { Cancel01Icon, Pin02Icon } from "@hugeicons/core-free-icons";
import { UNSEQUENCED } from "../lib/open-sequence";
import { DeckIcon, GLYPH_INLINE } from "./controls/deck-icon";
import type { FileSurfaceController } from "../files/file-surface-controller";
import { TabStripMenu } from "./tab-strip-menu";
import { closeTargets } from "./tab-strip-close";
import { isContextMenuKey } from "./context-menu-key";
import { SpaceBar } from "./spaces/space-bar";
import { stripModel, type Chip } from "./tab-strip-chips";
import { useTabStrip } from "./use-tab-strip";
import { StageCrumbs } from "./stage-crumbs";
import { StageTabBar } from "./stage-tab-bar";

export interface TabStripProps {
  transientPageOpen?: boolean;
  onBeforeSelect?: () => void;
  onSelectTab(index: number): void;
  /** Name (or, with `null`, unname) the space at this owner index. */
  onRenameTab?(index: number, name: string | null): void;
  onCloseTab(index: number): void | Promise<void>;
  /** One existing Busy guard over the union of the targeted terminal panes. */
  onCloseTabs?(indexes: readonly number[]): Promise<boolean>;
  fileController: FileSurfaceController;
  onSelectBrowser(): void;
  onCloseBrowser(): void | Promise<void>;
  onSelectAgentBoard(): void;
  onCloseAgentBoard(): void | Promise<void>;
  scopeToActiveRepository: boolean;
  /** Drop the space marks, for a layout whose rail already lists the spaces.
   * Top-tab mode has no rail, so its marks are the only terminal tabs. */
  hideMarks?: boolean;
  /** The flush stage's half: `crumbs` is the frame row's breadcrumb, `bar` the tab bar under it. */
  part?: "crumbs" | "bar";
  /** The "+" at the end of the tab bar: the same new-tab action the shortcut runs. */
  onNewTab?(): void;
  /** The folder the breadcrumb names while no tab is open: the launcher's target (LAU-09). */
  crumbPath?: string | null;
}

export function TabStrip(props: TabStripProps) {
  if (props.part === "crumbs") return <StageCrumbs {...props} />;
  if (props.part === "bar") return <StageTabBar {...props} />;
  return <ShippedTabStrip {...props} />;
}

function ShippedTabStrip(props: TabStripProps) {
  const { chips, spaces } = stripModel(props);
  const strip = useTabStrip(props, chips);
  const { preferences, menu, owner, error, list } = strip;
  const chipFor = (space: { readonly key: number }): Chip | undefined =>
    chips.find((chip) => chip.kind === "terminal" && chip.terminalKey === space.key);

  return (
    <>
      {spaces.length > 0 && (
        <SpaceBar
          spaces={spaces}
          hideMarks={props.hideMarks}
          menuKey={owner?.kind === "terminal" ? (owner.terminalKey ?? null) : null}
          onGo={(space) => {
            props.onBeforeSelect?.();
            chipFor(space)?.select();
          }}
          onMenu={(space, trigger, x, y) => {
            const chip = chipFor(space);
            if (chip) strip.openMenu(chip, trigger, x, y);
          }}
          onRename={(space, name) => props.onRenameTab?.(space.tabIndex, name)}
        />
      )}
      <div ref={list} class="tabbar__tabs" role="tablist" aria-label="Open tabs">
        {chips.flatMap((chip) => {
          if (chip.kind === "terminal") return [];
          const pinned = preferences.pinned.includes(chip.openedAt);
          return (
            <div
              key={chip.key}
              role="tab"
              aria-selected={chip.active}
              tabIndex={0}
              aria-label={pinned ? `${chip.label}, pinned` : chip.label}
              aria-haspopup="menu"
              aria-expanded={menu?.key === chip.key}
              data-strip-key={chip.openedAt}
              data-pinned={String(pinned)}
              class={`tab tab--${chip.kind} ${chip.active ? "is-active" : ""} ${pinned ? "is-pinned" : ""}`}
              title={chip.label}
              onClick={() => {
                props.onBeforeSelect?.();
                chip.select();
              }}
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
                  props.onBeforeSelect?.();
                  chip.select();
                }
              }}
            >
              <span class="tab__glyph">{chip.glyph("tab__logo")}</span>
              <span class={`tab__label ${chip.preview ? "tab__label--preview" : ""}`}>
                {chip.label}
              </span>
              {chip.dirty && <span class="tab__dot tab__dot--dirty" aria-hidden="true" />}
              {pinned ? (
                <span class="tab__pin" aria-hidden="true">
                  <DeckIcon icon={Pin02Icon} size={GLYPH_INLINE} />
                </span>
              ) : (
                <button
                  type="button"
                  class="tab__close"
                  aria-label={chip.closeLabel}
                  onClick={(event) => {
                    event.stopPropagation();
                    strip.close([chip]);
                  }}
                >
                  <DeckIcon icon={Cancel01Icon} size={GLYPH_INLINE} />
                </button>
              )}
            </div>
          );
        })}
      </div>
      {menu && owner && (
        <TabStripMenu
          key={menu.key}
          anchor={menu}
          label={owner.label}
          pinned={preferences.pinned.includes(owner.openedAt)}
          // DL-35.3: a space mark is not pinned; its place is the strip's
          // order. An earlier pin can still be taken off.
          canPin={
            owner.openedAt > UNSEQUENCED &&
            (owner.kind !== "terminal" || preferences.pinned.includes(owner.openedAt))
          }
          canCloseOthers={closeTargets(chips, owner.key, "others").length > 0}
          canCloseRight={closeTargets(chips, owner.key, "right").length > 0}
          onAction={strip.actOnMenu}
          onClose={strip.closeMenu}
        />
      )}
      {error && (
        <span role="alert" class="tab-strip-error">
          {error}
        </span>
      )}
    </>
  );
}
