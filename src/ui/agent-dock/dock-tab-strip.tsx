import {
  ArrowExpand01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowShrink01Icon,
  Folder01Icon,
  PlusSignIcon,
  ChartHistogramIcon,
  Clock01Icon,
  FileEditIcon,
} from "@hugeicons/core-free-icons";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { FileSurfaceController } from "../../files/file-surface-controller";
import { documentFor, promoteFileTab, surfaceFor } from "../../files/file-surface-store";
import { Button } from "../controls/button";
import { DeckIcon, type DeckGlyph } from "../controls/deck-icon";
import { Kbd } from "../controls/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "../controls/tooltip";
import { dockMaximized, dockWideAffordable, toggleDockMaximized } from "./agent-dock-layout";
import {
  selectDockExplorer,
  selectDockFile,
  setDockView,
  type DockSurface,
  type DockViewId,
} from "./agent-dock-state";
import { DockFileTab } from "./dock-file-tab";
import { closeGuarded } from "./dock-file-tabs-close";
import { scrollArrowsFit, tabMinWidthIn } from "./dock-tab-overflow";

const VIEW_ICON: Readonly<Record<DockViewId, DeckGlyph>> = {
  changes: FileEditIcon,
  usage: ChartHistogramIcon,
  history: Clock01Icon,
};

const VIEW_LABEL: Readonly<Record<DockViewId, string>> = {
  changes: "Changes",
  usage: "Usage",
  history: "History",
};

/** What one arrow press moves when no tab is there to measure. */
const FALLBACK_SCROLL_STEP = 120;

/**
 * Whether the strip draws its scroll arrows (the tabs run past their region and the region can
 * spare the room, `scrollArrowsFit`), and which way the tabs can still move.
 */
interface TabOverflow {
  readonly overflowing: boolean;
  readonly atStart: boolean;
  readonly atEnd: boolean;
}

const NO_OVERFLOW: TabOverflow = { overflowing: false, atStart: true, atEnd: true };

