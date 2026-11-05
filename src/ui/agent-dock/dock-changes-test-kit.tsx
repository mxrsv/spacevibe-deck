import { signal } from "@preact/signals";
import { vi } from "vitest";
import type { ChangeEntry, ChangesSnapshot } from "../../host/git-changes-host";
import type { ChangesController, ChangesState } from "../../files/changes/changes-controller";
import type { DiffSidesPorts } from "../../files/changes/diff-sides";
import { createDiffSelection, type DiffSelectionStore } from "../../files/changes/diff-selection";
import { DockChanges } from "./dock-changes";
import { testFileBodies } from "./dock-files-test-kit";
import { DockChangesWatch } from "./dock-changes-watch";

/**
 * The Changes view's test harness: a fake controller over a six-file checkout, the section the
 * dock mounts (the watch beside the view), and the DOM readers the tests share. Each test file
 * keeps its own `vi.mock` block, which has to hoist beside the imports it stubs.
 */

export const ROOT = "/work/repo";

export const entry = (over: Partial<ChangeEntry> & Pick<ChangeEntry, "path">): ChangeEntry => ({
  status: "modified",
  oldPath: null,
  added: 2,
  removed: 1,
  binary: false,
  counted: true,
  ...over,
});

export const ENTRIES: ChangeEntry[] = [
  entry({ path: "src/ui/a.ts", added: 5, removed: 2 }),
  entry({ path: "src/ui/deep/b.ts", added: 3, removed: 1 }),
  entry({ path: "src/lib/c.ts", status: "added", added: 10, removed: 0 }),
  entry({ path: "old.txt", status: "deleted", added: 0, removed: 9 }),
  entry({ path: "img.png", status: "added", added: 0, removed: 0, binary: true }),
  entry({ path: "scratch.txt", status: "untracked", added: 7, removed: 0 }),
];

export function snapshot(
  entries: ChangeEntry[],
  over: Partial<ChangesSnapshot> = {},
): ChangesSnapshot {
  return {
    kind: "changes",
    branch: "feat/x",
    detached: false,
    oid: null,
    initial: false,
    entries,
    omitted: 0,
    totals: {
      added: entries.reduce((sum, item) => sum + item.added, 0),
      removed: entries.reduce((sum, item) => sum + item.removed, 0),
    },
    ...over,
  };
}

export function fakeChanges(initial: Partial<ChangesState> = {}) {
  const state = signal<ChangesState>({
    root: ROOT,
    snapshot: snapshot(ENTRIES),
    failure: null,
    reading: false,
    ...initial,
  });
  const controller: ChangesController = {
    state,
    readCount: signal(1),
    setShown: vi.fn<ChangesController["setShown"]>(),
    setWindowVisible: vi.fn<ChangesController["setWindowVisible"]>(),
    trigger: vi.fn<ChangesController["trigger"]>(),
    turnEnded: vi.fn<ChangesController["turnEnded"]>(),
    dispose: vi.fn<ChangesController["dispose"]>(),
  };
  const diff = createDiffSelection(state);
  return { controller, state, diff };
}

/** What `AgentDock` mounts for Changes: the watch beside the section. */
export const files = testFileBodies().controller;
/** Both sides read as one-line files: the cards load, the tests here look at the list. */
export const ports: DiffSidesPorts = {
  statFiles: async (_root, paths) =>
    paths.map((path) => ({ path, exists: true, mtimeMs: 1, size: 4 })),
  readFile: async () => ({
    kind: "ok",
    content: "new\n",
    eol: "lf",
    encoding: "utf-8",
    bytes: 4,
    mixedEol: false,
    readOnly: false,
    reason: null,
    mtimeMs: 1,
    size: 4,
    writable: true,
  }),
  readHeadFile: async () => ({
    kind: "ok",
    content: "old\n",
    eol: "lf",
    encoding: "utf-8",
    bytes: 4,
    mixedEol: false,
  }),
};
export const section = (
  controller: ChangesController,
  diff: DiffSelectionStore,
  root: string | null = ROOT,
) => (
  <>
    <DockChangesWatch root={root} changes={controller} diff={diff} />
    <DockChanges root={root} changes={controller} controller={files} ports={ports} />
  </>
);

export const row = (key: string): HTMLElement =>
  document.body.querySelector(`[data-change-row="${key}"]`) as HTMLElement;
export const rowKeys = (): (string | null)[] =>
  [...document.body.querySelectorAll("[data-change-row]")].map((r) =>
    r.getAttribute("data-change-row"),
  );
export const text = (): string => document.body.textContent ?? "";
export const foldButton = (path: string): HTMLElement =>
  document.body.querySelector(`[data-card-path="${path}"] button[aria-expanded]`) as HTMLElement;
export const flashed = (): (string | null)[] =>
  [...document.body.querySelectorAll("[data-flash]")].map((card) =>
    card.getAttribute("data-card-path"),
  );
export const squash = (value: string | null | undefined): string =>
  (value ?? "").replace(/\s+/g, " ");

/** Resize the window the way the browser reports it: the column's tree is a wide-window thing. */
export function resizeTo(width: number): void {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  window.dispatchEvent(new Event("resize"));
}
