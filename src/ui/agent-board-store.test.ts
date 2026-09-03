import { beforeEach, describe, expect, it } from "vitest";
import { resetOpenSequence, UNSEQUENCED } from "../lib/open-sequence";
import {
  agentBoardOpen,
  agentBoardOpenedAt,
  agentBoardSurfaceActive,
  boardHeldOrder,
  boardProjectFilter,
  boardSelectedPaneId,
  boardStatusFilter,
  closeAgentBoard,
  notePaneIds,
  openAgentBoard,
  paneOrdinals,
  resetAgentBoardStore,
  selectBoardCard,
  stepAgentBoardBack,
} from "./agent-board-store";

describe("agent-board-store", () => {
  beforeEach(() => {
    resetOpenSequence();
    resetAgentBoardStore();
  });

  it("allocates an ordinal once per pane id in first-seen order and drops gone panes", () => {
    notePaneIds([7, 3]);
    const first = paneOrdinals.value;
    expect([...first.entries()]).toEqual([
      [7, 1],
      [3, 2],
    ]);
    notePaneIds([3, 9]);
    expect([...paneOrdinals.value.entries()]).toEqual([
      [3, 2],
      [9, 3],
    ]);
    expect(paneOrdinals.value).not.toBe(first);
  });
  it("opens once, takes one open-order slot, and steps back without losing the chip", () => {
    openAgentBoard();
    expect(agentBoardOpen.value).toBe(true);
    expect(agentBoardSurfaceActive.value).toBe(true);
    const slot = agentBoardOpenedAt.value;
    expect(slot).not.toBe(UNSEQUENCED);
    stepAgentBoardBack();
    expect(agentBoardOpen.value).toBe(true);
    expect(agentBoardSurfaceActive.value).toBe(false);
    openAgentBoard();
    expect(agentBoardOpenedAt.value).toBe(slot);
  });
  it("snapshots the held order on select and clears it on deselect", () => {
    selectBoardCard(4, [4, 2, 9]);
    expect(boardSelectedPaneId.value).toBe(4);
    expect(boardHeldOrder.value).toEqual([4, 2, 9]);
    selectBoardCard(null, []);
    expect(boardSelectedPaneId.value).toBeNull();
    expect(boardHeldOrder.value).toBeNull();
  });
  it("close resets every Board-local value and the chip", () => {
    openAgentBoard();
    boardStatusFilter.value = "asked";
    boardProjectFilter.value = "deck";
    selectBoardCard(4, [4]);
    closeAgentBoard();
    expect(agentBoardOpen.value).toBe(false);
    expect(agentBoardSurfaceActive.value).toBe(false);
    expect(agentBoardOpenedAt.value).toBe(UNSEQUENCED);
    expect(boardStatusFilter.value).toBe("all");
    expect(boardProjectFilter.value).toBeNull();
    expect(boardSelectedPaneId.value).toBeNull();
    expect(boardHeldOrder.value).toBeNull();
  });
});