/** Reads the tab region's overflow on resize and scroll; no polling. `watch` re-reads on a change. */
function useTabOverflow(
  list: { readonly current: HTMLElement | null },
  watch: readonly unknown[],
): { readonly overflow: TabOverflow; readonly measure: () => void } {
  const [overflow, setOverflow] = useState<TabOverflow>(NO_OVERFLOW);
  // The arrows' room is already out of the region's width while they show; the verdict adds it back.
  const arrowsShown = useRef(false);
  arrowsShown.current = overflow.overflowing;
  const measure = (): void => {
    const node = list.current;
    if (node === null) {
      return;
    }
    const next: TabOverflow = {
      overflowing: scrollArrowsFit({
        scrollWidth: node.scrollWidth,
        clientWidth: node.clientWidth,
        arrowsShown: arrowsShown.current,
        tabMinWidth: tabMinWidthIn(node),
      }),
      atStart: node.scrollLeft <= 0,
      atEnd: node.scrollLeft + node.clientWidth >= node.scrollWidth - 1,
    };
    setOverflow((prev) =>
      prev.overflowing === next.overflowing &&
      prev.atStart === next.atStart &&
      prev.atEnd === next.atEnd
        ? prev
        : next,
    );
  };
  useLayoutEffect(() => {
    measure();
    const node = list.current;
    if (node === null || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
    // `measure` closes over refs and a setter only; the watch list is what makes it re-run.
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- see above
  }, watch);
  return { overflow, measure };
}

export interface DockTabStripProps {
  /** The fixed views this host offers, in order. */
  readonly views: readonly DockViewId[];
  readonly view: DockViewId;
  /** What holds the body, already settled against the files that exist. */
  readonly surface: DockSurface;
  /** The way out, last in the row: it hides the column, or only the sheet. */
  readonly closeLabel: string;
  readonly closeChord: string | null;
  readonly onClose: () => void;
  /** The folder whose file tabs are listed, or null when there is none. */
  readonly root: string | null;
  readonly controller: FileSurfaceController;
}

/** Scroll the tab region by the least that shows `tab` whole; only this region scrolls. */
function bringIntoStrip(container: HTMLElement | null, tab: HTMLElement | null | undefined): void {
  if (container === null || tab === null || tab === undefined) {
    return;
  }
  const left = tab.offsetLeft;
  const right = left + tab.offsetWidth;
  // A tab wider than the region (an unsaved tab in the resting dock) shows its start, glyph and
  // title, not its tail.
  if (left < container.scrollLeft || tab.offsetWidth > container.clientWidth) {
    container.scrollLeft = left;
  } else if (right > container.scrollLeft + container.clientWidth) {
    container.scrollLeft = right - container.clientWidth;
  }
}

/**
 * The dock's one strip (DOCK-1, DOCK-6, MPR-5): a 34 bar holding four view icons (Changes, Usage,
 * History, and Files, which is always there, P3), a gap, then the file tabs in a region of their
 * own that scrolls sideways while the icons and `+` stay put, and the active tab is kept in view.
 * Files is the `explorer` surface: the project tree at full width. `+` ("Open a file") takes the
 * same surface, so a file is one press from the tree.
 */
export function DockTabStrip({
  views,
  view,
  surface,
  root,
  controller,
  closeLabel,
  closeChord,
  onClose,
}: DockTabStripProps) {
  const surfaceState = surfaceFor(root);
  const tabs = surfaceState.tabs;
  const paths = tabs.map((tab) => tab.path);
  const activePath = surface === "file" ? surfaceState.activePath : null;
  const list = useRef<HTMLDivElement>(null);
  const { overflow, measure } = useTabOverflow(list, [tabs.length, root]);
  const maximized = dockMaximized.value;
  const canWiden = dockWideAffordable.value;

  const scrollTabs = (direction: 1 | -1): void => {
    const container = list.current;
    if (container === null) {
      return;
    }
    const step = container.querySelector<HTMLElement>('[role="tab"]')?.offsetWidth;
    container.scrollLeft += direction * (step || FALLBACK_SCROLL_STEP);
    measure();
  };

  // Only this region scrolls, so bring the selected tab in by its own offsets.
  useEffect(() => {
    const container = list.current;
    bringIntoStrip(
      container,
      container?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]'),
    );
  }, [activePath, surface, tabs.length]);

  // A file opened while a view keeps the body (a Changes path press) has no selected tab, so its
  // tab comes in by path, once per open; going back to a view must not scroll to the last file.
  const openedPath = surfaceState.activePath;
  const revealedPath = useRef(openedPath);
  useEffect(() => {
    if (openedPath === revealedPath.current) {
      return;
    }
    revealedPath.current = openedPath;
    if (surface === "view" && openedPath !== null) {
      const container = list.current;
      bringIntoStrip(
        container,
        [...(container?.querySelectorAll<HTMLElement>('[role="tab"][data-path]') ?? [])].find(
          (tab) => tab.dataset.path === openedPath,
        ),
      );
    }
  }, [openedPath, surface]);

  return (
    <div
      role="toolbar"
      aria-label="Dock views"
      // RCP-7: the bar is `--frame-h` (34), padded 8, its parts 4 apart. RCP-12: no line under it;
      // the views and the file tabs part by the tab region's 8 margin.
      className="agent-dock__strip box-border flex h-[var(--frame-h)] shrink-0 items-center gap-(--space-4) px-(--space-in-lg)"
    >
      {views.map((id) => (
        <ViewIcon
          key={id}
          label={VIEW_LABEL[id]}
          icon={VIEW_ICON[id]}
          pressed={surface === "view" && id === view}
          onPress={() => setDockView(id)}
        />
      ))}
      <ViewIcon
        label="Files"
        icon={Folder01Icon}
        pressed={surface === "explorer"}
        onPress={selectDockExplorer}
      />
      <div
        ref={list}
        role="tablist"
        aria-label="Open files"
        className="relative ml-(--space-8) flex min-w-0 flex-1 items-center gap-(--space-4) self-stretch overflow-x-auto [scrollbar-width:none]"
        onScroll={measure}
      >
        {root === null
          ? null
          : tabs.map((tab) => (
              <DockFileTab
                key={tab.path}
                path={tab.path}
                preview={tab.preview}
                dirty={documentFor(tab.path)?.dirty ?? false}
                active={tab.path === activePath}
                paths={paths}
                onSelect={() => {
                  selectDockFile();
                  controller.activateFile(root, tab.path);
                }}
                onKeep={() => promoteFileTab(root, tab.path)}
                onClose={(targets) => void closeGuarded(controller, root, targets)}
              />
            ))}
      </div>
      {overflow.overflowing ? (
        <>
          <ScrollArrow
            label="Scroll tabs left"
            icon={ArrowLeft01Icon}
            disabled={overflow.atStart}
            onPress={() => scrollTabs(-1)}
          />
          <ScrollArrow
            label="Scroll tabs right"
            icon={ArrowRight01Icon}
            disabled={overflow.atEnd}
            onPress={() => scrollTabs(1)}
          />
        </>
      ) : null}
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open a file"
              className="text-(--text-muted)"
              onClick={selectDockExplorer}
            />
          }
        >
          <DeckIcon icon={PlusSignIcon} />
        </TooltipTrigger>
        <TooltipContent side="bottom">Open a file</TooltipContent>
      </Tooltip>
      <Tooltip>
        {/* A disabled button takes no pointer events, so the span carries the tooltip. */}
        <TooltipTrigger render={<span className="shrink-0" />}>
          <Button
            variant="ghost"
            size="icon"
            aria-label={maximized ? "Restore the panel width" : "Widen the panel"}
            aria-pressed={maximized}
            disabled={!maximized && !canWiden}
            className="text-(--text-muted)"
            onClick={toggleDockMaximized}
          >
            <DeckIcon icon={maximized ? ArrowShrink01Icon : ArrowExpand01Icon} />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {maximized
            ? "Restore the panel width"
            : canWiden
              ? "Widen the panel"
              : "The window is too narrow to widen the panel"}
        </TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={closeLabel}
              className="shrink-0 text-(--text-muted)"
              onClick={onClose}
            />
          }
        >
          <DeckIcon icon={ArrowRight01Icon} />
        </TooltipTrigger>
        <TooltipContent side="left">
          {closeLabel}
          {closeChord === null ? null : <Kbd>{closeChord}</Kbd>}
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

function ScrollArrow({
  label,
  icon,
  disabled,
  onPress,
}: {
  readonly label: string;
  readonly icon: DeckGlyph;
  readonly disabled: boolean;
  onPress(): void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            disabled={disabled}
            className="shrink-0 text-(--text-muted)"
            onClick={onPress}
          />
        }
      >
        <DeckIcon icon={icon} />
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

/** One of the four always-shown view icons: a 28 box holding a 16 glyph, the selected one washed. */
function ViewIcon({
  label,
  icon,
  pressed,
  onPress,
}: {
  readonly label: string;
  readonly icon: DeckGlyph;
  readonly pressed: boolean;
  onPress(): void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            aria-pressed={pressed}
            className={
              pressed
                ? "bg-(--tab-active-bg) text-(--text-primary) hover:bg-(--tab-active-bg) focus-visible:bg-(--tab-active-focus-bg)"
                : "text-(--text-muted)"
            }
            onClick={onPress}
          />
        }
      >
        <DeckIcon icon={icon} />
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}
