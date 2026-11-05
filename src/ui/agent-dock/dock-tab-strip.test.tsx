// @vitest-environment jsdom
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
vi.mock("../../host/shell-host", () => ({ writeText: vi.fn(async () => {}) }));

import { resetFileSurfaces } from "../../files/file-surface-store";
import { initializeDesktopEnvironment, resetDesktopEnvironmentForTests } from "../../lib/platform";
import { DEFAULT_SETTINGS } from "../../settings/settings-schema";
import { settings } from "../../settings/settings-store";
import { click, mount, settle } from "../controls/preset-test-kit";
import { dockStageWidth, AGENT_DOCK_WIDE } from "./agent-dock-layout";
import { dockSurface, resetAgentDockState } from "./agent-dock-state";
import { testFileBodies } from "./dock-files-test-kit";
import { DockTabStrip } from "./dock-tab-strip";

const ROOT = "/r/main";

function resizeTo(width: number): void {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  window.dispatchEvent(new Event("resize"));
}

const button = (label: string): HTMLButtonElement | null =>
  document.body.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`);
const tabList = (): HTMLElement =>
  document.body.querySelector<HTMLElement>('[role="tablist"]') as HTMLElement;

/** jsdom lays nothing out: give the tab region measurable, scrollable metrics. */
function stubScrollMetrics(
  list: HTMLElement,
  metrics: { scrollWidth: number; clientWidth: number },
) {
  let scrollLeft = 0;
  Object.defineProperty(list, "scrollWidth", {
    configurable: true,
    get: () => metrics.scrollWidth,
  });
  Object.defineProperty(list, "clientWidth", {
    configurable: true,
    get: () => metrics.clientWidth,
  });
  Object.defineProperty(list, "scrollLeft", {
    configurable: true,
    get: () => scrollLeft,
    set: (value: number) => {
      scrollLeft = value;
    },
  });
}

async function mountStrip() {
  const files = testFileBodies();
  const view = await mount(
    <DockTabStrip
      views={["changes"]}
      view="changes"
      surface="view"
      root={ROOT}
      controller={files.controller}
      closeLabel="Hide the side panel"
      closeChord={null}
      onClose={() => {}}
    />,
  );
  return { view, files };
}

beforeEach(() => {
  vi.stubGlobal("__deckHost", {});
  initializeDesktopEnvironment({ platform: "macos", homeDir: "/home/test", isDevelopment: true });
  resizeTo(1600);
  settings.value = DEFAULT_SETTINGS;
  resetAgentDockState();
  resetFileSurfaces();
});

afterEach(() => {
  resizeTo(1024);
  vi.unstubAllGlobals();
  resetDesktopEnvironmentForTests();
  resetAgentDockState();
  resetFileSurfaces();
});

describe("the strip's view icons", () => {
  const strip = (): HTMLElement =>
    document.body.querySelector<HTMLElement>('[aria-label="Dock views"]') as HTMLElement;
  const labels = (): (string | null)[] =>
    [...strip().querySelectorAll("button")].map((node) => node.getAttribute("aria-label"));

  it("always ends the views with Files, then + and the panel's own controls, one 28 box each", async () => {
    const { view } = await mountStrip();
    expect(labels()).toEqual([
      "Changes",
      "Files",
      "Open a file",
      "Widen the panel",
      "Hide the side panel",
    ]);
    // A 28 box holding a 16 glyph (`size-7`), not the 24 the strip had.
    for (const node of strip().querySelectorAll("button")) {
      expect(node.className).toContain("size-7");
    }
    await view.unmount();
  });

  it("presses Files into the Files surface, and + into the same one without a pressed state of its own", async () => {
    const { view } = await mountStrip();
    expect(button("Files")?.getAttribute("aria-pressed")).toBe("false");
    await click(button("Open a file") as HTMLElement);
    expect(dockSurface.value).toBe("explorer");
    expect(button("Open a file")?.hasAttribute("aria-pressed")).toBe(false);

    await view.unmount();
    resetAgentDockState();
    const again = (await mountStrip()).view;
    await click(button("Files") as HTMLElement);
    expect(dockSurface.value).toBe("explorer");
    await again.unmount();
  });

  it("shows the Files icon as the pressed one while the Files surface holds the body", async () => {
    const files = testFileBodies();
    const view = await mount(
      <DockTabStrip
        views={["changes"]}
        view="changes"
        surface="explorer"
        root={ROOT}
        controller={files.controller}
        closeLabel="Hide the side panel"
        closeChord={null}
        onClose={() => {}}
      />,
    );
    expect(button("Files")?.getAttribute("aria-pressed")).toBe("true");
    expect(button("Changes")?.getAttribute("aria-pressed")).toBe("false");
    expect(document.body.querySelector('[role="tab"]')).toBeNull();
    await view.unmount();
  });

  it("gives every file tab its close box, so a tab does not change width when the pointer arrives", async () => {
    const { view, files } = await mountStrip();
    await act(async () => {
      await files.controller.openFile(ROOT, `${ROOT}/a.ts`, true);
      await files.controller.openFile(ROOT, `${ROOT}/b.ts`, true);
    });
    await settle();
    expect(button("Close a.ts")).not.toBeNull();
    expect(button("Close b.ts")).not.toBeNull();
    await view.unmount();
  });
});

describe("the strip's tab scroll arrows", () => {
  it("appear only when the tabs overflow, and each press moves the tabs", async () => {
    const { view, files } = await mountStrip();
    const metrics = { scrollWidth: 200, clientWidth: 200 };
    stubScrollMetrics(tabList(), metrics);
    await act(async () => {
      await files.controller.openFile(ROOT, `${ROOT}/a.ts`, true);
      await files.controller.openFile(ROOT, `${ROOT}/b.ts`, true);
    });
    await settle();
    expect(button("Scroll tabs left")).toBeNull();
    expect(button("Scroll tabs right")).toBeNull();

    metrics.scrollWidth = 600;
    await act(async () => {
      tabList().dispatchEvent(new Event("scroll"));
    });
    await settle();
    expect(button("Scroll tabs left")?.disabled).toBe(true);
    expect(button("Scroll tabs right")?.disabled).toBe(false);

    await click(button("Scroll tabs right") as HTMLElement);
    expect(tabList().scrollLeft).toBeGreaterThan(0);
    expect(button("Scroll tabs left")?.disabled).toBe(false);

    await click(button("Scroll tabs left") as HTMLElement);
    expect(tabList().scrollLeft).toBe(0);

    metrics.scrollWidth = 200;
    await act(async () => {
      tabList().dispatchEvent(new Event("scroll"));
    });
    await settle();
    expect(button("Scroll tabs right")).toBeNull();
    await view.unmount();
  });
});

describe("the strip's layout contract", () => {
  const strip = (): HTMLElement =>
    document.body.querySelector<HTMLElement>('[aria-label="Dock views"]') as HTMLElement;
  const region = (): HTMLElement => tabList();
  const tabs = (): HTMLElement[] => [...region().querySelectorAll<HTMLElement>('[role="tab"]')];

  async function withTabs(count: number) {
    const mounted = await mountStrip();
    await act(async () => {
      for (let index = 0; index < count; index += 1) {
        await mounted.files.controller.openFile(ROOT, `${ROOT}/f${index}.ts`, true);
      }
    });
    await settle();
    return mounted;
  }

  it("lays out the four view icons, then the tab region after an 8 margin, then + and the panel's controls", async () => {
    const { view } = await withTabs(1);
    const children = [...strip().children] as HTMLElement[];
    const names = children.map((node) => node.getAttribute("aria-label") ?? node.tagName);
    // The widen control sits in a span that carries its tooltip over a disabled button.
    expect(names).toEqual([
      "Changes",
      "Files",
      "Open files",
      "Open a file",
      "SPAN",
      "Hide the side panel",
    ]);
    expect(region().classList.contains("ml-(--space-8)")).toBe(true);
    // The region shrinks to what the icons and + leave it, and the strip never overflows itself.
    for (const name of ["min-w-0", "flex-1", "overflow-x-auto"]) {
      expect(region().classList.contains(name), `the tab region lacks ${name}`).toBe(true);
    }
    await view.unmount();
  });

  it("draws a tab that shrinks to its parts and truncates its title, never collapsing past them", async () => {
    const { view } = await withTabs(1);
    const tab = tabs()[0];
    expect(tab.classList.contains("dock-file-tab")).toBe(true);
    expect(tab.classList.contains("shrink")).toBe(true);
    expect(tab.classList.contains("shrink-0")).toBe(false);
    expect(tab.querySelector("span.truncate")).not.toBeNull();
    await view.unmount();
  });

  it("draws no arrows with one tab, even when it runs past a region too narrow to spare the room", async () => {
    const { view } = await withTabs(1);
    // The resting 360 dock: the region is 111 wide and one unsaved tab is 116 at its narrowest.
    tabs()[0].style.minWidth = "116px";
    stubScrollMetrics(region(), { scrollWidth: 116, clientWidth: 111 });
    await act(async () => {
      region().dispatchEvent(new Event("scroll"));
    });
    await settle();
    expect(button("Scroll tabs left")).toBeNull();
    expect(button("Scroll tabs right")).toBeNull();
    await view.unmount();
  });

  it("draws the arrows beside the region, never over a tab, when many tabs overflow the widened dock", async () => {
    const { view } = await withTabs(6);
    tabs().forEach((tab) => (tab.style.minWidth = "102px"));
    // The widened 560 dock: a region of 311.
    stubScrollMetrics(region(), { scrollWidth: 700, clientWidth: 311 });
    await act(async () => {
      region().dispatchEvent(new Event("scroll"));
    });
    await settle();
    const left = button("Scroll tabs left") as HTMLElement;
    const right = button("Scroll tabs right") as HTMLElement;
    expect(left).not.toBeNull();
    expect(right).not.toBeNull();
    // Siblings of the region, in order: the region, the two arrows, then +.
    expect(region().contains(left)).toBe(false);
    expect(region().contains(right)).toBe(false);
    const order = [region(), left, right, button("Open a file") as HTMLElement];
    for (let index = 1; index < order.length; index += 1) {
      expect(
        order[index - 1].compareDocumentPosition(order[index]) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
    await view.unmount();
  });
});

describe("a file opened while a view holds the body", () => {
  /** Lay the file tabs out 100px wide, at the offset `left` names for each path. */
  function stubTabOffsets(left: Readonly<Record<string, number>>): () => void {
    const proto = HTMLElement.prototype;
    const saved = ["offsetLeft", "offsetWidth"].map(
      (key) => [key, Object.getOwnPropertyDescriptor(proto, key)] as const,
    );
    Object.defineProperty(proto, "offsetLeft", {
      configurable: true,
      get(this: HTMLElement) {
        return left[this.dataset.path ?? ""] ?? 0;
      },
    });
    Object.defineProperty(proto, "offsetWidth", { configurable: true, get: () => 100 });
    return () => {
      for (const [key, descriptor] of saved) {
        if (descriptor !== undefined) {
          Object.defineProperty(proto, key, descriptor);
        }
      }
    };
  }

  it("brings that file's tab into the strip once per open, not on every render", async () => {
    const restore = stubTabOffsets({ [`${ROOT}/a.ts`]: 0, [`${ROOT}/c.ts`]: 400 });
    const { view, files } = await mountStrip();
    stubScrollMetrics(tabList(), { scrollWidth: 600, clientWidth: 200 });
    await act(async () => {
      await files.controller.openFileInBackground(ROOT, `${ROOT}/a.ts`, true);
      await files.controller.openFileInBackground(ROOT, `${ROOT}/c.ts`, false);
    });
    await settle();
    expect(tabList().scrollLeft).toBe(300);

    tabList().scrollLeft = 0;
    await view.update(
      <DockTabStrip
        views={["changes"]}
        view="changes"
        surface="view"
        root={ROOT}
        controller={files.controller}
        closeLabel="Hide the side panel"
        closeChord="⌘B"
        onClose={() => {}}
      />,
    );
    await settle();
    expect(tabList().scrollLeft).toBe(0);
    restore();
    await view.unmount();
  });
});

describe("the strip's maximize control", () => {
  const painted = (): number => dockStageWidth(settings.value.dockWidth, null);

  it("widens the dock without touching the stored width, and restores on the second press", async () => {
    const view = (await mountStrip()).view;
    const stored = settings.value.dockWidth;
    const before = painted();
    expect(before).not.toBe(AGENT_DOCK_WIDE);

    await click(button("Widen the panel") as HTMLElement);
    expect(painted()).toBe(AGENT_DOCK_WIDE);
    expect(button("Restore the panel width")?.getAttribute("aria-pressed")).toBe("true");

    await click(button("Restore the panel width") as HTMLElement);
    expect(painted()).toBe(before);
    expect(settings.value.dockWidth).toBe(stored);
    await view.unmount();
  });

  it("is disabled when the window cannot spare the width", async () => {
    // The widened 560 leaves the stage its 760 reserve from a 1320 window; 1300 cannot spare it.
    resizeTo(1300);
    const view = (await mountStrip()).view;
    expect(button("Widen the panel")?.disabled).toBe(true);
    await view.unmount();
  });
});
