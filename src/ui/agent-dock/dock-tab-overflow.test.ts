import { describe, expect, it } from "vitest";
import { scrollArrowsFit, STRIP_ARROW_ROOM } from "./dock-tab-overflow";

/**
 * The capture that found it: the dock then rested at 320, which left the tab region 72 wide between
 * the four view icons and `+`. One tab is 102 wide at its narrowest, so the tabs ran past the
 * region, the arrows showed, took 64 of the 72, and the tab sat as a sliver between two chevrons.
 * The arrows now show only when the region keeps a whole tab after they take theirs. The dock rests
 * at the mock's 360 now (a region of 111) and widens to 560 (a region of 311).
 */
const REST_REGION = 111;
const WIDE_REGION = 311;
const TAB_MIN = 102;
const DIRTY_TAB_MIN = 116;
const arrowsFor = (over: Partial<Parameters<typeof scrollArrowsFit>[0]>) =>
  scrollArrowsFit({
    scrollWidth: 900,
    clientWidth: 440,
    arrowsShown: false,
    tabMinWidth: TAB_MIN,
    ...over,
  });

describe("when the strip draws its scroll arrows", () => {
  it("reserves two 28 boxes and the gaps around them", () => {
    expect(STRIP_ARROW_ROOM).toBe(64);
  });

  it("draws none while the tabs fit their region", () => {
    expect(arrowsFor({ scrollWidth: 300, clientWidth: 300 })).toBe(false);
    expect(arrowsFor({ scrollWidth: 104, clientWidth: 112 })).toBe(false);
  });

  it("draws none in a region too narrow for the arrows and a tab, however many tabs overflow it", () => {
    expect(arrowsFor({ scrollWidth: TAB_MIN, clientWidth: 72 })).toBe(false);
    expect(arrowsFor({ scrollWidth: 400, clientWidth: 72 })).toBe(false);
  });

  it("draws none in the resting 360 dock: one tab fits, an unsaved one scrolls by wheel as the mock's does", () => {
    expect(arrowsFor({ scrollWidth: TAB_MIN, clientWidth: REST_REGION })).toBe(false);
    expect(
      arrowsFor({
        scrollWidth: DIRTY_TAB_MIN,
        clientWidth: REST_REGION,
        tabMinWidth: DIRTY_TAB_MIN,
      }),
    ).toBe(false);
    expect(arrowsFor({ scrollWidth: 400, clientWidth: REST_REGION })).toBe(false);
  });

  it("draws them in the widened 560 dock when many tabs run past the region", () => {
    expect(arrowsFor({ scrollWidth: 700, clientWidth: WIDE_REGION })).toBe(true);
  });

  it("draws them in a wider dock whose tabs run past the region", () => {
    expect(arrowsFor({})).toBe(true);
  });

  it("draws them when the region keeps exactly one whole tab, and not one pixel less", () => {
    expect(arrowsFor({ scrollWidth: 500, clientWidth: TAB_MIN + STRIP_ARROW_ROOM })).toBe(true);
    expect(arrowsFor({ scrollWidth: 500, clientWidth: TAB_MIN + STRIP_ARROW_ROOM - 1 })).toBe(
      false,
    );
  });

  it("gives the same answer whether or not the arrows are showing, so showing them never flips it", () => {
    expect(arrowsFor({ clientWidth: 440, arrowsShown: false })).toBe(true);
    expect(arrowsFor({ clientWidth: 440 - STRIP_ARROW_ROOM, arrowsShown: true })).toBe(true);
    // The squeezed state of the capture: arrows up, region 8 wide. They go, and stay gone.
    expect(arrowsFor({ clientWidth: 8, arrowsShown: true, scrollWidth: TAB_MIN })).toBe(false);
    expect(arrowsFor({ clientWidth: 72, arrowsShown: false, scrollWidth: TAB_MIN })).toBe(false);
  });

  it("reads an unmeasured tab (none open, or no layout) as needing no room", () => {
    expect(arrowsFor({ tabMinWidth: 0, clientWidth: 100, scrollWidth: 500 })).toBe(true);
  });
});
