// @vitest-environment jsdom
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The same host stubs `agent-rail.test.tsx` needs: the rail's import graph reaches the host.
vi.mock("../../host/store-host", () => ({
  Store: {
    load: vi.fn(async () => ({
      get: vi.fn(async () => undefined),
      set: vi.fn(async () => {}),
      save: vi.fn(async () => {}),
    })),
  },
}));
vi.mock("../../host/dialog-host", () => ({ open: vi.fn(async () => null) }));
vi.mock("../../host/bridge", () => ({ invoke: vi.fn(async () => null) }));
vi.mock("../../terminal/file-drop", () => ({
  installFileDrop: vi.fn(async () => () => {}),
}));
// Phosphor components are React `forwardRef` objects that jsdom cannot use as a tag.
vi.mock("../controls/deck-icon", () => ({
  CHROME_ICON: 13,
  GLYPH_INLINE: 12,
  GLYPH_ROW: 14,
  GLYPH_FEATURE: 16,
  ROW_ICON: 14,
  FEATURE_ICON: 15,
  DeckIcon: ({ size }: { readonly size: number }) => <span data-deck-icon-size={size} />,
}));

// `pinHost` turns every switch on; the launcher's is pinned apart so the shipped empty state stays testable.
const stage = vi.hoisted(() => ({ on: false }));
vi.mock("../../launcher/stage-launcher-enabled", () => ({ stageLauncherEnabled: () => stage.on }));

import { activeTabIndex, tabViews } from "../../terminal/tabs-store";
import { resetDesktopEnvironmentForTests } from "../../lib/platform";
import { MAX_RECENTS, WORKSPACES_VERSION } from "../../lib/workspace-recents";
import { workspacesData } from "../../open-board/workspaces-store";
import { paneTails } from "../../terminal/session-tail-store";
import { archiveItem, setRailGrouping, setRailQuery, showArchived } from "./project-rail-state";
import {
  click,
  headers,
  host,
  installRailHarness,
  MINUTE,
  mount,
  names,
  NOW,
  pane,
  pinHost,
  press,
  row,
  rows,
  settle,
  tab,
  text,
  unmount,
  workday,
  workdayFocusing,
} from "./project-rail-test-kit";

installRailHarness();

describe("AgentRail behind the projectRail switch", () => {
  it("keeps the shipped cluster list while the switch is off", async () => {
    pinHost(false);
    mount();
    await settle();

    expect(host.querySelectorAll(".asr-cluster").length).toBeGreaterThan(0);
    expect(rows()).toHaveLength(0);
  });

  it("replaces the cluster list and the create row when the switch is on", async () => {
    pinHost(true);
    mount({ footer: <div data-testid="footer" /> });
    await settle();

    expect(host.querySelector(".asr-cluster")).toBeNull();
    expect(rows()).toHaveLength(5);
    // The controls strip stands where the create row stood; the footer and the nav that
    // places them are still the old ones.
    expect(host.querySelector(".rail-create")).toBeNull();
    expect(host.querySelector('input[aria-label="Search sessions"]')).not.toBeNull();
    expect(host.querySelector("nav.asr-rail--mounted")).not.toBeNull();
    expect(host.querySelector("[data-testid=footer]")).not.toBeNull();
  });

  it("keeps the shipped create row while the switch is off", async () => {
    pinHost(false);
    mount();
    await settle();

    expect(host.querySelector(".rail-create")).not.toBeNull();
    expect(host.querySelector('input[aria-label="Search sessions"]')).toBeNull();
  });

  it("draws no avatar column when collapsed with the switch on: the rail stays mounted for the stylesheet to hide", async () => {
    pinHost(true);
    mount({ collapsed: true });
    await settle();

    expect(host.querySelector(".asr-rail--column")).toBeNull();
    expect(rows().length).toBeGreaterThan(0);
  });

  it("keeps the avatar column when collapsed with the switch off", async () => {
    pinHost(false);
    mount({ collapsed: true });
    await settle();

    expect(host.querySelector(".asr-rail--column")).not.toBeNull();
    expect(rows()).toHaveLength(0);
  });

  it("raises the same callback with the same arguments as the shipped rows", async () => {
    // Shipped rows are found by what they open; the new list orders them its own way.
    const oldRow = (id: string) =>
      id.startsWith("shell")
        ? host.querySelector('.asr-card__row[data-kind="shell"] .asr-card__hit')
        : host.querySelector(`.asr-card__row[data-pane-id="${id.slice(5)}"] .asr-card__hit`);
    const ids = ["pane:11", "pane:12", "pane:21", "pane:31", "shell:4"];
    const pressed = async (development: boolean, find: (id: string) => Element | null) => {
      pinHost(development);
      const onFocusPane = vi.fn();
      const onSelectTab = vi.fn();
      mount({ onFocusPane, onSelectTab });
      await settle();
      const calls = ids.map((id) => {
        onFocusPane.mockClear();
        onSelectTab.mockClear();
        click(find(id));
        return [onFocusPane.mock.calls, onSelectTab.mock.calls];
      });
      unmount();
      resetDesktopEnvironmentForTests();
      return calls;
    };

    const shipped = await pressed(false, oldRow);
    const projectFirst = await pressed(true, row);

    expect(projectFirst).toEqual(shipped);
    expect(shipped[0]).toEqual([[[0, 11]], []]);
    expect(shipped[4]).toEqual([[], [[3]]]);
  });
});

