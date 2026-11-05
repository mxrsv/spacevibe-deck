// @vitest-environment jsdom
/**
 * The flush stage's breadcrumb (MPR-4, LAU-09): project, caret, branch of the space on the stage, or
 * of the launcher's target while no tab is open.
 */
import { act } from "preact/test-utils";
import { describe, expect, it } from "vitest";
import { activeTabIndex, tabViews } from "../terminal/tabs-store";
import { repositoryScans } from "../repositories/repositories-store";
import { mount, mountPoint, tab, useStageTabBarHarness } from "./stage-tab-bar-test-kit";

useStageTabBarHarness();

const crumbs = (): string[] =>
  [...mountPoint().querySelectorAll(".stage-crumb")].map((el) => el.textContent ?? "");

describe("the stage breadcrumb", () => {
  it("names the project and the branch of the space on the stage, with a caret between", () => {
    repositoryScans.value = new Map([
      [
        "/repo",
        {
          kind: "repository",
          key: "/repo/.git",
          root: "/repo",
          worktrees: [
            {
              path: "/repo",
              head: null,
              branch: "feat/checkout",
              bare: false,
              detached: false,
              locked: null,
              prunable: null,
            },
          ],
        },
      ],
    ]);
    tabViews.value = [tab({ key: 1, name: "rail tree" })];
    mount("crumbs");
    expect(crumbs()).toEqual(["repo", "feat/checkout"]);
    expect(mountPoint().querySelector(".stage-crumbs__sep")).not.toBeNull();
    expect(mountPoint().querySelector(".space-bar")).toBeNull();
  });

  it("draws the project alone for a folder git does not know", () => {
    tabViews.value = [tab({ key: 1 })];
    mount("crumbs");
    expect(crumbs()).toEqual(["repo"]);
    expect(mountPoint().querySelector(".stage-crumbs__sep")).toBeNull();
  });

  it("follows the space on the stage", () => {
    tabViews.value = [
      tab({ key: 1, workspacePath: "/work/alpha" }),
      tab({ key: 2, workspacePath: "/work/beta" }),
    ];
    mount("crumbs", { scopeToActiveRepository: false });
    expect(crumbs()).toEqual(["alpha"]);
    act(() => {
      activeTabIndex.value = 1;
    });
    expect(crumbs()).toEqual(["beta"]);
  });

  it("names the launcher's target while no tab is open (LAU-09)", () => {
    mount("crumbs", { crumbPath: "/work/northwind" });
    expect(crumbs()).toEqual(["northwind"]);
  });

  it("draws nothing with no tab and no target", () => {
    mount("crumbs", { crumbPath: null });
    expect(mountPoint().querySelector(".stage-crumbs")).toBeNull();
  });
});
