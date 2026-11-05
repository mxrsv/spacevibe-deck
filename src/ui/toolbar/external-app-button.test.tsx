// @vitest-environment jsdom
import { render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ExternalAppChoice } from "../../links/external-app-choices";
import { byRole, press, waitUntil } from "../controls/preset-test-kit";
import { ExternalAppButton } from "./external-app-button";

/**
 * The open-in-app icon split (RCP-3, P18): the target app's own icon opens the workspace, and a
 * caret opens the picker, which is the shared dropdown menu with the chosen app checked.
 */
describe("ExternalAppButton", () => {
  let host: HTMLDivElement;
  const choices: readonly ExternalAppChoice[] = [
    { id: "vscode", label: "VS Code", group: "editor", iconDataUrl: "data:image/png;base64,AA" },
    { id: "cursor", label: "Cursor", group: "editor", iconDataUrl: null },
    { id: "finder", label: "Finder", group: "files", iconDataUrl: null },
  ];
  const onOpen = vi.fn();
  const onSelect = vi.fn();

  beforeEach(() => {
    onOpen.mockClear();
    onSelect.mockClear();
    host = document.createElement("div");
    document.body.append(host);
  });
  afterEach(() => {
    act(() => render(null, host));
    host.remove();
  });

  const mount = (over: Partial<Parameters<typeof ExternalAppButton>[0]> = {}) =>
    act(() =>
      render(
        <ExternalAppButton
          choices={choices}
          selected="vscode"
          workspacePath="/w/deck"
          onOpen={onOpen}
          onSelect={onSelect}
          {...over}
        />,
        host,
      ),
    );
  const caret = () =>
    host.querySelector<HTMLButtonElement>('button[aria-label="Choose which app opens a path"]')!;
  const rows = () => [...document.body.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
  async function openPicker() {
    await act(async () => caret().click());
    await waitUntil(() => byRole("menu") !== null);
  }

  it("draws the app's own icon beside a caret, as a 28 box and a 20 half", () => {
    mount();

    const open = host.querySelector<HTMLButtonElement>('button[aria-label="Open in VS Code"]')!;
    expect(open.querySelector("img")?.getAttribute("src")).toBe("data:image/png;base64,AA");
    expect(open.className).toContain("extapp__open");
    expect(caret().className).toContain("extapp__caret");
    expect(caret().getAttribute("aria-haspopup")).toBe("menu");
  });

  it("opens the workspace, and refuses with a reason when no workspace is open", () => {
    mount();
    act(() => host.querySelector<HTMLButtonElement>('button[aria-label^="Open in"]')!.click());
    expect(onOpen).toHaveBeenCalledTimes(1);

    mount({ workspacePath: null });
    const open = host.querySelector<HTMLButtonElement>('button[aria-label^="Open in"]')!;
    expect(open.getAttribute("aria-disabled")).toBe("true");
    act(() => open.click());
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("is absent when no app is installed", () => {
    mount({ choices: [] });
    expect(host.innerHTML).toBe("");
  });

  it("lists the apps with the chosen one checked, the groups parted by a gap", async () => {
    mount();
    await openPicker();

    expect(rows().map((row) => row.querySelector(".stage-menu__label")?.textContent)).toEqual([
      "VS Code",
      "Cursor",
      "Finder",
    ]);
    expect(rows().map((row) => row.getAttribute("aria-checked"))).toEqual([
      "true",
      "false",
      "false",
    ]);
    // RCP-12: editors | files part by one gap, not a line.
    expect(document.body.querySelectorAll('[data-slot="dropdown-menu-gap"]')).toHaveLength(1);
    expect(document.body.querySelector('[data-slot="dropdown-menu-separator"]')).toBeNull();
  });

  it("writes the choice through onSelect and closes", async () => {
    mount();
    await openPicker();

    await act(async () => rows()[1].click());
    expect(onSelect).toHaveBeenCalledWith("cursor");
    await waitUntil(() => byRole("menu") === null);
  });

  it("closes on Escape", async () => {
    mount();
    await openPicker();

    await press(byRole("menu")!, { key: "Escape" });
    await waitUntil(() => byRole("menu") === null);
  });
});