describe("what a live row prints", () => {
  beforeEach(() => {
    pinHost(true);
  });
  const meta = (id: string) => row(id)?.querySelector("span.text-xs");

  it("ends bare: no age, which only a quiet row has", async () => {
    mount();
    await settle();

    for (const id of ["pane:11", "pane:12", "pane:21", "pane:31"]) {
      expect(text(row(id))).not.toMatch(/\d+[mhd]\b|\bnow\b/);
    }
  });

  it("states the question, the failure and the unread finish under the title, each with its glyph", async () => {
    mount();
    await settle();

    // Nothing was said yet, so each prints the state word the rail already uses.
    expect(text(meta("pane:11"))).toBe("Needs you");
    expect(meta("pane:11")?.querySelector('[data-deck-icon-size="12"]')).not.toBeNull();
    expect(text(meta("pane:31"))).toBe("Failed");
    expect(text(meta("pane:21"))).toBe("Finished");
  });

  it("prints the agent's newest turn when the tab is named and the first line is not that turn", async () => {
    tabViews.value = workday().map((view) =>
      view.key === 1 || view.key === 3 ? { ...view, name: `tab ${view.key}` } : view,
    );
    paneTails.value = new Map([
      [11, "Which radius should win?"],
      [31, "Tests failed: 2"],
    ]);
    mount();
    await settle();

    expect(text(row("pane:11")?.querySelector("span.truncate"))).toBe("tab 1");
    expect(text(meta("pane:11"))).toBe("Which radius should win?");
    expect(text(meta("pane:31"))).toBe("Tests failed: 2");
    // A failure reads in fail ink; a question does not.
    expect(meta("pane:31")?.className).toContain("text-(--ink-fail)");
    expect(meta("pane:11")?.className).not.toContain("text-(--ink-fail)");
  });

  it("keeps the branch line for a working row, and for every row of a flat list", async () => {
    mount();
    await settle();
    expect(text(meta("pane:12"))).toContain("main");

    act(() => setRailGrouping("status"));
    expect(text(meta("pane:11"))).toContain("main");
  });
});

describe("project list", () => {
  beforeEach(() => {
    pinHost(true);
  });

  it("lists every project once, in the order the rail builds them, remembered ones last", async () => {
    mount();
    await settle();

    expect(names()).toEqual(["main", "api", "notes"]);
    expect(
      host.querySelector("section[aria-label=main]")?.querySelectorAll("[data-rail-row]"),
    ).toHaveLength(3);
  });

  it("orders a project's rows newest first within each checkout, a linked worktree's under its label", async () => {
    mount();
    await settle();

    const main = host.querySelector("section[aria-label=main]");
    // The primary checkout's rows sit under the header; the `side` worktree is a label line, and
    // its row nests beneath it (MPR-3, DL-27.28).
    expect(
      [...(main?.querySelectorAll("[data-rail-row],[data-rail-checkout]") ?? [])].map(
        (r) => r.getAttribute("data-rail-row") ?? `label:${r.getAttribute("data-rail-checkout")}`,
      ),
    ).toEqual(["pane:12", "pane:11", "label:/r/side", "pane:21"]);
  });

  it("draws no label line for the primary checkout", async () => {
    mount();
    await settle();

    expect(host.querySelector('[data-rail-checkout="/r/main"]')).toBeNull();
    expect(host.querySelector('[data-rail-checkout="/r/side"]')).not.toBeNull();
  });

  it("folds a project over its rows and unfolds it again", async () => {
    mount();
    await settle();

    const [main] = headers();
    expect(main.getAttribute("aria-expanded")).toBe("true");
    click(main);
    expect(headers()[0].getAttribute("aria-expanded")).toBe("false");
    expect(rows().map((r) => r.dataset.railRow)).toEqual(["pane:31", "shell:4"]);
    click(headers()[0]);
    expect(rows()).toHaveLength(5);
  });

  it("speaks for a folded project with its loudest agent and its count", async () => {
    mount();
    await settle();

    click(headers()[0]);
    // needs-input outranks working and unread in this project.
    const folded = headers()[0];
    expect(folded.querySelector('[data-state="needs-input"]')).not.toBeNull();
    expect(folded.querySelector('[data-state="working"]')).toBeNull();
    expect(text(folded)).toContain("3 sessions, needs you");

    // failed outranks everything, and a shell beside it adds to the count only.
    click(headers()[1]);
    const api = headers()[1];
    expect(api.querySelector('[data-state="failed"]')).not.toBeNull();
    expect(text(api)).toContain("2 sessions, failed");
  });

  it("shows no mark on a folded project nobody is loud in", async () => {
    tabViews.value = [tab({ panes: [pane({ paneId: 11 }), pane({ paneId: 12, hasRun: false })] })];
    mount();
    await settle();

    click(headers()[0]);
    expect(headers()[0].querySelector("[data-state]")).toBeNull();
    expect(text(headers()[0])).toContain("2 sessions");
  });

  it("keeps a remembered project's header alone: no rows and no empty line under it (P1)", async () => {
    mount();
    await settle();

    const notes = host.querySelector("section[aria-label=notes]");
    expect(notes?.querySelectorAll("[data-rail-row]")).toHaveLength(0);
    expect(text(notes)).not.toContain("No sessions");
    expect(text(notes)).toContain("0 sessions");
    expect(notes?.children).toHaveLength(1);
  });

  it("says so when there is nothing to list", async () => {
    tabViews.value = [];
    workspacesData.value = { version: WORKSPACES_VERSION, recents: [] };
    mount();
    await settle();

    expect(headers()).toHaveLength(0);
    expect(text(host.querySelector("section[aria-label='Open agents']"))).toBe("Nothing here");
  });
});

