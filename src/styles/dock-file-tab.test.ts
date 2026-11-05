import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseRules } from "./css-weight-sites";

/**
 * The agent dock's file tab (RCP-20, MPR-5). jsdom does not load the sheet, so this reads it for
 * the one rule the strip's layout leans on: a tab yields to exactly its parts and keeps a 40 title,
 * so the title truncates first and the tab never collapses to a sliver.
 */
const FILE = "src/styles/14b-dock-surfaces.css";
const rules = parseRules(FILE, readFileSync(FILE, "utf8"));
const value = (selector: string, prop: string): string | undefined =>
  rules
    .filter((rule) => rule.selectors.includes(selector))
    .flatMap((rule) => rule.declarations)
    .findLast((declaration) => declaration.prop === prop)?.value;
const squash = (text: string | undefined): string | undefined => text?.replace(/\s+/g, " ").trim();

describe("the dock file tab's width", () => {
  it("is at least its padding, glyph, 40 title, unsaved dot and close box", () => {
    const min = squash(value(".dock-file-tab", "min-width")) ?? "";
    for (const part of [
      "2 * var(--space-in-lg)",
      "var(--icon-14)",
      "var(--tab-title-min)",
      "var(--tab-dot)",
      "var(--icon-box-20)",
    ]) {
      expect(min, `min-width lacks ${part}`).toContain(part);
    }
  });

  it("adds the dot's room only for an unsaved tab", () => {
    expect(value(".dock-file-tab", "--tab-dot")).toBe("0px");
    expect(squash(value(".dock-file-tab[data-dirty]", "--tab-dot"))).toBe(
      "calc(var(--space-8) + var(--space-icon-label))",
    );
  });
});
