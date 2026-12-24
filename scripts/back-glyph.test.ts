import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * DL-14.8: every Back control in Deck draws `BACK_GLYPH`, the arrow with a shaft (owner,
 * 2026-11-07). Back controls were drawn with three different glyphs before (a chevron, a
 * Phosphor caret, the arrow), and a new screen copies whichever it opens first, so this holds
 * the one glyph. A file that renders a Back control must draw it through `BACK_GLYPH`.
 *
 * The gallery's layout mocks are left out: they are proposals, not shipping UI (R7).
 */

const SOURCE_ROOT = fileURLToPath(new URL("../src/", import.meta.url));

function sourceFiles(dir = SOURCE_ROOT): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "gallery" ? [] : sourceFiles(full);
    const shipping = entry.name.endsWith(".tsx") || entry.name.endsWith(".ts");
    return shipping && !/\.test\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

/** A Back control: its accessible name or tooltip says Back, or its visible label is Back. */
const BACK_CONTROL = /(?:aria-label|title)="Back\b|>\s*Back\s*(?:<|$)|\/>\s*Back\b/m;

describe("Back controls (DL-14.8)", () => {
  const backFiles = sourceFiles()
    .map((full) => ({
      path: relative(SOURCE_ROOT, full).replaceAll("\\", "/"),
      text: readFileSync(full, "utf8"),
    }))
    .filter((file) => BACK_CONTROL.test(file.text));

  it("finds the Back controls it guards", () => {
    expect(backFiles.length).toBeGreaterThanOrEqual(8);
  });

  it("draws every Back control with BACK_GLYPH", () => {
    const off = backFiles.filter((file) => !file.text.includes("BACK_GLYPH")).map((f) => f.path);
    expect(off).toEqual([]);
  });
});