describe("a long workspace history", () => {
  it("lists the newest few remembered projects, as it did when the store held only those", async () => {
    pinHost(true);
    tabViews.value = [];
    workspacesData.value = {
      version: WORKSPACES_VERSION,
      recents: Array.from({ length: 23 }, (_, i) => ({ path: `/w/p${i}`, lastOpenedAt: 100 - i })),
    };
    mount();
    await settle();

    expect(headers()).toHaveLength(MAX_RECENTS);
    expect(names()).toContain("p0");
    expect(names()).not.toContain("p8");
  });
});

describe("the first-run hint (stageLauncher)", () => {
  const empty = () => {
    tabViews.value = [];
    workspacesData.value = { version: WORKSPACES_VERSION, recents: [] };
  };
  const list = () => text(host.querySelector("section[aria-label='Open agents']"));

  beforeEach(() => {
    pinHost(true);
    stage.on = true;
  });
  afterEach(() => {
    stage.on = false;
  });

  it("says where projects will land when there is no project and no live tab", async () => {
    empty();
    mount();
    await settle();

    expect(list()).toBe("Projects you open land here");
    // The mock's empty state: a faint 16 glyph over one centred line.
    expect(
      host.querySelector("section[aria-label='Open agents'] [data-deck-icon-size='16']"),
    ).not.toBeNull();
  });

  it("is gone once a workspace is remembered", async () => {
    tabViews.value = [];
    workspacesData.value = {
      version: WORKSPACES_VERSION,
      recents: [{ path: "/w/api", lastOpenedAt: NOW }],
    };
    mount();
    await settle();

    expect(list()).not.toContain("Projects you open land here");
    expect(headers()).toHaveLength(1);
  });

  it("leaves a search with no match saying so", async () => {
    mount();
    await settle();
    act(() => setRailQuery("zzzz"));
    await settle();

    expect(list()).toContain("No sessions match");
  });
});

