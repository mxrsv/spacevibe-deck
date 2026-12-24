// @vitest-environment jsdom
import { act } from "preact/test-utils";
import { describe, expect, it, vi } from "vitest";
import type { WorktreeRemoveErrorCode } from "../host/worktree-host";
import type { AgentOption } from "../lib/agent-catalog";
import type { LaunchCommandChoices } from "../lib/launch-command";
import { click, mount, press, settle, waitUntil } from "../ui/controls/preset-test-kit";
import { CommandBar, type CommandBarProps } from "./command-bar";
import type { BarWorktreeHost } from "./use-bar-worktrees";

const AGENTS: AgentOption[] = [{ id: "codex", label: "Codex", detail: "codex", missing: false }];
const COMMANDS: Record<string, LaunchCommandChoices> = {
  codex: { default: "codex", commands: ["codex"] },
};

const wt = (path: string, branch: string, over: Record<string, unknown> = {}) => ({
  path,
  branch,
  isMain: false,
  dirtyCount: 0,
  merged: true,
  ahead: 0,
  behind: 1,
  added: 0,
  removed: 0,
  ...over,
});

const MAIN = wt("/w/deck", "main", { isMain: true, behind: 0 });
const DONE_A = wt("/w/wt/done-a", "done-a");
const DONE_B = wt("/w/wt/done-b", "done-b");
const WIP = wt("/w/wt/wip", "wip", {
  dirtyCount: 3,
  merged: false,
  ahead: 2,
  added: 40,
  removed: 6,
});
// Same commit as main: reads as merged, but a bulk run must never take it.
const FRESH = wt("/w/wt/fresh", "fresh", { behind: 0 });
const UNREADABLE = wt("/w/wt/unreadable", "unreadable", { merged: false, unknown: true });
const LATE = wt("/w/wt/late", "late", { merged: false });

type RemoveResult = { ok: true } | { ok: false; error: WorktreeRemoveErrorCode };

function host(
  worktrees: readonly ReturnType<typeof wt>[],
  remove: (path: string) => Promise<RemoveResult> = async () => ({ ok: true }),
) {
  const removeSpy = vi.fn((_repo: string, path: string) => remove(path));
  const inspect = vi.fn(async () => ({
    ok: true as const,
    defaultBranch: "main",
    worktrees: [...worktrees],
  }));
  const value = {
    available: true,
    inspect,
    branches: vi.fn(async () => ({ ok: true as const, defaultBranch: "main", branches: [] })),
    create: vi.fn(async () => ({ ok: true as const, path: "/x" })),
    remove: removeSpy,
  } satisfies BarWorktreeHost;
  return { value, removeSpy, inspect };
}

function props(worktreeHost: BarWorktreeHost, over: Partial<CommandBarProps> = {}) {
  return {
    projects: [{ path: "/w/deck", name: "deck", branch: "main", age: null }],
    currentPath: "/w/deck",
    repoPath: "/w/deck",
    agents: AGENTS,
    commands: COMMANDS,
    defaultPick: ["codex"],
    worktreeHost,
    onRun: vi.fn(),
    onPickProject: vi.fn(),
    onOpenFolder: vi.fn(),
    onClone: vi.fn(),
    onRetry: vi.fn(),
    ...over,
  } satisfies CommandBarProps;
}

const filter = (): HTMLInputElement =>
  document.querySelector("input.command-bar__filter") as HTMLInputElement;
const worktreesScope = (): HTMLElement =>
  document.querySelector('.command-bar__scope[aria-label="Worktrees"]') as HTMLElement;
const row = (label: string): HTMLElement | undefined =>
  [...document.querySelectorAll<HTMLElement>(".command-bar__hit")].find(
    (el) => el.querySelector(".command-bar__hit-name")?.textContent === label,
  );
const confirmGroup = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(".command-bar__confirm");
const buttonByText = (text: string): HTMLElement | undefined =>
  [...document.querySelectorAll<HTMLElement>("button")].find((b) =>
    b.textContent?.trim().startsWith(text),
  );
