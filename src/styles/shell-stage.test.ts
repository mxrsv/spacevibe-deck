import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseRules } from "./css-weight-sites";

/**
 * The flush stage ships behind a release switch, so the card panes of `06-stage-panes.css` must
 * stay what a packaged build draws. The only thing that keeps the new sheet from leaking into
 * them is its selector prefix; this reads the sheet for it.
 */

const FILE = "src/styles/31-shell-stage.css";
const rules = parseRules(FILE, readFileSync(FILE, "utf8"));
const value = (selector: string, prop: string): string | undefined =>
  rules
    .filter((rule) => rule.selectors.includes(selector))
    .flatMap((rule) => rule.declarations)
    .findLast((declaration) => declaration.prop === prop)?.value;

describe("the flush stage stylesheet", () => {
  it("reaches nothing outside the switch's two classes", () => {
    const prefix = ".stage--flush";
    const frame = ":root.shell-frame";
    const loose = rules.flatMap((rule) =>
      rule.selectors.filter(
        (selector) =>
          selector !== prefix &&
          selector !== frame &&
          !selector.startsWith(`${prefix} `) &&
          !selector.startsWith(`${frame} `),
      ),
    );
    expect(loose, "a selector without the switch's class changes the old look").toEqual([]);
  });

  it("leaves the frame row's height to the one --frame-h in 01-tokens.css", () => {
    const declaring = readdirSync("src/styles")
      .filter((name) => name.endsWith(".css"))
      .filter((name) => /--frame-h\s*:/.test(readFileSync(`src/styles/${name}`, "utf8")));
    expect(declaring).toEqual(["01-tokens.css"]);
  });

  it("closes the gutter, the corners and the card edge", () => {
    expect(value(".stage--flush", "--stage-gutter")).toBe("0px");
    expect(value(".stage--flush .pane", "border-radius")).toBe("0");
    expect(value(".stage--flush .pane", "border-color")).toBe("transparent");
  });

  it("draws the seam between panes with the divider, one pixel wide", () => {
    expect(value(".stage--flush .split__divider", "flex-basis")).toBe("1px");
    expect(value(".stage--flush .split__divider", "background")).toBe("var(--border)");
  });

  it("parts the bar above the stage from the panes by a background step, not a line", () => {
    expect(value(".stage--flush .stage__strip", "background")).toBe("var(--stage-ground)");
    expect(value(".stage--flush .stage__strip", "border-bottom")).toBeUndefined();
    expect(value(".stage--flush .pane--agent-header > .pane__bar", "border-bottom-color")).toBe(
      "transparent",
    );
  });

  it("sets the bar's text on the type scale's xs step with 12px of air at each end", () => {
    expect(value(".stage--flush .space-bar__name", "font-size")).toBe("var(--text-xs)");
    expect(value(".stage--flush .space-bar", "margin-left")).toBe("4px");
    expect(value(".stage--flush .stage__strip-actions", "margin-right")).toBe("4px");
  });

  it("draws the browser and board chips as icons", () => {
    expect(value(".stage--flush .tabbar__tabs .tab__label", "display")).toBe("none");
  });

  it("draws no ring on a focused pane: in a split its header takes the wash (RCP-20)", () => {
    expect(value(".stage--flush .pane-slot.is-active > .pane", "border-color")).toBe("transparent");
    expect(
      value(".stage--flush .pane-slot.is-active .pane--agent-header > .pane__bar", "background"),
    ).toBe("var(--tab-active-bg)");
    // A pane with no header keeps a 2px line on its top edge, drawn as a line, not a fill.
    expect(
      value(
        ".stage--flush .pane-slot.is-active:not(:has(.pane--agent-header))::after",
        "box-shadow",
      ),
    ).toBe("inset 0 var(--flash-w) 0 var(--text-primary)");
    const selectors = rules.flatMap((rule) => rule.selectors);
    expect(selectors.filter((selector) => selector.includes(":focus-within"))).toEqual([]);
  });

  it("keeps the sentence for a screen reader without drawing it", () => {
    expect(value(".stage--flush .pane-agent-header__message--hidden", "clip-path")).toBe(
      "inset(50%)",
    );
  });

  it("switches the top-tab bar, which sits outside the stage, with the same rules", () => {
    expect(value(":root.shell-frame .tabbar .space-bar__name", "font-size")).toBe("var(--text-xs)");
    expect(value(":root.shell-frame .tabbar .space-bar__space", "font-weight")).toBe("600");
    expect(value(":root.shell-frame .tabbar .tabbar__tabs .tab__label", "display")).toBe("none");
  });

  it("paints the resize handle in --ring on hover, focus and drag (RCP-20)", () => {
    expect(value(".stage--flush .split__divider:focus-visible", "background")).toBe("var(--ring)");
  });

  it("lights the seam, not a gutter, when the grip is hovered", () => {
    expect(value(":root.shell-frame .sidebar-grip::after", "width")).toBe("1px");
  });
});