describe("row", () => {
  beforeEach(() => {
    pinHost(true);
  });

  it("shows the title, the agent and what it is doing: the branch while it works, a status once it needs you", async () => {
    mount();
    await settle();

    const named = row("pane:21");
    expect(text(named)).toContain("token refresh");
    expect(text(named)).toContain("Finished");
    // The words behind the marks reach the accessible name, inferred ones qualified.
    expect(text(named)).toContain("unread (inferred)");
    expect(text(row("pane:12"))).toContain("Codex, working");
    expect(text(row("pane:12"))).toContain("main");
    expect(row("pane:21")?.querySelector('[data-state="unread"]')).not.toBeNull();
  });

  it("names the folder where git knows no branch, and draws a shell row without an agent", async () => {
    mount();
    await settle();

    const failed = row("pane:31");
    expect(text(failed)).toContain("Failed");
    expect(failed?.querySelector('[data-state="failed"]')).not.toBeNull();
    const shell = row("shell:4");
    expect(text(shell)).toContain("api");
    expect(text(shell)).toContain("shell, idle");
    expect(shell?.querySelector('[data-state="idle"]')).not.toBeNull();
  });

  it("highlights the row that holds the keyboard and no other", async () => {
    tabViews.value = workdayFocusing(2);
    activeTabIndex.value = 1;
    mount();
    await settle();

    expect(rows().filter((r) => r.getAttribute("aria-current") === "true")).toEqual([
      row("pane:21"),
    ]);
  });

  it("keeps a quiet row's age current as the clock ticks, and still while the window is hidden", async () => {
    tabViews.value = [tab({ panes: [pane({ paneId: 11, changedAt: NOW - 4 * MINUTE - 30_000 })] })];
    mount();
    await settle();
    // A live row prints no age; the archived row, which does, is the one the clock moves.
    act(() => {
      archiveItem("pane:11");
      showArchived.value = true;
    });
    expect(text(row("pane:11"))).toContain("4m");

    act(() => {
      vi.advanceTimersByTime(MINUTE);
    });
    expect(text(row("pane:11"))).toContain("5m");

    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    act(() => {
      vi.advanceTimersByTime(10 * MINUTE);
    });
    expect(text(row("pane:11"))).toContain("5m");
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    await settle();
    expect(text(row("pane:11"))).toContain("15m");
  });

  it("stops the clock when the rail unmounts", async () => {
    mount();
    await settle();
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("keyboard", () => {
  beforeEach(() => {
    pinHost(true);
  });

  it("gives Tab one row to land on: the focused row, else the first", async () => {
    mount();
    await settle();
    expect(
      rows()
        .filter((r) => r.tabIndex === 0)
        .map((r) => r.dataset.railRow),
    ).toEqual(["pane:12"]);

    unmount();
    tabViews.value = workdayFocusing(3);
    activeTabIndex.value = 2;
    mount();
    await settle();
    expect(
      rows()
        .filter((r) => r.tabIndex === 0)
        .map((r) => r.dataset.railRow),
    ).toEqual(["pane:31"]);
  });

  it("walks headers and rows with the arrow keys and stops at the ends", async () => {
    mount();
    await settle();
    const stops = [...host.querySelectorAll<HTMLElement>("[data-rail-project],[data-rail-row]")];

    stops[0].focus();
    expect(press(stops[0], "ArrowDown")).toBe(true);
    expect(document.activeElement).toBe(stops[1]);
    expect(press(stops[1], "ArrowUp")).toBe(true);
    expect(document.activeElement).toBe(stops[0]);
    // Past the first stop the key is left to the list's own scrolling.
    expect(press(stops[0], "ArrowUp")).toBe(false);
    expect(document.activeElement).toBe(stops[0]);
    const last = stops[stops.length - 1];
    last.focus();
    expect(press(last, "ArrowDown")).toBe(false);
    expect(document.activeElement).toBe(last);
  });

  it("skips the rows of a folded project", async () => {
    mount();
    await settle();
    click(headers()[0]);
    const folded = headers()[0];
    folded.focus();

    press(folded, "ArrowDown");

    expect(document.activeElement).toBe(headers()[1]);
  });

  it("selects the focused row once on Enter, exactly as a press does", async () => {
    const onFocusPane = vi.fn();
    const onSelectTab = vi.fn();
    mount({ onFocusPane, onSelectTab });
    await settle();

    const target = row("pane:21");
    target?.focus();
    expect(press(target, "Enter")).toBe(true);
    expect(onFocusPane).toHaveBeenCalledExactlyOnceWith(1, 21);

    const shell = row("shell:4");
    press(shell, "Enter");
    expect(onSelectTab).toHaveBeenCalledExactlyOnceWith(3);
  });

  it.each([
    ["ArrowDown", { metaKey: true }],
    ["ArrowUp", { metaKey: true, altKey: true }],
    ["ArrowDown", { ctrlKey: true, shiftKey: true }],
    ["Enter", { metaKey: true, shiftKey: true }],
  ] as const)("leaves the chord %s with %o to the keymap", async (key, modifiers) => {
    const onFocusPane = vi.fn();
    mount({ onFocusPane });
    await settle();
    const target = row("pane:12");
    target?.focus();

    expect(press(target, key, modifiers)).toBe(false);
    expect(document.activeElement).toBe(target);
    expect(onFocusPane).not.toHaveBeenCalled();
  });

  it("leaves Enter on a project header to fold it, and ignores other keys", async () => {
    const onFocusPane = vi.fn();
    mount({ onFocusPane });
    await settle();

    expect(press(headers()[0], "Enter")).toBe(false);
    expect(press(row("pane:12"), "a")).toBe(false);
    expect(onFocusPane).not.toHaveBeenCalled();
  });
});
