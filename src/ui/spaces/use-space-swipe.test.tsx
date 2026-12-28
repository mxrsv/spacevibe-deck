// @vitest-environment jsdom
import { render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSpaceSwipe } from "./use-space-swipe";

const host = document.createElement("div");

afterEach(() => {
  act(() => render(null, host));
  host.remove();
});

function mount() {
  const onSwipe = vi.fn();
  function Strip() {
    useSpaceSwipe(() => host.querySelector(".stage__tabs"), onSwipe);
    return (
      <div>
        <aside />
        <div class="stage__tabs">
          <div class="pane" />
        </div>
      </div>
    );
  }
  document.body.append(host);
  act(() => render(<Strip />, host));
  return { onSwipe, outside: host.querySelector("aside")!, pane: host.querySelector(".pane")! };
}

function wheel(target: Element, deltaX: number, timeStamp: number, deltaY = 0) {
  const event = new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaX, deltaY });
  Object.defineProperty(event, "timeStamp", { value: timeStamp });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

describe("useSpaceSwipe", () => {
  it("ignores a swipe outside the strip and still accepts one inside", () => {
    const { onSwipe, outside, pane } = mount();
    expect(wheel(outside, 80, 0)).toBe(false);
    expect(onSwipe).not.toHaveBeenCalled();
    expect(wheel(pane, -80, 10)).toBe(true);
    expect(onSwipe.mock.calls).toEqual([[-1]]);
  });

  it("leaves vertical scrolling alone and counts horizontal momentum only once", () => {
    const { onSwipe, pane } = mount();
    expect(wheel(pane, 70, 0, 90)).toBe(false);
    wheel(pane, 40, 10);
    expect(onSwipe).not.toHaveBeenCalled();
    wheel(pane, 20, 20);
    expect(onSwipe.mock.calls).toEqual([[1]]);
    wheel(pane, 90, 30);
    expect(onSwipe).toHaveBeenCalledTimes(1);
    wheel(pane, -60, 300);
    expect(onSwipe.mock.calls).toEqual([[1], [-1]]);
  });
});