const notes = (): string[] =>
  [...document.querySelectorAll(".command-bar__row-note, .command-bar__hits-note")].map(
    (el) => el.textContent ?? "",
  );

/** Opens the Worktrees list and highlights `label` with the arrows. */
async function highlight(label: string): Promise<void> {
  if (worktreesScope().getAttribute("aria-pressed") !== "true") await click(worktreesScope());
  for (let i = 0; i < 8; i += 1) {
    if (row(label)?.hasAttribute("data-highlighted")) return;
    await press(filter(), { key: "ArrowDown" });
  }
}

describe("worktree row status marks (LW-6)", () => {
  // LBX-20: the line count in the diff colours; commits ahead and behind only in its tip.
  it("shows the uncommitted count, merged and the line count with a plain meaning", async () => {
    const h = host([MAIN, DONE_A, WIP]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(worktreesScope());
    const marks = (label: string): string[] =>
      [...(row(label)?.querySelectorAll<HTMLElement>(".command-bar__mark") ?? [])].map(
        (el) => `${el.getAttribute("aria-label")}|${el.textContent}`,
      );
    expect(marks("wip")).toEqual([
      "3 uncommitted files|3",
      "40 lines added, 6 removed since main; 2 commits ahead, 1 behind main|+40 −6",
    ]);
    const lines = row("wip")?.querySelector(".command-bar__lines");
    expect(lines?.querySelector(".diff-counts__added")?.textContent).toBe("+40");
    expect(lines?.querySelector(".diff-counts__removed")?.textContent).toBe("−6");
    // No change of its own: no count, and no ahead or behind on the row.
    expect(marks("done-a")).toEqual(["Merged into main|"]);
    expect(marks("main")).toEqual([]);
    await view.unmount();
  });
});

describe("removing one worktree (LW-6, L10)", () => {
  it("asks first for a clean merged one and removes only after Enter, without force", async () => {
    const h = host([MAIN, DONE_A]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await highlight("done-a");
    await press(filter(), { key: "Backspace" });
    expect(confirmGroup()?.textContent).toContain("Remove done-a?");
    expect(confirmGroup()?.textContent).not.toContain("anyway");
    expect(h.removeSpy).not.toHaveBeenCalled();
    await click(buttonByText("Remove") as HTMLElement);
    expect(h.removeSpy).toHaveBeenCalledTimes(1);
    expect(h.removeSpy).toHaveBeenCalledWith("/w/deck", "/w/wt/done-a");
    // The lists are read again after a success.
    expect(h.inspect.mock.calls.length).toBeGreaterThan(1);
    await view.unmount();
  });

  it("keyboard: the confirm button holds focus and the bar leaves its Enter alone, so one native press removes once", async () => {
    const h = host([MAIN, DONE_A]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await highlight("done-a");
    await press(filter(), { key: "Backspace" });
    const button = buttonByText("Remove") as HTMLElement;
    expect(document.activeElement).toBe(button);
    // jsdom does not turn Enter on a button into a click: the keydown must stay unhandled
    // (not prevented) so a browser's own activation is the single press, then click() stands in.
    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    await act(async () => {
      button.dispatchEvent(enter);
    });
    expect(enter.defaultPrevented).toBe(false);
    expect(h.removeSpy).not.toHaveBeenCalled();
    await click(button);
    expect(h.removeSpy).toHaveBeenCalledTimes(1);
    await view.unmount();
  });

  it("a rejecting host shows the unknown error, then Escape and a new attempt both work", async () => {
    let calls = 0;
    const h = host([MAIN, DONE_A], async () => {
      calls += 1;
      if (calls === 1) throw new Error("ipc down");
      return { ok: true };
    });
    const view = await mount(<CommandBar {...props(h.value)} />);
    await highlight("done-a");
    await press(filter(), { key: "Backspace" });
    await click(buttonByText("Remove") as HTMLElement);
    expect(notes()).toContain("Could not remove it");
    expect(confirmGroup()).toBeNull();
    await press(filter(), { key: "Backspace" });
    expect(confirmGroup()).not.toBeNull();
    await press(buttonByText("Remove") as HTMLElement, { key: "Escape" });
    expect(confirmGroup()).toBeNull();
    await press(filter(), { key: "Backspace" });
    await click(buttonByText("Remove") as HTMLElement);
    expect(h.removeSpy).toHaveBeenCalledTimes(2);
    await view.unmount();
  });

  it("a row whose status could not be read asks for Try remove and says why", async () => {
    const h = host([MAIN, UNREADABLE]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await highlight("unreadable");
    await press(filter(), { key: "Backspace" });
    expect(confirmGroup()?.textContent).toContain("Status could not be read.");
    expect(buttonByText("Try remove")).toBeDefined();
    await view.unmount();
  });

  it("a fresh worktree at main's commit is removable one by one with a simple confirm", async () => {
    const h = host([MAIN, FRESH]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await highlight("fresh");
    await press(filter(), { key: "Backspace" });
    expect(confirmGroup()?.getAttribute("data-severity")).toBe("simple");
    expect(buttonByText("Remove")).toBeDefined();
    await view.unmount();
  });

  it("Escape cancels without calling the host", async () => {
    const h = host([MAIN, DONE_A]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await highlight("done-a");
    await press(filter(), { key: "Delete" });
    expect(confirmGroup()).not.toBeNull();
    await press(buttonByText("Remove") as HTMLElement, { key: "Escape" });
    expect(confirmGroup()).toBeNull();
    expect(h.removeSpy).not.toHaveBeenCalled();
    await view.unmount();
  });

  it("names the uncommitted count and offers Try remove; a dirty refusal leaves the row", async () => {
    const h = host([MAIN, WIP], async () => ({ ok: false, error: "dirty" }));
    const view = await mount(<CommandBar {...props(h.value)} />);
    await highlight("wip");
    await press(filter(), { key: "Backspace" });
    expect(confirmGroup()?.textContent).toContain("Git will refuse while 3 files are uncommitted.");
    expect(confirmGroup()?.textContent).toContain("Not merged into main");
    expect(buttonByText("Remove anyway")).toBeUndefined();
    await click(buttonByText("Try remove") as HTMLElement);
    expect(h.removeSpy).toHaveBeenCalledWith("/w/deck", "/w/wt/wip");
    expect(confirmGroup()).toBeNull();
    expect(row("wip")).toBeDefined();
    expect(notes()).toContain("Git refused: it still has uncommitted files");
    await view.unmount();
  });

  it("never starts on the main checkout or the checkout the bar is aimed at", async () => {
    const h = host([MAIN, DONE_A]);
    const view = await mount(<CommandBar {...props(h.value, { currentPath: "/w/wt/done-a" })} />);
    await highlight("main");
    await press(filter(), { key: "Backspace" });
    expect(confirmGroup()).toBeNull();
    expect(notes()).toContain("The main checkout cannot be removed");
    expect(row("main")?.getAttribute("data-removable")).toBe("no");
    await highlight("done-a");
    await press(filter(), { key: "Backspace" });
    expect(confirmGroup()).toBeNull();
    expect(notes().some((n) => n.includes("aimed here"))).toBe(true);
    expect(h.removeSpy).not.toHaveBeenCalled();
    await view.unmount();
  });

  it("does not eat Backspace while a filter is typed", async () => {
    const h = host([MAIN, DONE_A]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(worktreesScope());
    await act(async () => {
      filter().value = "done";
      filter().dispatchEvent(new Event("input", { bubbles: true }));
    });
    await settle();
    await press(filter(), { key: "Backspace" });
    expect(confirmGroup()).toBeNull();
    await view.unmount();
  });

  it("timed-out says the worktree may be half removed and offers no retry", async () => {
    const h = host([MAIN, DONE_A], async () => ({ ok: false, error: "timed-out" }));
    const view = await mount(<CommandBar {...props(h.value)} />);
    await highlight("done-a");
    await press(filter(), { key: "Backspace" });
    await click(buttonByText("Remove") as HTMLElement);
    expect(notes().some((n) => n.includes("half removed"))).toBe(true);
    expect(buttonByText("Retry")).toBeUndefined();
    // Starting again does nothing: the row stays frozen and the host is not called twice.
    await press(filter(), { key: "Backspace" });
    expect(confirmGroup()).toBeNull();
    expect(h.removeSpy).toHaveBeenCalledTimes(1);
    await view.unmount();
  });
});

describe("Clean up merged (LW-6)", () => {
  it("is the first Worktrees row and counts only clean merged rows", async () => {
    const h = host([MAIN, DONE_A, WIP, DONE_B, LATE]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(worktreesScope());
    const labels = [...document.querySelectorAll(".command-bar__hit-name")].map(
      (el) => el.textContent,
    );
    expect(labels[0]).toBe("Clean up 2 merged");
    await view.unmount();
  });

  it("leaves out unreadable rows and a fresh worktree at main's commit", async () => {
    const h = host([MAIN, DONE_A, FRESH, UNREADABLE]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(worktreesScope());
    await click(row("Clean up 1 merged") as HTMLElement);
    expect(
      [...document.querySelectorAll(".command-bar__bulk-list li")].map((li) => li.textContent),
    ).toEqual(["done-a"]);
    await view.unmount();
  });

  it("leaves the aimed checkout out of the bulk list and never removes it", async () => {
    const h = host([MAIN, DONE_A, DONE_B]);
    const view = await mount(<CommandBar {...props(h.value, { currentPath: "/w/wt/done-b" })} />);
    await click(worktreesScope());
    await click(row("Clean up 1 merged") as HTMLElement);
    expect(
      [...document.querySelectorAll(".command-bar__bulk-list li")].map((li) => li.textContent),
    ).toEqual(["done-a"]);
    await click(buttonByText("Remove 1") as HTMLElement);
    expect(h.removeSpy.mock.calls.map((c) => c[1])).toEqual(["/w/wt/done-a"]);
    await view.unmount();
  });

  it("reports a partial run: first removed, second fails, nothing after", async () => {
    const h = host([MAIN, DONE_A, DONE_B], async (path) =>
      path.endsWith("done-b") ? { ok: false, error: "locked" } : { ok: true },
    );
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(worktreesScope());
    await click(row("Clean up 2 merged") as HTMLElement);
    await click(buttonByText("Remove 2") as HTMLElement);
    expect(h.removeSpy).toHaveBeenCalledTimes(2);
    expect(notes().some((n) => n.startsWith("Removed 1 of 2. Stopped at done-b"))).toBe(true);
    await view.unmount();
  });

  it("is absent when nothing qualifies", async () => {
    const h = host([MAIN, WIP, LATE]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(worktreesScope());
    expect(row("Clean up 0 merged")).toBeUndefined();
    expect(document.querySelector('[data-kind="cleanup"]')).toBeNull();
    await view.unmount();
  });

  it("lists exactly the candidates, then removes them in order after one confirm", async () => {
    const h = host([MAIN, DONE_A, WIP, DONE_B, LATE]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(worktreesScope());
    await click(row("Clean up 2 merged") as HTMLElement);
    expect(
      [...document.querySelectorAll(".command-bar__bulk-list li")].map((li) => li.textContent),
    ).toEqual(["done-a", "done-b"]);
    expect(h.removeSpy).not.toHaveBeenCalled();
    await click(buttonByText("Remove 2") as HTMLElement);
    expect(h.removeSpy.mock.calls.map((c) => c[1])).toEqual(["/w/wt/done-a", "/w/wt/done-b"]);
    expect(notes()).toContain("Removed 2 of 2");
    await view.unmount();
  });

  it("removes one at a time and stops at the first failure, reporting it", async () => {
    let active = 0;
    let overlap = false;
    const h = host([MAIN, DONE_A, DONE_B], async (path) => {
      active += 1;
      if (active > 1) overlap = true;
      await new Promise((r) => setTimeout(r, 5));
      active -= 1;
      return path.endsWith("done-a") ? { ok: false, error: "locked" } : { ok: true };
    });
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(worktreesScope());
    await click(row("Clean up 2 merged") as HTMLElement);
    await click(buttonByText("Remove 2") as HTMLElement);
    expect(h.removeSpy).toHaveBeenCalledTimes(1);
    expect(overlap).toBe(false);
    expect(notes().some((n) => n.startsWith("Removed 0 of 2. Stopped at done-a"))).toBe(true);
    await view.unmount();
  });
});

describe("removal from the branch zone's menu (LW-6, LBX-16)", () => {
  const checkout = (label: string): HTMLElement =>
    [...document.querySelectorAll<HTMLElement>('[role="menuitem"][data-checkout]')].find((el) =>
      el.textContent?.startsWith(label),
    ) as HTMLElement;

  it("shows status marks, confirms inline on ⌫ and removes without force", async () => {
    const h = host([MAIN, WIP]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(document.querySelector(".command-bar__checkout") as HTMLElement);
    expect(checkout("wip").querySelector('[aria-label="3 uncommitted files"]')).not.toBeNull();
    await press(checkout("wip"), { key: "Backspace" });
    expect(confirmGroup()?.textContent).toContain("Git will refuse while 3 files are uncommitted.");
    expect(buttonByText("Remove anyway")).toBeUndefined();
    expect(h.removeSpy).not.toHaveBeenCalled();
    await click(buttonByText("Try remove") as HTMLElement);
    expect(h.removeSpy).toHaveBeenCalledExactlyOnceWith("/w/deck", "/w/wt/wip");
    await view.unmount();
  });

  it("does not start on the main checkout", async () => {
    const h = host([MAIN, DONE_A]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(document.querySelector(".command-bar__checkout") as HTMLElement);
    await press(checkout("main"), { key: "Backspace" });
    expect(confirmGroup()).toBeNull();
    expect(h.removeSpy).not.toHaveBeenCalled();
    await view.unmount();
  });

  // LBX-16, DL-21.11: one ⋯ per linked worktree; its menu holds the removal.
  const more = (label: string): HTMLElement | null =>
    document.querySelector<HTMLElement>(`button[aria-label="More actions for ${label}"]`);
  const removeEntry = (): HTMLElement | undefined =>
    [...document.querySelectorAll<HTMLElement>('[data-slot="dropdown-menu-item"]')].find((el) =>
      el.textContent?.includes("Remove worktree…"),
    );
  /** A real activation: Base UI answers the click a press produces, then settles its timers. */
  async function activate(element: HTMLElement | null | undefined): Promise<void> {
    await act(async () => {
      element?.click();
    });
    await settle(50);
  }

  it("a linked worktree's ⋯ opens Remove worktree…, which starts the inline confirm", async () => {
    const h = host([MAIN, DONE_A]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(document.querySelector(".command-bar__checkout") as HTMLElement);
    expect(more("main")).toBeNull();
    await activate(more("done-a"));
    await waitUntil(() => removeEntry() !== undefined);
    await activate(removeEntry());
    await waitUntil(() => confirmGroup() !== null);
    expect(confirmGroup()?.textContent).toContain("Remove done-a?");
    expect(h.removeSpy).not.toHaveBeenCalled();
    await view.unmount();
  });

  it("a right-click on the row opens the same menu", async () => {
    const h = host([MAIN, DONE_A]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(document.querySelector(".command-bar__checkout") as HTMLElement);
    let cancelled = false;
    await act(async () => {
      const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
      checkout("done-a").dispatchEvent(event);
      cancelled = event.defaultPrevented;
    });
    await waitUntil(() => removeEntry() !== undefined);
    expect(cancelled).toBe(true);
    // The main checkout has no menu: its right-click stays the platform's.
    let mainCancelled = true;
    await act(async () => {
      const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
      checkout("main").dispatchEvent(event);
      mainCancelled = event.defaultPrevented;
    });
    expect(mainCancelled).toBe(false);
    await view.unmount();
  });
});
