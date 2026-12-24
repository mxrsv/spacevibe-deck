// @vitest-environment jsdom
import {
  CancelSquareIcon,
  Folder01Icon,
  Settings02Icon,
  SquareSplitHorizontalIcon,
} from "@hugeicons/core-free-icons";
import { render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { railCardMenuOpen } from "../../chrome/events";
import { byRole, press, settle, waitUntil } from "../controls/preset-test-kit";
import { FeatureToolbar } from "./feature-toolbar";
import type { ToolbarItem } from "./toolbar-item";

/**
 * What the design promises about the toolbar that a screenshot cannot show:
 * that the same tooltip answers to the pointer and to the keyboard, that an
 * unavailable action stays reachable while refusing to run, and that an
 * action which overflows keeps its name, its chord and its command path.
 */

type ResizeCallback = () => void;

let resizeCallbacks: ResizeCallback[] = [];

class StubResizeObserver {
  constructor(callback: ResizeCallback) {
    resizeCallbacks.push(callback);
  }
  observe(): void {}
  disconnect(): void {}
}

describe("FeatureToolbar", () => {
  let host: HTMLDivElement;

  beforeEach(() => {
    resizeCallbacks = [];
    globalThis.ResizeObserver = StubResizeObserver as unknown as typeof ResizeObserver;
    host = document.createElement("div");
    document.body.appendChild(host);
  });

  afterEach(() => {
    act(() => render(null, host));
    host.remove();
  });

  const activations = {
    explorer: vi.fn(),
    split: vi.fn(),
    close: vi.fn(),
    settings: vi.fn(),
  };

  function items(): readonly ToolbarItem[] {
    return [
      {
        id: "explorer",
        label: "Explorer",
        icon: Folder01Icon,
        group: "tools",
        shortcut: "⌘⇧E",
        state: { kind: "active" },
        overflowOrder: null,
        toggles: "pressed",
        onActivate: activations.explorer,
      },
      {
        id: "split-row",
        label: "Split Vertically",
        icon: SquareSplitHorizontalIcon,
        group: "pane",
        shortcut: "⌘D",
        state: { kind: "idle" },
        overflowOrder: 2,
        onActivate: activations.split,
      },
      {
        id: "close-pane",
        label: "Close Pane",
        icon: CancelSquareIcon,
        group: "pane",
        shortcut: "⌘W",
        state: { kind: "unavailable", reason: "only one pane is open" },
        overflowOrder: 1,
        onActivate: activations.close,
      },
      {
        id: "settings",
        label: "Settings",
        icon: Settings02Icon,
        group: "global",
        shortcut: "⌘,",
        state: { kind: "idle" },
        overflowOrder: null,
        toggles: "pressed",
        onActivate: activations.settings,
      },
    ];
  }

  function mount(): void {
    act(() => render(<FeatureToolbar items={items()} />, host));
  }

  const button = (name: string): HTMLButtonElement => {
    const found = Array.from(host.querySelectorAll("button")).find(
      (candidate) => candidate.getAttribute("aria-label") === name,
    );
    if (found === undefined) {
      throw new Error(`no control named ${name}`);
    }
    return found;
  };

  /** jsdom lays nothing out, so the observed width is supplied here. */
  function resizeTo(width: number): void {
    const root = host.querySelector(".ftoolbar");
    if (root === null) {
      throw new Error("no toolbar");
    }
    Object.defineProperty(root, "clientWidth", {
      value: width,
      configurable: true,
    });
    act(() => {
      for (const callback of resizeCallbacks) {
        callback();
      }
    });
  }

  const tip = (): HTMLElement | null => host.querySelector(".action-tip");

  beforeEach(() => {
    for (const spy of Object.values(activations)) {
      spy.mockClear();
    }
  });

  it("draws one control per action, with Settings rightmost", () => {
    mount();
    const names = Array.from(host.querySelectorAll("button")).map((control) =>
      control.getAttribute("aria-label"),
    );
    expect(names).toEqual(["Explorer", "Split Vertically", "Close Pane", "Settings"]);
  });

  it("separates the groups it drew, and only those", () => {
    mount();
    // tools | pane | global — two boundaries, so two hairlines.
    expect(host.querySelectorAll(".tabbar__sep")).toHaveLength(2);
  });

  it("shows the name and the chord on hover, and takes them away again", () => {
    mount();
    act(() => {
      button("Explorer").dispatchEvent(new Event("pointerenter"));
    });
    expect(tip()?.textContent).toContain("Explorer");
    expect(host.querySelector(".action-tip__kbd")?.textContent).toBe("⌘⇧E");
    expect(button("Explorer").getAttribute("aria-describedby")).toBe(tip()?.id ?? null);

    act(() => {
      button("Explorer").dispatchEvent(new Event("pointerleave"));
    });
    expect(tip()).toBeNull();
  });

  it("shows the same tooltip on keyboard focus, and keeps it while focused", () => {
    mount();
    act(() => button("Split Vertically").focus());
    expect(tip()?.textContent).toContain("Split Vertically");

    // The pointer crossing a focused control must not steal the description.
    act(() => {
      button("Split Vertically").dispatchEvent(new Event("pointerleave"));
    });
    expect(tip()).not.toBeNull();

    act(() => button("Split Vertically").blur());
    expect(tip()).toBeNull();
  });

  it("states why an unavailable action cannot run, instead of a chord", () => {
    mount();
    act(() => {
      button("Close Pane").dispatchEvent(new Event("pointerenter"));
    });
    expect(host.querySelector(".action-tip__reason")?.textContent).toBe("only one pane is open");
    expect(host.querySelector(".action-tip__kbd")).toBeNull();
  });

  it("leaves an unavailable action focusable but refuses to run it", () => {
    mount();
    const control = button("Close Pane");
    expect(control.getAttribute("aria-disabled")).toBe("true");
    expect(control.disabled).toBe(false);

    act(() => control.click());
    expect(activations.close).not.toHaveBeenCalled();

    act(() => control.focus());
    expect(document.activeElement).toBe(control);
  });

  it("runs an available action through its own command path", () => {
    mount();
    act(() => button("Explorer").click());
    expect(activations.explorer).toHaveBeenCalledTimes(1);
  });

  /** Base UI mounts the popup after the press and unmounts it after a timer, so both are awaited. */
  async function openMore(): Promise<void> {
    await act(async () => {
      button("More actions").click();
    });
    await waitUntil(() => byRole("menu") !== null);
  }
  const menuRows = (): HTMLElement[] => [
    ...document.body.querySelectorAll<HTMLElement>('[role="menuitem"]'),
  ];
  const labelOf = (row: HTMLElement): string | undefined =>
    row.querySelector(":scope > .stage-menu__label")?.textContent ?? undefined;
  const chordOf = (row: HTMLElement): string | undefined =>
    row.querySelector('[data-slot="kbd"]')?.textContent ?? undefined;

  it("moves what does not fit into More, keeping name, chord and handler", async () => {
    mount();
    resizeTo(80);

    // What is left in the bar, and where More sits: immediately before the
    // action the design pins rightmost.
    expect(
      Array.from(host.querySelectorAll(".ftoolbar__slot button")).map((control) =>
        control.getAttribute("aria-label"),
      ),
    ).toEqual(["Explorer", "More actions", "Settings"]);

    await openMore();

    const rows = menuRows();
    expect(rows.map(labelOf)).toEqual(["Split Vertically", "Close Pane"]);
    // A toggle that is on keeps its wash in the menu (DL-21.8); the idle rows carry none.
    expect(rows.map((row) => row.classList.contains("is-active"))).toEqual([false, false]);
    // RCP-13: the chord is one badge, not bare text.
    expect(chordOf(rows[0])).toBe("⌘D");
    // An action that cannot run keeps its row, says why in the chord's place and does not run.
    expect(rows[1].hasAttribute("data-disabled")).toBe(true);
    expect(chordOf(rows[1])).toBeUndefined();
    expect(rows[1].textContent).toContain("only one pane is open");
    await act(async () => rows[1].click());
    expect(activations.close).not.toHaveBeenCalled();

    await act(async () => rows[0].click());
    expect(activations.split).toHaveBeenCalledTimes(1);
    await waitUntil(() => byRole("menu") === null);
  });

  // The shipping projection hands every action to `pinnedMenu` (DL-23.8), so
  // the bar itself draws no groups at all. `More` used to be rendered from
  // inside the group loop, which meant an empty bar rendered nothing — the
  // toolbar would have disappeared rather than collapsed.
  it("still draws More when the bar itself has no controls", async () => {
    act(() => render(<FeatureToolbar items={[]} pinnedMenu={items()} />, host));

    expect(
      Array.from(host.querySelectorAll(".ftoolbar__slot button")).map((control) =>
        control.getAttribute("aria-label"),
      ),
    ).toEqual(["More actions"]);
    expect(host.querySelectorAll(".tabbar__sep")).toHaveLength(0);

    await openMore();
    expect(menuRows().map(labelOf)).toEqual([
      "Explorer",
      "Split Vertically",
      "Close Pane",
      "Settings",
    ]);
    // Explorer is on, so its row keeps the selection wash (DL-21.8); the others carry none.
    expect(menuRows().map((row) => row.classList.contains("is-active"))).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });

  it("parts the groups by a gap, not a line, and names More in a tooltip until it opens", async () => {
    act(() => render(<FeatureToolbar items={[]} pinnedMenu={items()} />, host));
    act(() => {
      button("More actions").dispatchEvent(new Event("pointerenter"));
    });
    expect(tip()?.textContent).toContain("More actions");

    await openMore();
    expect(tip()).toBeNull();
    // tools | pane | global: two boundaries, two gaps (RCP-12), no separator line.
    expect(document.body.querySelectorAll('[data-slot="dropdown-menu-gap"]')).toHaveLength(2);
    expect(document.body.querySelector('[data-slot="dropdown-menu-separator"]')).toBeNull();
  });

  it("closes More on Escape and returns focus to the trigger", async () => {
    mount();
    resizeTo(80);
    await openMore();
    expect(byRole("menu")).not.toBeNull();

    await press(byRole("menu")!, { key: "Escape" });
    await waitUntil(() => byRole("menu") === null);
    await waitUntil(() => document.activeElement === button("More actions"));
  });

  it("hides the browser's native view while it is open, and only then", async () => {
    // An earlier test's release is still pending on a real timer.
    railCardMenuOpen.value = false;
    mount();
    resizeTo(80);

    await openMore();
    expect(railCardMenuOpen.value).toBe(true);

    await press(byRole("menu")!, { key: "Escape" });
    // Released after a short delay, so one menu closing as another opens hides the view once.
    await waitUntil(() => !railCardMenuOpen.value);
  });

  it("leaves the focus to the surface a global row opens, as Prompts and Settings take it", async () => {
    const settings = items().find((item) => item.id === "settings")!;
    act(() => render(<FeatureToolbar items={[]} pinnedMenu={[settings]} />, host));

    await openMore();
    await act(async () => menuRows()[0].click());
    await waitUntil(() => byRole("menu") === null);
    await settle(50);

    expect(activations.settings).toHaveBeenCalledTimes(1);
    expect(document.activeElement).not.toBe(button("More actions"));
  });

  it("returns focus to the More trigger when activating a row", async () => {
    mount();
    resizeTo(80);
    await openMore();

    await act(async () => menuRows()[0].click());
    await waitUntil(() => byRole("menu") === null);
    await waitUntil(() => document.activeElement === button("More actions"));
  });
});
