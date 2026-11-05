import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseRules } from "./css-weight-sites";

/**
 * The flush stage's tab bar, breadcrumb and tab menu (MPR-4). The paint is CSS that jsdom does not
 * load, so this reads the sheet for the geometry the stage depends on: the bar costs the stage its
 * height only while it exists, and a tab keeps its title.
 */

const FILE = "src/styles/33-stage-tab-bar.css";
const rules = parseRules(FILE, readFileSync(FILE, "utf8"));
const value = (selector: string, prop: string): string | undefined =>
  rules
    .filter((rule) => rule.selectors.includes(selector))
    .flatMap((rule) => rule.declarations)
    .findLast((declaration) => declaration.prop === prop)?.value;
const squash = (text: string | undefined): string | undefined => text?.replace(/\s+/g, " ").trim();

describe("the stage tab bar stylesheet", () => {
  it("reaches only what the flush stage mounts", () => {
    const own = /^(\.stage--flush|\.stage--dock \.stage-tabbar|\.stage-|\.tab-strip-menu)/;
    const loose = rules.flatMap((rule) => rule.selectors.filter((selector) => !own.test(selector)));
    expect(loose, "a selector that is not the flush stage's own changes the old look").toEqual([]);
  });

  it("costs the stage the bar's 36 only while the bar exists", () => {
    expect(value(".stage--flush", "--stage-bar-h")).toBe("0px");
    expect(value(".stage--flush:has( > .stage-tabbar)", "--stage-bar-h")).toBe(
      "var(--control-h-36)",
    );
  });

  it("moves the panes and the document surface below the bar, notice included", () => {
    expect(value(".stage--flush.stage--strip .stage__tabs", "top")).toBe(
      "calc(var(--frame-h) + var(--stage-bar-h))",
    );
    expect(value(".stage--flush.stage--strip .stage__surface", "top")).toBe(
      "calc(var(--frame-h) + var(--stage-bar-h))",
    );
    expect(value(".stage--flush.stage--strip.stage--notice .stage__tabs", "top")).toBe(
      "calc(var(--frame-h) + var(--stage-bar-h) + var(--notice-h))",
    );
  });

  it("seats the bar under the frame row, on the panes' own ground, clear of the docked panels", () => {
    expect(value(".stage-tabbar", "top")).toBe("var(--frame-h)");
    expect(value(".stage-tabbar", "height")).toBe("var(--control-h-36)");
    // Not `--stage-ground`: that is a darker grey in a light theme and drew a band above the panes.
    expect(value(".stage-tabbar", "background")).toBe("var(--bg)");
    expect(value(".stage--dock .stage-tabbar", "right")).toBe("var(--stage-inset)");
  });

  it("scrolls the row sideways and never wraps it", () => {
    expect(value(".stage-tabbar__tabs", "overflow-x")).toBe("auto");
    expect(value(".stage-tabbar__tabs", "min-width")).toBe("0");
    expect(value(".stage-tab", "white-space")).toBe("nowrap");
  });

  it("makes a tab 28 high with a minimum of its parts plus a 40 title", () => {
    expect(value(".stage-tab", "height")).toBe("var(--control-h-28)");
    expect(value(".stage-tab", "border-radius")).toBe("var(--radius-tab)");
    const min = squash(value(".stage-tab", "min-width"));
    expect(min).toContain("var(--tab-title-min)");
    expect(min).toContain("var(--tab-mark)");
    expect(min).toContain("var(--tab-close)");
    expect(value(".stage-tab__title", "min-width")).toBe("0");
    expect(value(".stage-tab__title", "text-overflow")).toBe("ellipsis");
  });

  it("walks RCP-9's cascade: rest wash, hover, selected, selected with focus", () => {
    expect(value(".stage-tab", "background-color")).toBe("var(--tab-rest-bg)");
    expect(value(".stage-tab:is(:hover, :focus-visible)", "background-color")).toBe(
      "var(--state-hover-bg)",
    );
    expect(value('.stage-tab[aria-selected="true"]', "background-color")).toBe(
      "var(--tab-active-bg)",
    );
    expect(value('.stage-tab[aria-selected="true"]:focus-visible', "background-color")).toBe(
      "var(--tab-active-focus-bg)",
    );
  });

  it("shows close on hover, on keyboard focus and on the selected tab (RCP-20)", () => {
    expect(value(".stage-tab__close", "visibility")).toBe("hidden");
    const shown = rules.find((rule) =>
      rule.selectors.some((selector) => selector.includes(":focus-visible, [aria-selected")),
    );
    expect(shown?.declarations.find((d) => d.prop === "visibility")?.value).toBe("visible");
    expect(shown?.selectors.join(" ")).toContain(".stage-tab__close:focus-visible");
  });

  it("keeps a crumb readable while it gives way to the toolbar", () => {
    expect(value(".stage-crumb", "min-width")).toBe("var(--crumb-min)");
    expect(value(".stage-crumb", "text-overflow")).toBe("ellipsis");
    expect(value(".stage-crumbs", "min-width")).toBe("0");
    expect(value(".stage-crumbs", "overflow")).toBe("hidden");
  });

  it("draws the tab menu as the mock's menu: 240 wide, 32 items, a gap rather than a line", () => {
    expect(value(".tab-strip-menu--flush", "width")).toBe("240px");
    expect(value(".tab-strip-menu--flush", "box-shadow")).toBe("var(--elev-1)");
    expect(value(".tab-strip-menu__row", "height")).toBe("var(--row-32)");
    expect(value(".tab-strip-menu__row:disabled", "opacity")).toBe("var(--state-disabled-opacity)");
    const lines = rules.flatMap((rule) =>
      rule.declarations.filter((d) => d.prop === "border-top" || d.prop === "border-bottom"),
    );
    expect(lines).toEqual([]);
  });
});
