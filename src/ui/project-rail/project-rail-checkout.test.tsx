// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

// The host stubs the rail's import graph reaches, and a `DeckIcon` jsdom can draw.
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
vi.mock("../controls/deck-icon", () => ({
  CHROME_ICON: 13,
  GLYPH_INLINE: 12,
  GLYPH_ROW: 14,
  GLYPH_FEATURE: 16,
  ROW_ICON: 14,
  FEATURE_ICON: 15,
  DeckIcon: ({ size }: { readonly size: number }) => <span data-deck-icon-size={size} />,
}));

// `pinHost` turns every switch on; the launcher's is pinned apart so both menus stay testable.
const stage = vi.hoisted(() => ({ on: false }));
vi.mock("../../launcher/stage-launcher-enabled", () => ({ stageLauncherEnabled: () => stage.on }));

import { WORKSPACES_VERSION } from "../../lib/workspace-recents";
import { workspacesData } from "../../open-board/workspaces-store";
import { tabViews } from "../../terminal/tabs-store";
import { setRailQuery } from "./project-rail-state";
import type { CardActions } from "../worktree-card-menus";
import {
  activate,
  click,
  closeMenu,
  host,
  installRailHarness,
  item,
  menuLabels,
  mount,
  openMenuByRightClick,
  pick,
  pinHost,
  settle,
  unmount,
  workday,
} from "./project-rail-test-kit";

installRailHarness();

beforeEach(() => {
  pinHost(true);
  stage.on = false;
});

const MAIN = "/r/.git";

function actions(over: Partial<CardActions> = {}): CardActions {
  return {
    agents: [{ id: "claude", label: "Claude Code", detail: "claude" }],
    agentsResolved: true,
    onRunAgent: vi.fn(),
    onSplitHere: vi.fn(),
    onOpenShell: vi.fn(),
    onOpenAgentLauncher: vi.fn(),
    ...over,
  };
}

/**
 * Nothing of the repository is open, and history remembers two of its checkouts: the project
 * stands on the rail as a remembered cluster whose checkouts have no rows.
 */
function rememberedRepository(): void {
  tabViews.value = workday().filter((view) => view.key >= 3);
  workspacesData.value = {
    version: WORKSPACES_VERSION,
    recents: [
      { path: "/r/main", lastOpenedAt: 4 },
      { path: "/r/side", lastOpenedAt: 3 },
      { path: "/w/api", lastOpenedAt: 2 },
    ],
  };
}

const sideLine = () => host.querySelector<HTMLElement>('[data-rail-item="checkout:/r/side"]');

