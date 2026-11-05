// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { mount } from "../controls/preset-test-kit";
import { ChangeStatusMark } from "./change-status-mark";

describe("ChangeStatusMark (P11)", () => {
  it("names each status for assistive technology and draws a mark, never a letter", async () => {
    for (const [status, word] of [
      ["modified", "Modified"],
      ["renamed", "Renamed"],
      ["added", "Added"],
      ["untracked", "Untracked"],
      ["deleted", "Deleted"],
    ] as const) {
      const view = await mount(<ChangeStatusMark status={status} />);
      const mark = view.host.querySelector<HTMLElement>('[role="img"]');
      expect(mark?.getAttribute("aria-label")).toBe(word);
      expect(mark?.getAttribute("data-change-status")).toBe(status);
      expect(mark?.textContent).toBe("");
      await view.unmount();
    }
  });

  it("draws a dot for a modified file and a glyph for an added or a deleted one", async () => {
    const modified = await mount(<ChangeStatusMark status="modified" />);
    expect(modified.host.querySelector("[data-change-dot]")).not.toBeNull();
    expect(modified.host.querySelector("svg")).toBeNull();
    await modified.unmount();
    for (const status of ["added", "deleted"] as const) {
      const view = await mount(<ChangeStatusMark status={status} />);
      expect(view.host.querySelector("svg")).not.toBeNull();
      expect(view.host.querySelector("[data-change-dot]")).toBeNull();
      await view.unmount();
    }
  });
});
