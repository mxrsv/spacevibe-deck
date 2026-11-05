import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseRules, type Rule } from "../styles/css-weight-sites";

/**
 * A narrow command bar must shrink and truncate, never collapse or overlap (P16): jsdom lays
 * nothing out, so this reads the stylesheet for the constraints that keep the filter usable, Run
 * whole and the ⇧ key in view. It guards the 2026-11-05 capture at 900 wide with the dock open,
 * where the filter fell to zero width under Run.
 */

const FILE = "src/launcher/command-bar.css";
const rules: readonly Rule[] = parseRules(FILE, readFileSync(FILE, "utf8"));

const declared = (selector: string, prop: string, wrap = ""): string | undefined =>
  rules
    .filter((rule) => rule.wrap === wrap && rule.selectors.includes(selector))
    .flatMap((rule) => rule.declarations)
    .findLast((declaration) => declaration.prop === prop)?.value;

describe("the command bar's narrow layout", () => {
  it("answers to its own width, not the window's", () => {
    expect(declared(".command-bar", "container")).toBe("command-bar / inline-size");
    expect(rules.filter((rule) => rule.wrap.includes("@media"))).toEqual([]);
    expect(
      declared(".command-bar__branch", "display", "@container command-bar (max-width: 520px)"),
    ).toBe("none");
  });

  it("steps down at 520, 400, 300 and 250 wide, each step after the base rule it overrides", () => {
    const at = (width: number): string => `@container command-bar (max-width: ${width}px)`;
    // A container query adds no specificity, so a base rule written after it would win.
    const lastBase = (selector: string): number =>
      rules.findLastIndex((rule) => rule.wrap === "" && rule.selectors.includes(selector));
    const first = (width: number): number => rules.findIndex((rule) => rule.wrap === at(width));
    const steps: readonly [number, string, string, string][] = [
      [520, ".command-bar__branch", "display", "none"],
      [400, ".command-bar__run kbd", "display", "none"],
      [300, ".command-bar__bar", "--command-bar-field-min", "56px"],
      [250, ".command-bar__caret-mark", "display", "none"],
    ];
    for (const [width, selector, prop, value] of steps) {
      expect(declared(selector, prop, at(width)), `${width}: ${selector}`).toBe(value);
      expect(first(width), `${width} sits after ${selector}`).toBeGreaterThan(lastBase(selector));
    }
    expect(declared(".command-bar__bar", "--command-bar-field-min", at(400))).toBe("72px");
    expect(declared(".command-bar .command-bar__project", "padding-inline", at(400))).toBe(
      "var(--control-pad-28)",
    );
  });

  it("keeps Run and its caret at their own size", () => {
    expect(declared(".command-bar__run", "flex")).toBe("none");
  });

  it("holds the filter at a usable minimum, so the chip gives way before it vanishes", () => {
    const min = declared(".command-bar", "--command-bar-field-min");
    expect(Number.parseInt(min ?? "0", 10)).toBeGreaterThanOrEqual(96);
    expect(declared(".command-bar__field", "min-width")).toBe("var(--command-bar-field-min)");
    expect(declared(".command-bar .command-bar__project", "min-width")).toBe(
      "var(--command-bar-chip-min)",
    );
    expect(declared(".command-bar__field > svg", "flex")).toBe("none");
  });

  it("keeps the tiles one row that scrolls, with the ⇧ key pinned beside the scroller", () => {
    expect(declared(".command-bar__chips", "flex-wrap")).toBe("nowrap");
    expect(declared(".command-bar__tiles", "flex-wrap")).toBe("nowrap");
    expect(declared(".command-bar__tiles", "overflow-x")).toBe("auto");
    expect(declared(".command-bar__tiles", "min-width")).toBe("0");
    expect(declared(".command-bar__hint", "flex")).toBe("none");
  });

  it("draws the destination as a 16 line", () => {
    expect(declared(".command-bar__destination", "line-height")).toBe("var(--leading-meta)");
  });
});