describe("rowless checkout", () => {
  it("draws a line for a linked worktree even with nothing open, never for the primary checkout", async () => {
    mount({ cardActions: actions() });
    await settle();
    // `side` holds a row, so its label line nests it; the primary checkout has none (MPR-3).
    expect(host.querySelectorAll("[data-rail-checkout]")).toHaveLength(1);
    expect(sideLine()?.querySelector("[data-rail-checkout]")?.getAttribute("aria-label")).toBe(
      "Focus main · side",
    );

    unmount();
    rememberedRepository();
    mount({ cardActions: actions() });
    await settle();
    const section = sideLine()?.closest("section");
    expect(section?.querySelectorAll("[data-rail-checkout]")).toHaveLength(1);
    expect(sideLine()?.querySelector("[data-rail-checkout]")?.getAttribute("aria-label")).toBe(
      "New agent in main · side",
    );
  });

  it("nests a linked worktree's rows under its label line, indented like it", async () => {
    mount({ cardActions: actions() });
    await settle();

    const side = sideLine();
    // The label line is followed by the worktree's own row, not the primary checkout's.
    expect(side?.nextElementSibling?.getAttribute("data-rail-item")).toBe("pane:21");
    const nested = side?.nextElementSibling?.querySelector("[data-rail-row]");
    expect(nested?.className).toContain("pl-(--space-16)");
    expect(side?.querySelector("[data-rail-checkout]")?.className).toContain("pl-(--space-16)");
    expect(
      host.querySelector('[data-rail-item="pane:11"] [data-rail-row]')?.className,
    ).not.toContain("pl-(--space-16)");
  });

  it("opens the launch page on it when pressed", async () => {
    const cardActions = actions();
    rememberedRepository();
    mount({ cardActions });
    await settle();

    click(sideLine()?.querySelector("[data-rail-checkout]"));
    expect(cardActions.onOpenAgentLauncher).toHaveBeenCalledExactlyOnceWith("/r/side");
  });

  it("offers the shipped checkout menu on right-click and the hover button, calling its handlers", async () => {
    const cardActions = actions();
    rememberedRepository();
    mount({ cardActions });
    await settle();

    expect(await openMenuByRightClick("checkout:/r/side")).toBe(true);
    expect(menuLabels()).toEqual(["Claude Code", "Open shell", "New split here"]);
    await closeMenu();

    await activate(sideLine()?.querySelector('button[aria-label^="Actions for"]'));
    expect(menuLabels()).toEqual(["Claude Code", "Open shell", "New split here"]);
    await pick("Claude Code");
    expect(cardActions.onRunAgent).toHaveBeenCalledExactlyOnceWith("claude", "/r/side");

    await openMenuByRightClick("checkout:/r/side");
    await pick("Open shell");
    expect(cardActions.onOpenShell).toHaveBeenCalledExactlyOnceWith("/r/side");

    await openMenuByRightClick("checkout:/r/side");
    await pick("New split here");
    expect(cardActions.onSplitHere).toHaveBeenCalledExactlyOnceWith("/r/side");
  });

  it("points at Settings when no quick agent is available", async () => {
    const onManageAgents = vi.fn();
    rememberedRepository();
    mount({ cardActions: actions({ agents: [], onManageAgents }) });
    await settle();

    await openMenuByRightClick("checkout:/r/side");
    expect(menuLabels()).toEqual(["Choose quick agents", "Open shell", "New split here"]);
    await pick("Choose quick agents");
    expect(onManageAgents).toHaveBeenCalledOnce();
  });

  describe("with the stage launcher on (LCH-4)", () => {
    beforeEach(() => {
      stage.on = true;
    });

    it("replaces the per-agent list with one New agent… item that opens the launcher", async () => {
      const cardActions = actions();
      rememberedRepository();
      mount({ cardActions });
      await settle();

      expect(await openMenuByRightClick("checkout:/r/side")).toBe(true);
      expect(menuLabels()).toEqual(["New agent…", "Open shell", "New split here"]);
      await closeMenu();

      await activate(sideLine()?.querySelector('button[aria-label^="Actions for"]'));
      expect(menuLabels()).toEqual(["New agent…", "Open shell", "New split here"]);
      await pick("New agent…");
      expect(cardActions.onOpenAgentLauncher).toHaveBeenCalledExactlyOnceWith("/r/side");
      expect(cardActions.onRunAgent).not.toHaveBeenCalled();
    });

    it("keeps the one New agent… item when no quick agent is available", async () => {
      rememberedRepository();
      mount({ cardActions: actions({ agents: [], onManageAgents: vi.fn() }) });
      await settle();

      await openMenuByRightClick("checkout:/r/side");
      expect(menuLabels()).toEqual(["New agent…", "Open shell", "New split here"]);
    });
  });

  it("is left out while a search is set", async () => {
    rememberedRepository();
    mount({ cardActions: actions() });
    await settle();
    expect(sideLine()).not.toBeNull();

    const field = host.querySelector<HTMLInputElement>("input[data-rail-search]");
    await activate(field);
    field?.focus();
    setRailQuery("api");
    await settle();
    expect(sideLine()).toBeNull();
  });
});

describe("row menu: New here", () => {
  it("runs the same handlers on the row's checkout", async () => {
    const cardActions = actions();
    mount({ cardActions });
    await settle();

    await openMenuByRightClick("pane:21");
    expect(menuLabels()).toContain("New here");
    await activate(
      document.body.querySelector<HTMLElement>('[data-slot="dropdown-menu-sub-trigger"]'),
    );
    await pick("Open shell");
    expect(cardActions.onOpenShell).toHaveBeenCalledExactlyOnceWith("/r/side");
  });
});

describe("project header press", () => {
  it("focuses the project's active checkout and folds it", async () => {
    const onFocusPane = vi.fn();
    mount({ onFocusPane, cardActions: actions() });
    await settle();

    click(item(`project:${MAIN}`)?.querySelector("[data-rail-project]"));
    // The workday's keyboard stands in the first tab of this repository.
    expect(onFocusPane).toHaveBeenCalledOnce();
    expect(
      item(`project:${MAIN}`)?.querySelector("[data-rail-project]")?.getAttribute("aria-expanded"),
    ).toBe("false");
  });
});
