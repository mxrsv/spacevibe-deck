// @vitest-environment jsdom
import { render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shortcutLabel } from "../../lib/shortcut-label";
import type { ActionId } from "../../terminal/action-registry";
import { byRole, waitUntil } from "../controls/preset-test-kit";
import { DeckToolbar, toolbarLabel } from "./deck-toolbar";

/**
 * The shipping projection: registry actions in, `ToolbarItem`s out, both
 * layouts mounting the same element. What matters here is the boundary work —
 * label re-casing (D6), the D7 group contents, unavailable-not-disabled for
 * Prompts, and the two presentation carriers (`iconbtn--gear`, the anchored
 * popover) surviving the move off `ChromeActions`.
 */
describe("DeckToolbar", () => {
  let host: HTMLDivElement;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.appendChild(host);
  });

  // An open `More` menu is a document-level surface; leaving it mounted would
  // let the next test read this test's rows.
  afterEach(() => {
    act(() => render(null, host));
    host.remove();
  });

  const handlers = () => ({
    onToggleBrowser: vi.fn(),
    onSplitRow: vi.fn(),
    onSplitColumn: vi.fn(),
    onToggleExpand: vi.fn(),
    onClosePane: vi.fn(),
    onTogglePrompts: vi.fn(),
    onToggleSettings: vi.fn(),
  });

  function mount(overrides: Record<string, unknown> = {}) {
    const on = handlers();
    act(() =>
      render(
        <DeckToolbar
          browserActive={false}
          // Defaults to the host every release still ships (no `sessions_list`),
          // which is also what keeps the D7 label list below exhaustive.
          settingsOpen={false}
          expandActive={false}
          promptsOpen={false}
          promptsUnavailable={null}
          {...on}
          {...overrides}
        />,
        host,
      ),
    );
    return on;
  }

  const button = (name: string): HTMLButtonElement => {
    const found = Array.from(host.querySelectorAll("button")).find(
      (candidate) => candidate.getAttribute("aria-label") === name,
    );
    if (found === undefined) {
      throw new Error(`no button named ${name}`);
    }
    return found;
  };

  it("re-cases registry labels to sentence case and drops menu ellipses", () => {
    expect(toolbarLabel("split-row")).toBe("Split vertically");
    expect(toolbarLabel("toggle-settings")).toBe("Settings");
    expect(toolbarLabel("toggle-prompts")).toBe("Prompts");
    expect(toolbarLabel("toggle-browser")).toBe("Browser");
    expect(toolbarLabel("toggle-usage")).toBe("Token usage");
    expect(toolbarLabel("toggle-explorer")).toBe("Explorer");
  });

  // Shrunk twice on 2026-08-16. First File explorer, Token usage and Session
  // history left the bar for the docked side panel, which carries its own tab
  // row. Then the pane group moved into `More` (DL-23.8), leaving the bar with
  // exactly one control. Browser, Prompts and Settings never rode here at all:
  // they became rows in the rail's footer (DL-28.3), and top-tab mode stands
  // the same rows up in `More`. Mounting them here too would put a second
  // Prompt Board popover on screen at the same time as the footer's.
  it("draws the More control and nothing else", () => {
    mount();
    const labels = Array.from(host.querySelectorAll("button")).map((b) =>
      b.getAttribute("aria-label"),
    );
    expect(labels).toEqual(["More actions"]);
  });

  it.each([false, true])(
    "shows one Mission Control entry in compact=%s, pressed while it is open",
    (compact) => {
      const onToggle = vi.fn();
      mount({ compact, missionControl: { open: false, onToggle } });
      const buttons = () =>
        Array.from(host.querySelectorAll<HTMLButtonElement>(".agent-view-switch button"));
      expect(buttons().map((button) => button.textContent)).toEqual(["Overview"]);
      expect(buttons()[0].getAttribute("aria-pressed")).toBe("false");
      act(() => buttons()[0].click());
      expect(onToggle).toHaveBeenCalledTimes(1);

      onToggle.mockClear();
      mount({ compact, missionControl: { open: true, onToggle } });
      expect(buttons()[0].getAttribute("aria-pressed")).toBe("true");
      // It fires WHILE pressed: the one button is the way out as well as in.
      act(() => buttons()[0].click());
      expect(onToggle).toHaveBeenCalledTimes(1);
    },
  );

  it("omits the Mission Control entry entirely when none is handed in", () => {
    mount({ missionControl: undefined });
    expect(host.querySelector(".agent-view-switch")).toBeNull();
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
  const menuLabels = (): (string | undefined)[] => menuRows().map(labelOf);

  // MPR-4: the pane actions, a gap, then Browser, Prompts and Settings, named as the mock names
  // them. The registry keeps "Split Vertically" and "Focus Expand" for the native menu.
  const SEVEN = [
    "Split right",
    "Split down",
    "Expand pane",
    "Close pane",
    "Browser",
    "Prompts",
    "Settings",
  ];

  // DL-23.8 (amended): with the rail's tools row on screen `More` still lists all seven, but the
  // Prompt Board popover anchors to the rail, so exactly one of the two renders it.
  it("lists all seven rows while the rail's tools row is mounted, and leaves the popover to the rail", async () => {
    mount({ railToolsMounted: true, promptsOpen: true, promptPopover: <div class="pp" /> });
    await openMore();

    expect(menuLabels()).toEqual(SEVEN);
    expect(document.querySelector(".pp")).toBeNull();
  });

  it("hangs the popover from More when nothing else holds it", () => {
    mount({ compact: true, promptsOpen: true, promptPopover: <div class="pp" /> });
    expect(host.querySelector(".ftoolbar__slot .pp")).not.toBeNull();

    mount({ railToolsMounted: false, promptsOpen: true, promptPopover: <div class="pp" /> });
    expect(host.querySelectorAll(".pp")).toHaveLength(1);
  });

  it.each([{ compact: true }, { railToolsMounted: false }, { railToolsMounted: true }])(
    "keeps all seven rows in More (%o)",
    async (overrides) => {
      mount(overrides);
      await openMore();

      expect(menuLabels()).toEqual(SEVEN);
    },
  );

  it("never trusts the rail in compact mode, even when it is flagged mounted", async () => {
    mount({
      compact: true,
      railToolsMounted: true,
      promptsOpen: true,
      promptPopover: <i class="pp" />,
    });

    expect(host.querySelector(".ftoolbar__slot .pp")).not.toBeNull();
    await openMore();
    expect(menuLabels()).toHaveLength(7);
  });

  it("carries the whole pane group as named rows with one chord badge each", async () => {
    const on = mount();
    await openMore();

    const rows = menuRows();
    expect(rows.map(labelOf)).toEqual(SEVEN);
    // RCP-12: the groups part by one gap, not a line.
    expect(document.body.querySelectorAll('[data-slot="dropdown-menu-gap"]')).toHaveLength(1);
    expect(document.body.querySelector('[data-slot="dropdown-menu-separator"]')).toBeNull();
    // RCP-13: the chord is the registry's, as one badge. The mock's Expand ⌘⇧↵ and Browser ⌘⇧B
    // are not the app's bindings; the row prints what the keymap says.
    const chords = rows.map((row) => row.querySelector('[data-slot="kbd"]')?.textContent);
    expect(chords).toEqual(
      [
        "split-row",
        "split-column",
        "toggle-expand",
        "close-pane",
        "toggle-browser",
        "toggle-prompts",
        "toggle-settings",
      ].map((id) => shortcutLabel(id as ActionId) ?? undefined),
    );

    // A row runs the same callback the icon used to, so the command path the
    // keyboard and the native menu take is untouched by the move.
    await act(async () => rows[3].click());
    expect(on.onClosePane).toHaveBeenCalledTimes(1);
  });

  it("says why Prompts cannot run in the chord's place, and does not run it", async () => {
    const on = mount({ promptsUnavailable: "Open an agent pane first" });
    await openMore();

    const prompts = menuRows()[5];
    expect(labelOf(prompts)).toBe("Prompts");
    expect(prompts.hasAttribute("data-disabled")).toBe(true);
    expect(prompts.textContent).toContain("Open an agent pane first");
    expect(prompts.querySelector('[data-slot="kbd"]')).toBeNull();
    await act(async () => prompts.click());
    expect(on.onTogglePrompts).not.toHaveBeenCalled();
  });

  it("renders no history control on a host without session history", () => {
    const labels = Array.from(host.querySelectorAll("button")).map((b) =>
      b.getAttribute("aria-label"),
    );
    expect(labels).not.toContain("Session history");
  });

  it("hands the window's free width back as a drag surface", () => {
    mount();
    expect(host.querySelector(".ftoolbar__drag")).not.toBeNull();
  });
  // The bar itself must never carry them, in either layout — that is what
  // keeps a second Prompt Board popover off the screen.
  it("never puts the rail's own rows on the bar", () => {
    for (const compact of [true, false]) {
      mount({ compact });
      const labels = Array.from(host.querySelectorAll(".ftoolbar > * button"))
        .map((b) => b.getAttribute("aria-label"))
        .filter((label) => label !== "More actions");
      expect(labels).not.toContain("Prompts");
      expect(labels).not.toContain("Settings");
      expect(labels).not.toContain("Browser");
    }
  });
  // DL-27.26 (amended 2026-10-06): the needs-you chip leads the strip's trailing
  // controls, so it sits next to the toolbar rather than inside the drag filler.
  it("seats the needs-you chip first among the trailing controls", () => {
    mount({
      attention: <button type="button" aria-label="2 need you" />,
      externalApp: <button type="button" aria-label="Open in editor" />,
    });

    const labels = Array.from(host.querySelectorAll(".ftoolbar button")).map((b) =>
      b.getAttribute("aria-label"),
    );
    expect(labels).toEqual(["2 need you", "Open in editor", "More actions"]);
    expect(
      host.querySelector(".ftoolbar__drag")?.nextElementSibling?.getAttribute("aria-label"),
    ).toBe("2 need you");
  });

  // DL-36.1: the dev servers chip follows the needs-you chip, ahead of the
  // external-app button.
  it("seats the dev servers chip after the needs-you chip", () => {
    mount({
      attention: <button type="button" aria-label="2 need you" />,
      devServers: <button type="button" aria-label="Dev servers — 1 running" />,
      externalApp: <button type="button" aria-label="Open in editor" />,
    });

    const labels = Array.from(host.querySelectorAll(".ftoolbar button")).map((b) =>
      b.getAttribute("aria-label"),
    );
    expect(labels).toEqual([
      "2 need you",
      "Dev servers — 1 running",
      "Open in editor",
      "More actions",
    ]);
  });

  it("draws no chip slot when nothing is handed in", () => {
    mount();

    expect(host.querySelector('[aria-label$="need you"]')).toBeNull();
  });
});
