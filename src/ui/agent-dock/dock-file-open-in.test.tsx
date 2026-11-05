// @vitest-environment jsdom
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
// The host answers: an installed-app scan is only trusted where `available` is true.
const openInApp = vi.fn(async (_args: unknown) => {});
vi.mock("../../host/external-apps-host", () => ({
  available: true,
  openInApp: (args: unknown) => openInApp(args),
  listExternalApps: async () => [],
}));

import { externalAppsScanned, installedExternalApps } from "../../links/external-apps-store";
import { DEFAULT_SETTINGS } from "../../settings/settings-schema";
import { settings } from "../../settings/settings-store";
import { click, mount } from "../controls/preset-test-kit";
import { DockFileOpenIn } from "./dock-file-open-in";

const FILE = "/r/main/src/a.ts";

beforeEach(() => {
  openInApp.mockClear();
  settings.value = { ...DEFAULT_SETTINGS, externalAppId: "vscode" };
  installedExternalApps.value = [
    { id: "vscode", label: "VS Code", group: "editor", iconDataUrl: null },
    { id: "cursor", label: "Cursor", group: "editor", iconDataUrl: null },
  ];
  externalAppsScanned.value = true;
});

afterEach(() => {
  installedExternalApps.value = [];
  externalAppsScanned.value = false;
});

describe("Open in on the dock's file band", () => {
  it("opens the file, not its folder, in the chosen app", async () => {
    const view = await mount(<DockFileOpenIn path={FILE} />);
    await click(document.body.querySelector('[aria-label="Open in VS Code"]') as HTMLElement);
    expect(openInApp).toHaveBeenCalledWith({
      appId: "vscode",
      path: FILE,
      isDirectory: false,
      line: 1,
      column: 1,
    });
    await view.unmount();
  });

  it("is absent until a scan has answered, rather than present and inert", async () => {
    externalAppsScanned.value = false;
    const view = await mount(<DockFileOpenIn path={FILE} />);
    expect(document.body.querySelector('[aria-label^="Open in"]')).toBeNull();
    await view.unmount();
  });
});
