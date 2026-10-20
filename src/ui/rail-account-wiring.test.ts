import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * `App` has no render harness in this repo, so its account wiring is read from
 * source, the way `app.test.tsx` reads the rail mount.
 */
const app = readFileSync("src/ui/app.tsx", "utf8");
const board = readFileSync("src/open-board/open-board.tsx", "utf8");
const railFooterCss = readFileSync("src/styles/15-rail-footer.css", "utf8");
const boardCss = readFileSync("src/styles/09-open-board.css", "utf8");

describe("the account label at the foot of the sidebar", () => {
  const navigation = app.slice(app.indexOf("sidebarNavigation={"), app.indexOf("topTabs={"));

  it("rides the rail's footer while a live rail exists", () => {
    expect(navigation).toContain("{railAccount}");
    expect(navigation).toContain("railToolsMounted");
  });

  it("stands alone, expanded, when there is no live work and no rail (cold start)", () => {
    const cold = navigation.slice(navigation.indexOf(") : sidebar ? ("));
    expect(cold).toContain('<div class="rail-account-cold">{accountControl(false)}</div>');
  });

  it("mounts nothing in top-tab mode, which has no sidebar", () => {
    const cold = navigation.slice(navigation.indexOf(") : sidebar ? ("));
    expect(cold).toMatch(/\) : null\s*\}\s*$/);
  });

  it("opens Settings → Account, behind the same preset-draft guard as the gear", () => {
    expect(app).toContain('openSettingsAt("account")');
    expect(app).toContain("editorRequest.value === null && !saveDialogOpen.value");
  });

  it("is pinned above the Open board and below Settings and the modals", () => {
    const z = Number(/\.rail-account-cold \{[^}]*z-index: (\d+)/.exec(railFooterCss)?.[1]);
    const boardZ = Number(/\.open-board \{[^}]*z-index: (\d+)/.exec(boardCss)?.[1]);
    expect(z).toBe(boardZ + 1);
    expect(z).toBeLessThan(35);
  });
});

describe("the Open board's account column", () => {
  it("is one mounted line in the board, shown in every view", () => {
    expect(board.match(/<OpenBoardAccountPanel \/>/g)).toHaveLength(1);
  });

  it("never turns `.open-board` into a size container, which would move its fixed popovers", () => {
    expect(boardCss).not.toMatch(/container-type\s*:/);
  });
});
