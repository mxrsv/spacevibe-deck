// @vitest-environment jsdom
/**
 * The flush stage's tab bar (MPR-4, P12). What a tab is, how it closes and how it orders stay with
 * the chips' callbacks, so these tests drive the bar the way a person does and read what it calls
 * and what it draws. The paint is CSS, which jsdom does not load: `src/styles/stage-tab-bar.test.ts`
 * reads the stylesheet. The state mark and the menu are in `stage-tab-bar-menu.test.tsx`, the
 * breadcrumb in `stage-crumbs.test.tsx`.
 */
import { act } from "preact/test-utils";
import { describe, expect, it, vi } from "vitest";
import { activeTabIndex, tabViews } from "../terminal/tabs-store";
import { nextOpenSequence } from "../lib/open-sequence";
import { browserOpen, browserOpenedAt } from "../browser/browser-store";
import { openAgentBoard } from "./agent-board-store";
import {
  mount,
  mountPoint,
  tab,
  tabNamed,
  tabs,
  titles,
  useStageTabBarHarness,
} from "./stage-tab-bar-test-kit";

useStageTabBarHarness();

describe("the stage tab bar", () => {
  it("draws nothing with no tab at all, so the launcher stands alone", () => {
    mount("bar");
    expect(mountPoint().querySelector(".stage-tabbar")).toBeNull();
  });

  it("lists the project's terminal tabs in the rail's order, the selected one marked", () => {
    tabViews.value = [
      tab({ key: 1, name: "Alpha" }),
      tab({ key: 2, name: "Beta" }),
      tab({ key: 3, name: "Elsewhere", workspacePath: "/elsewhere" }),
    ];
    activeTabIndex.value = 1;
    mount("bar");
    expect(titles()).toEqual(["Alpha", "Beta"]);
    expect(tabs().map((el) => el.getAttribute("aria-selected"))).toEqual(["false", "true"]);
  });

  it("selects a tab with a press and closes it from its own close button without selecting it", () => {
    tabViews.value = [tab({ key: 1, name: "Alpha" }), tab({ key: 2, name: "Beta" })];
    const select = vi.fn();
    const close = vi.fn();
    mount("bar", { onSelectTab: select, onCloseTab: close });
    act(() => tabNamed("Beta").click());
    expect(select).toHaveBeenCalledExactlyOnceWith(1);
    select.mockClear();
    act(() => tabNamed("Alpha").querySelector<HTMLButtonElement>(".stage-tab__close")!.click());
    expect(close).toHaveBeenCalledExactlyOnceWith(0);
    expect(select).not.toHaveBeenCalled();
  });

  it("opens a new tab from the + at the end of the bar", () => {
    tabViews.value = [tab({ key: 1, name: "Alpha" })];
    const onNewTab = vi.fn();
    mount("bar", { onNewTab });
    const add = mountPoint().querySelector<HTMLButtonElement>('button[aria-label="New tab"]')!;
    expect(add.closest(".stage-tabbar__tabs")).toBeNull();
    act(() => add.click());
    expect(onNewTab).toHaveBeenCalledOnce();
  });

  it("puts the browser and the board after the terminals, and lets only them be dragged", () => {
    tabViews.value = [tab({ key: 1, name: "Alpha", openedAt: nextOpenSequence() })];
    browserOpen.value = true;
    browserOpenedAt.value = nextOpenSequence();
    openAgentBoard();
    mount("bar");
    expect(titles()).toEqual(["Alpha", "Browser", "Agents"]);
    expect(tabNamed("Alpha").hasAttribute("data-strip-key")).toBe(false);
    expect(tabNamed("Browser").hasAttribute("data-strip-key")).toBe(true);
  });

  it("reorders the browser and the board by pointer, the drag ghost wearing the tab's title", () => {
    tabViews.value = [tab({ key: 1, name: "Alpha", openedAt: nextOpenSequence() })];
    browserOpen.value = true;
    browserOpenedAt.value = nextOpenSequence();
    openAgentBoard();
    const select = vi.fn();
    mount("bar", { onSelectTab: select });
    const row = mountPoint().querySelector<HTMLElement>('.stage-tabbar__tabs[role="tablist"]')!;
    const box = (left: number, width: number) =>
      ({ left, right: left + width, top: 0, bottom: 30, width, height: 30 }) as DOMRect;
    row.getBoundingClientRect = () => box(0, 300);
    tabNamed("Alpha").getBoundingClientRect = () => box(0, 100);
    tabNamed("Browser").getBoundingClientRect = () => box(100, 100);
    tabNamed("Agents").getBoundingClientRect = () => box(200, 100);
    const pointer = (target: EventTarget, type: string, x: number) => {
      const event = new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: 15,
        button: 0,
      });
      Object.defineProperty(event, "pointerId", { value: 1 });
      target.dispatchEvent(event);
    };
    act(() => {
      pointer(tabNamed("Agents").querySelector(".stage-tab__title")!, "pointerdown", 250);
      pointer(window, "pointermove", 110);
    });
    expect(document.querySelector(".tab-strip-ghost")?.textContent).toBe("Agents");
    act(() => {
      pointer(window, "pointerup", 110);
      row.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(titles()).toEqual(["Alpha", "Agents", "Browser"]);
    expect(select).not.toHaveBeenCalled();
  });

  it("keeps the selected tab in view when the row scrolls sideways", () => {
    tabViews.value = [tab({ key: 1, name: "Alpha" }), tab({ key: 2, name: "Beta" })];
    activeTabIndex.value = 0;
    mount("bar");
    const row = mountPoint().querySelector<HTMLElement>(".stage-tabbar__tabs")!;
    const box = (left: number, width: number) =>
      ({ left, right: left + width, top: 0, bottom: 28, width, height: 28 }) as DOMRect;
    row.getBoundingClientRect = () => box(0, 200);
    tabNamed("Beta").getBoundingClientRect = () => box(220, 100);
    row.scrollLeft = 0;
    act(() => {
      activeTabIndex.value = 1;
    });
    expect(row.scrollLeft).toBe(220 + 100 - 200 + 12);
  });
});
