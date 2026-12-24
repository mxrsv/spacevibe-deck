import { afterEach, describe, expect, it, vi } from "vitest";

const gate = vi.hoisted(() => ({ on: true }));
vi.mock("../repo-config/repo-config-enabled", () => ({ repoConfigEnabled: () => gate.on }));

import { searchHits } from "./command-search";
import { DEFAULT_SETTINGS } from "./settings-schema";
import { searchSettings } from "./settings-search";

const sources = {
  settings: DEFAULT_SETTINGS,
  areas: [
    { id: "terminal" as const, label: "Terminal" },
    { id: "projects" as const, label: "Projects" },
  ],
  shortcuts: [],
  platform: "macos",
};

afterEach(() => {
  gate.on = true;
});

describe("searching for the Projects page", () => {
  it.each(["branch prefix", "projects", "shared files", "setup"])(
    "finds the page in the Settings nav for %s",
    (query) => {
      expect(searchSettings(query).pages.get("projects")).toBe(1);
    },
  );

  it("does not offer the page in the nav while the switch is off", () => {
    gate.on = false;
    expect(searchSettings("branch prefix").pages.has("projects")).toBe(false);
  });

  it.each(["branch prefix", "projects"])("finds the page in Command Settings for %s", (query) => {
    const hits = searchHits(query, null, sources);
    expect(hits.some((hit) => hit.kind === "area" && hit.area === "projects")).toBe(true);
  });

  it("finds nothing for an unrelated query", () => {
    expect(searchSettings("zebra").pages.has("projects")).toBe(false);
    expect(searchHits("zebra", null, sources).some((hit) => hit.area === "projects")).toBe(false);
  });
});
