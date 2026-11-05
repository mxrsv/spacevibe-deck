/**
 * What the stage tab bar's tests share: the stores reset, a development host (the flush stage is a
 * development build's, `shellStage`), and the strip mounted the way `App` mounts it: the breadcrumb
 * as `part="crumbs"` in the frame row and the tabs as `part="bar"` under it.
 */
import { render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, vi } from "vitest";
import { activeTabIndex, tabViews, type PaneView, type TabView } from "../terminal/tabs-store";
import { TabStrip, type TabStripProps } from "./tab-strip";
import { EMPTY_STRIP_PREFERENCES, stripPreferences } from "../lib/strip-order";
import { initializeDesktopEnvironment, resetDesktopEnvironmentForTests } from "../lib/platform";
import {
  createFileSurfaceController,
  type FileSurfaceController,
} from "../files/file-surface-controller";
import { resetFileSurfaces } from "../files/file-surface-store";
import { resetOpenSequence } from "../lib/open-sequence";
import type { FileClient } from "../files/file-client";
import { repositoryScans } from "../repositories/repositories-store";
import { resetBrowserStore } from "../browser/browser-store";
import { paneTails } from "../terminal/session-tail-store";
import { resetAgentBoardStore } from "./agent-board-store";

const fileClient: FileClient = {
  listDir: async () => [],
  readFile: async () => ({ kind: "refused", reason: "unused in this test" }),
  writeFile: async (_root, path) => ({ path, mtimeMs: 1, size: 1 }),
  statFiles: async (_root, paths) =>
    paths.map((path) => ({ path, exists: true, mtimeMs: 1, size: 1 })),
  watchPaths: async () => {},
  setDirtyFiles: async () => {},
  createEntry: async (_root: string, parent: string, name: string) => ({
    path: `${parent}/${name}`,
  }),
  listenFileChanged: async () => () => {},
};

export function pane(paneId: number, overrides: Partial<PaneView> = {}): PaneView {
  return {
    paneId,
    agent: "claude",
    attention: "none",
    phase: "idle",
    hasRun: false,
    changedAt: 0,
    ...overrides,
  };
}

export function tab(overrides: Partial<TabView> = {}): TabView {
  return {
    key: 1,
    process: "node",
    name: null,
    dotColor: null,
    workspacePath: "/repo",
    agents: [],
    agentBusy: false,
    unread: false,
    ...overrides,
  };
}

let host: HTMLDivElement;
let fileController: FileSurfaceController;

/** The element the strip is mounted in. */
export const mountPoint = (): HTMLDivElement => host;

/** Register once at the top of a test file: a fresh host and fresh stores around every test. */
export function useStageTabBarHarness(): void {
  beforeEach(() => {
    vi.stubGlobal("__deckHost", {});
    resetDesktopEnvironmentForTests();
    initializeDesktopEnvironment({
      platform: "macos",
      homeDir: "/Users/deck",
      isDevelopment: true,
    });
    document.body.innerHTML = "";
    host = document.createElement("div");
    document.body.appendChild(host);
    tabViews.value = [];
    activeTabIndex.value = 0;
    repositoryScans.value = new Map();
    resetFileSurfaces();
    resetBrowserStore();
    resetAgentBoardStore();
    resetOpenSequence();
    stripPreferences.value = EMPTY_STRIP_PREFERENCES;
    paneTails.value = new Map();
    fileController = createFileSurfaceController({ client: fileClient });
  });

  afterEach(() => {
    act(() => {
      render(null, host);
    });
    vi.unstubAllGlobals();
    repositoryScans.value = new Map();
    resetDesktopEnvironmentForTests();
    fileController.dispose();
    resetFileSurfaces();
    resetAgentBoardStore();
    paneTails.value = new Map();
  });
}

export function mount(part: "bar" | "crumbs", props: Partial<TabStripProps> = {}): void {
  act(() => {
    render(
      <TabStrip
        part={part}
        onSelectTab={vi.fn<(index: number) => void>()}
        onCloseTab={vi.fn<(index: number) => void>()}
        onSelectBrowser={vi.fn<() => void>()}
        onCloseBrowser={vi.fn<() => void>()}
        onSelectAgentBoard={vi.fn<() => void>()}
        onCloseAgentBoard={vi.fn<() => void>()}
        fileController={fileController}
        scopeToActiveRepository
        hideMarks
        {...props}
      />,
      host,
    );
  });
}

export const tabs = (): HTMLElement[] => [...host.querySelectorAll<HTMLElement>('[role="tab"]')];
export const titles = (): string[] =>
  tabs().map((el) => el.querySelector(".stage-tab__title")?.textContent ?? "");
export const tabNamed = (title: string): HTMLElement =>
  tabs().find((el) => el.querySelector(".stage-tab__title")?.textContent === title)!;
export const openMenu = (title: string): void => {
  act(() => {
    tabNamed(title).dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 50, clientY: 25 }),
    );
  });
};
export const menuItems = (): HTMLButtonElement[] => [
  ...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'),
];
