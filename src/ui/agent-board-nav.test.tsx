// @vitest-environment jsdom
import { render } from "preact";
import { act } from "preact/test-utils";
import { describe, expect, it, vi } from "vitest";
import { AgentBoardNav } from "./agent-board-nav";

const STATUS = [
  { filter: "all" as const, label: "All", count: 6, active: true },
  { filter: "asked" as const, label: "Asked", count: 1, active: false },
];
const PROJECTS = [
  { key: "deck", label: "deck · main", count: 4, active: false },
  { key: "fix", label: "deck · fix-rail · fix/rail", count: 2, active: false },
];

describe("AgentBoardNav", () => {
  it("renders STATUS then PROJECTS as two labelled listboxes with counts", () => {
    const host = document.createElement("div");
    act(() => {
      render(
        <AgentBoardNav
          status={STATUS}
          projects={PROJECTS}
          onStatusFilter={() => {}}
          onProjectFilter={() => {}}
        />,
        host,
      );
    });
    const labels = [...host.querySelectorAll(".board-label")].map((el) => el.textContent);
    expect(labels).toEqual(["Status", "Projects"]);
    const rows = [...host.querySelectorAll(".board-nav__row")].map((el) => el.textContent);
    expect(rows).toEqual(["All6", "Asked1", "deck · main4", "deck · fix-rail · fix/rail2"]);
    expect(host.querySelector(".board-nav__row[aria-selected='true']")!.textContent).toBe("All6");
    expect(host.querySelectorAll("[role='listbox']").length).toBe(2);
  });
  it("reports a status pick and toggles a project pick off on a second press", () => {
    const onStatus = vi.fn();
    const onProject = vi.fn();
    const host = document.createElement("div");
    act(() => {
      render(
        <AgentBoardNav
          status={STATUS}
          projects={[{ ...PROJECTS[0], active: true }]}
          onStatusFilter={onStatus}
          onProjectFilter={onProject}
        />,
        host,
      );
    });
    act(() => {
      host.querySelectorAll<HTMLButtonElement>(".board-nav__row")[1].click();
    });
    expect(onStatus).toHaveBeenCalledWith("asked");
    act(() => {
      host.querySelectorAll<HTMLButtonElement>(".board-nav__row")[2].click();
    });
    expect(onProject).toHaveBeenCalledWith(null);
  });
});
