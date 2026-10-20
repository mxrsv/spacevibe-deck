// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";

// Listing the categories imports every section; keep the Appearance preview's
// xterm initialization out of a test that never renders one.
vi.mock("./appearance-preview", () => ({ AppearancePreview: () => null }));

// The category exists only where the host can answer the account channels, a
// fact fixed at import: so each case imports the module under its own mock.
// The first import transforms the whole settings tree, hence the long timeout.
describe("the Account category", () => {
  const idsWith = async (available: boolean): Promise<readonly string[]> => {
    vi.resetModules();
    vi.doMock("../../host/account-host", () => ({ available }));
    const { SETTINGS_CATEGORIES } = await import("./settings-categories");
    return SETTINGS_CATEGORIES.map((category) => category.id);
  };

  it("sits between notifications and about on a host with accounts", async () => {
    const ids = await idsWith(true);
    expect(ids.slice(ids.indexOf("notifications"), ids.indexOf("about") + 1)).toEqual([
      "notifications",
      "account",
      "about",
    ]);
  }, 30_000);

  it("is absent on a host with none, such as the browser preview", async () => {
    expect(await idsWith(false)).not.toContain("account");
  }, 30_000);
});
