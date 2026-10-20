// @vitest-environment jsdom
import { render } from "preact";
import { act } from "preact/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Switch } from "./switch";

describe("Switch", () => {
  let host: HTMLDivElement;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.appendChild(host);
  });

  const mount = (checked: boolean, onToggle: () => void, extra: object = {}): HTMLButtonElement => {
    act(() => {
      render(<Switch label="Pane bar" checked={checked} onToggle={onToggle} {...extra} />, host);
    });
    return host.querySelector("button") as HTMLButtonElement;
  };

  it("names itself and reports its value to assistive technology and to its variants", () => {
    const control = mount(true, vi.fn());

    expect(control.getAttribute("role")).toBe("switch");
    expect(control.getAttribute("aria-label")).toBe("Pane bar");
    expect(control.getAttribute("aria-checked")).toBe("true");
    expect(control.dataset.state).toBe("checked");
  });

  it("reads unchecked from `checked={false}`", () => {
    const control = mount(false, vi.fn());

    expect(control.getAttribute("aria-checked")).toBe("false");
    expect(control.dataset.state).toBe("unchecked");
  });

  it("calls onToggle once per click", () => {
    const onToggle = vi.fn();
    const control = mount(false, onToggle);

    act(() => {
      control.click();
    });

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("does not fire when `disabled`, and keeps its tab stop when only `aria-disabled`", () => {
    const onToggle = vi.fn();
    const disabled = mount(false, onToggle, { disabled: true });
    act(() => {
      disabled.click();
    });
    expect(onToggle).not.toHaveBeenCalled();

    const unavailable = mount(false, onToggle, { "aria-disabled": true });
    expect(unavailable.hasAttribute("disabled")).toBe(false);
    expect(unavailable.tabIndex).toBeGreaterThanOrEqual(0);
  });

  it("forwards a ref to the button, so an asChild wrapper can focus it", () => {
    const ref = { current: null as HTMLButtonElement | null };
    act(() => {
      render(<Switch ref={ref} label="Pane bar" checked onToggle={vi.fn()} />, host);
    });

    expect(ref.current).toBe(host.querySelector("button"));
  });
});
