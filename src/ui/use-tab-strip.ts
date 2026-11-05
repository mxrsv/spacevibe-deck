/** The strip's behaviour, shared by the shipped strip and the flush stage's tab bar: the context
 * menu, the pointer drag, and every close. It decides nothing about what a tab is, how it opens,
 * orders or closes: those stay with `TabManager` and the stores the chips call. */
import type { RefObject } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { tabViews } from "../terminal/tabs-store";
import { UNSEQUENCED } from "../lib/open-sequence";
import {
  moveStripTab,
  setStripPinned,
  stripPreferences,
  type StripPreferences,
} from "../lib/strip-order";
import { activeWorkspace, fileSurfaces, promoteFileTab } from "../files/file-surface-store";
import type { StripMenuAction, StripMenuAnchor } from "./tab-strip-menu";
import { createTabStripDrag } from "./tab-strip-drag";
import { closeChips, closeTargets, type TabCloseTarget } from "./tab-strip-close";
import type { Chip } from "./tab-strip-chips";
import type { TabStripProps } from "./tab-strip";

export interface TabStripController {
  readonly preferences: StripPreferences;
  readonly menu: StripMenuAnchor | null;
  /** The chip the open menu belongs to. */
  readonly owner: Chip | undefined;
  readonly error: string | null;
  /** The element the pointer drag measures. */
  readonly list: RefObject<HTMLDivElement>;
  readonly close: (targets: readonly TabCloseTarget[], bulk?: boolean) => void;
  readonly openMenu: (chip: Chip, trigger: HTMLElement, x: number, y: number) => void;
  readonly closeMenu: () => void;
  readonly actOnMenu: (action: StripMenuAction) => void;
}

export function useTabStrip(props: TabStripProps, chips: readonly Chip[]): TabStripController {
  const preferences = stripPreferences.value;
  const [menu, setMenu] = useState<StripMenuAnchor | null>(null);
  const [error, setError] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const latest = useRef(chips);
  latest.current = chips;
  const owner = chips.find((chip) => chip.key === menu?.key);
  const scope = props.scopeToActiveRepository ? activeWorkspace.value : null;

  useLayoutEffect(() => {
    setMenu(null);
  }, [scope]);
  useLayoutEffect(() => {
    if (menu && !owner) setMenu(null);
  }, [menu, owner]);
  useEffect(() => {
    if (!list.current) return;
    return createTabStripDrag(list.current, {
      onStart: () => setMenu(null),
      onDrop: (source, before) => {
        const all = [
          ...tabViews.value.map((tab) => tab.openedAt ?? UNSEQUENCED),
          ...[...fileSurfaces.value.values()].flatMap((surface) =>
            surface.tabs.map((tab) => tab.openedAt),
          ),
          ...latest.current.map((chip) => chip.openedAt),
        ];
        moveStripTab(
          source,
          before,
          latest.current.map((chip) => chip.openedAt),
          all,
        );
      },
    });
  }, []);

  const close = (targets: readonly TabCloseTarget[], bulk = false): void => {
    if (closing.current) return;
    closing.current = true;
    setError(null);
    void closeChips(targets, props, bulk)
      .catch((cause: unknown) => {
        console.error("[tab-strip] Close failed", cause);
        setError("Could not close the selected tabs. Please try again.");
      })
      .finally(() => {
        closing.current = false;
      });
  };
  const openMenu = (chip: Chip, trigger: HTMLElement, x: number, y: number): void => {
    setMenu({ key: chip.key, trigger, rect: { left: x, right: x, top: y, bottom: y } });
  };
  const actOnMenu = (action: StripMenuAction): void => {
    if (!owner) return;
    setMenu(null);
    if (action !== "pin") {
      close(closeTargets(chips, owner.key, action), action !== "close");
      return;
    }
    const pinned = preferences.pinned.includes(owner.openedAt);
    if (!pinned && owner.workspace && owner.path) promoteFileTab(owner.workspace, owner.path);
    setStripPinned(owner.openedAt, !pinned);
  };

  return {
    preferences,
    menu,
    owner,
    error,
    list,
    close,
    openMenu,
    closeMenu: () => setMenu(null),
    actOnMenu,
  };
}
