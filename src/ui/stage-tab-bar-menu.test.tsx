// @vitest-environment jsdom
/**
 * The stage tab bar's state mark (RCP-15) and its tab menu (MPR-4): what a tab says about its
 * agent, and what the menu offers and badges.
 */
import { act } from "preact/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { activeTabIndex, tabViews, type PaneView } from "../terminal/tabs-store";
import { nextOpenSequence } from "../lib/open-sequence";
import {
  menuItems,
  mount,
  mountPoint,
  openMenu,
  pane,
  tab,
  tabs,
  useStageTabBarHarness,
} from "./stage-tab-bar-test-kit";

useStageTabBarHarness();

describe("the state mark", () => {
  const withPane = (overrides: Partial<PaneView>): void => {
    tabViews.value = [
      tab({ key: 1, name: "Alpha", agents: ["claude"], panes: [pane(1, overrides)] }),
    ];
  };
  const mark = (): HTMLElement | null => mountPoint().querySelector<HTMLElement>(".state-mark");

  it.each([
    ["a pending question", { attention: "requested" as const }, "needs-input", "needs you"],
    ["a failure", { attention: "error" as const }, "failed", "failed"],
    ["a finished run nobody opened", { attention: "completed" as const }, "unread", "unread"],
    ["a working agent", { phase: "working" as const }, "working", "working"],
  ])("marks %s and says it in the tab's name", (_label, overrides, state, word) => {
    withPane(overrides);
    mount("bar");
    expect(mark()?.getAttribute("data-state")).toBe(state);
    expect(tabs()[0]!.getAttribute("aria-label")).toBe(`Alpha, ${word}`);
  });

  it("leaves the slot empty for a quiet agent", () => {
    withPane({ hasRun: true });
    mount("bar");
    expect(mark()).toBeNull();
  });

  it("tints only the tab that needs the user", () => {
    withPane({ attention: "requested" });
    mount("bar");
    expect(tabs()[0]!.classList.contains("is-needs")).toBe(true);
    act(() => {
      withPane({ attention: "error" });
    });
    expect(tabs()[0]!.classList.contains("is-needs")).toBe(false);
  });

  it("speaks for the pane the rail row speaks for in a split tab", () => {
    tabViews.value = [
      tab({
        key: 1,
        name: "Alpha",
        agents: ["claude", "codex"],
        panes: [pane(1, { phase: "working" }), pane(2, { attention: "error" })],
      }),
    ];
    mount("bar");
    expect(mark()?.getAttribute("data-state")).toBe("failed");
  });
});

describe("the tab menu", () => {
  beforeEach(() => {
    tabViews.value = [
      tab({ key: 1, name: "Alpha", openedAt: nextOpenSequence() }),
      tab({ key: 2, name: "Beta", openedAt: nextOpenSequence() }),
    ];
    activeTabIndex.value = 0;
  });

  it("lists Pin, Close, Close Others and Close to the Right, with no separator", () => {
    mount("bar");
    openMenu("Alpha");
    expect(menuItems().map((el) => el.textContent?.replace(/⌘.*/, ""))).toEqual([
      "Pin",
      "Close",
      "Close Others",
      "Close to the Right",
    ]);
    expect(document.querySelector('[role="separator"]')).toBeNull();
    expect(document.querySelector(".tab-strip-menu--flush")).not.toBeNull();
  });

  it("disables Pin for a terminal tab and Close to the Right on the last one", () => {
    mount("bar");
    openMenu("Beta");
    const byLabel = (label: string) => menuItems().find((el) => el.textContent === label)!;
    expect(byLabel("Pin").disabled).toBe(true);
    expect(byLabel("Close to the Right").disabled).toBe(true);
    expect(byLabel("Close Others").disabled).toBe(false);
  });

  it("badges Close with one chord only on the tab on the stage", () => {
    mount("bar");
    openMenu("Alpha");
    const badges = (): string[] =>
      [...document.querySelectorAll('[role="menuitem"] kbd')].map((el) => el.textContent ?? "");
    expect(badges()).toEqual(["⌘⇧W"]);
    act(() => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    openMenu("Beta");
    expect(badges()).toEqual([]);
  });

  it("closes the other tabs through the one Busy guard", async () => {
    const closeTabs = vi.fn(async () => true);
    mount("bar", { onCloseTabs: closeTabs });
    openMenu("Alpha");
    await act(async () => {
      menuItems()
        .find((el) => el.textContent === "Close Others")!
        .click();
    });
    expect(closeTabs).toHaveBeenCalledExactlyOnceWith([1]);
  });
});
