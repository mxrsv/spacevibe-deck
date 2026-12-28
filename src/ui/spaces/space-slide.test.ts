// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as motion from "./space-motion";
import { createSpaceSlider } from "./space-slide";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mount(reducedMotion = false) {
  vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion }));
  const host = document.createElement("div");
  const stage = document.createElement("div");
  host.append(stage);
  const snapshot = vi.fn(() => "outgoing pane");
  const slider = createSpaceSlider({
    stage: () => stage,
    rects: () => [{ id: 7, left: 0, top: 0, right: 100, bottom: 42 }],
    snapshot,
    font: () => ({ family: "monospace", size: 16 }),
  });
  return { slider, host, stage, snapshot };
}

describe("space slide", () => {
  it.each([1, -1] as const)(
    "sends the ghost opposite the incoming stage for direction %i",
    async (direction) => {
      const { slider, host, stage, snapshot } = mount();
      const slideIn = vi.spyOn(motion, "slideIn");
      const recede = vi.spyOn(motion, "recede");

      const play = slider.capture(direction);
      expect(snapshot).toHaveBeenCalledWith(7, 2);
      expect(host.querySelector(".space-ghost")).toBeNull();
      snapshot.mockReturnValue("incoming pane");
      play();

      const ghost = host.querySelector(".space-ghost");
      expect(ghost?.nextElementSibling).toBe(stage);
      expect(ghost?.getAttribute("aria-hidden")).toBe("true");
      expect(ghost?.textContent).toBe("outgoing pane");
      expect(slideIn).toHaveBeenCalledWith(stage, direction);
      expect(recede).toHaveBeenCalledWith(ghost, -direction);
      expect(host.classList.contains("is-sliding")).toBe(true);
      expect(stage.style.willChange).toBe("transform");

      // jsdom has no Web Animations API, so both motions settle without a frame.
      await vi.waitFor(() => expect(host.querySelector(".space-ghost")).toBeNull());
      expect(host.classList.contains("is-sliding")).toBe(false);
      expect(stage.style.willChange).toBe("");
    },
  );

  it("skips the snapshot and both motions under reduced motion", () => {
    const { slider, host, stage, snapshot } = mount(true);
    const slideIn = vi.spyOn(motion, "slideIn");
    const recede = vi.spyOn(motion, "recede");

    slider.capture(1)();

    expect(snapshot).not.toHaveBeenCalled();
    expect(slideIn).not.toHaveBeenCalled();
    expect(recede).not.toHaveBeenCalled();
    expect(host.querySelector(".space-ghost")).toBeNull();
    expect(stage.style.willChange).toBe("");
  });
});
