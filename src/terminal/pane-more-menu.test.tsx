// @vitest-environment jsdom
import { render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shortcutLabel } from "../lib/shortcut-label";
import { byRole, press, waitUntil } from "../ui/controls/preset-test-kit";
import { PaneMoreMenu } from "./pane-more-menu";
import { registerPaneHeaderActions, type PaneHeaderActionHandlers } from "./pane-header-actions";
vi.mock("../ui/controls/deck-icon", () => ({ DeckIcon: () => null }));

/**
 * The pane header's one "more" button (RCP-20, MPR-4): the pane's own four actions, named as the
 * toolbar's More names them, each acting on the pane whose header holds the button.
 */
describe("PaneMoreMenu", () => {
  let host: HTMLDivElement;
  let unregister = () => {};
  const handlers = (): PaneHeaderActionHandlers => ({
    split: vi.fn(),
    toggleExpand: vi.fn(),
    close: vi.fn(),
  });
  const rows = () => [...document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  const label = (row: HTMLElement) => row.querySelector(":scope > .stage-menu__label")?.textContent;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.append(host);
    act(() => render(<PaneMoreMenu paneId={7} />, host));
  });
  afterEach(() => {
    unregister();
    act(() => render(null, host));
    host.remove();
  });

  async function openMenu() {
    await act(async () => {
      (host.querySelector('button[aria-label="Pane menu"]') as HTMLButtonElement).click();
    });
    await waitUntil(() => byRole("menu") !== null);
  }

  it("lists the pane's four actions as the toolbar's More names them, one chord badge each", async () => {
    await openMenu();

    expect(rows().map(label)).toEqual(["Split right", "Split down", "Expand pane", "Close pane"]);
    expect(rows().map((row) => row.querySelector('[data-slot="kbd"]')?.textContent)).toEqual(
      ["split-row", "split-column", "toggle-expand", "close-pane"].map(
        (id) => shortcutLabel(id as never) ?? undefined,
      ),
    );
  });

  it("acts on the pane whose header holds it, not the focused one", async () => {
    const on = handlers();
    unregister = registerPaneHeaderActions(on);

    await openMenu();
    await act(async () => rows()[0].click());
    expect(on.split).toHaveBeenLastCalledWith(7, "row");

    await openMenu();
    await act(async () => rows()[1].click());
    expect(on.split).toHaveBeenLastCalledWith(7, "column");

    await openMenu();
    await act(async () => rows()[2].click());
    expect(on.toggleExpand).toHaveBeenCalledWith(7);

    await openMenu();
    await act(async () => rows()[3].click());
    expect(on.close).toHaveBeenCalledWith(7);
  });

  it("keeps a press on the button from starting the pane's drag", () => {
    const reached = vi.fn();
    host.addEventListener("pointerdown", reached);
    host.addEventListener("mousedown", reached);
    const more = host.querySelector('button[aria-label="Pane menu"]') as HTMLElement;
    more.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    more.dispatchEvent(new Event("mousedown", { bubbles: true }));
    expect(reached).not.toHaveBeenCalled();
  });

  it("closes on Escape", async () => {
    await openMenu();
    await press(byRole("menu")!, { key: "Escape" });
    await waitUntil(() => byRole("menu") === null);
  });
});
