import { signal } from "@preact/signals";
import { nextOpenSequence, UNSEQUENCED } from "../lib/open-sequence";
import type { BoardStatusFilter } from "./agent-board-model";

/**
 * The Agent Board's window-scoped state (spec §4.2, §11.3) — the browser
 * store's shape, deliberately NOT `boardOpen` in `chrome/events.ts`, which is
 * the Open Board's. Three signals say whether the chip exists, where it sits
 * in the strip's open order, and whether it holds the stage; the rest is
 * Board-local and resets when the chip closes (§4.4).
 */
export const agentBoardOpen = signal(false);
export const agentBoardOpenedAt = signal(UNSEQUENCED);
export const agentBoardSurfaceActive = signal(false);

export const boardSelectedPaneId = signal<number | null>(null);
export const boardStatusFilter = signal<BoardStatusFilter>("all");
export const boardProjectFilter = signal<string | null>(null);
export const boardHeldOrder = signal<readonly number[] | null>(null);

export function openAgentBoard(): void {
  if (!agentBoardOpen.value) {
    agentBoardOpen.value = true;
    agentBoardOpenedAt.value = nextOpenSequence();
  }
  agentBoardSurfaceActive.value = true;
}

export function activateAgentBoard(): void {
  if (agentBoardOpen.value) {
    agentBoardSurfaceActive.value = true;
  }
}

export function stepAgentBoardBack(): void {
  agentBoardSurfaceActive.value = false;
}

export function selectBoardCard(paneId: number | null, currentOrder: readonly number[]): void {
  boardSelectedPaneId.value = paneId;
  boardHeldOrder.value = paneId === null ? null : [...currentOrder];
}

function resetBoardLocal(): void {
  boardSelectedPaneId.value = null;
  boardStatusFilter.value = "all";
  boardProjectFilter.value = null;
  boardHeldOrder.value = null;
}

export function closeAgentBoard(): void {
  agentBoardOpen.value = false;
  agentBoardSurfaceActive.value = false;
  agentBoardOpenedAt.value = UNSEQUENCED;
  resetBoardLocal();
}

export function resetAgentBoardStore(): void {
  closeAgentBoard();
}
