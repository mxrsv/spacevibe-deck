// @vitest-environment jsdom
import { act } from "preact/test-utils";
import { describe, expect, it, vi } from "vitest";
import type { WorktreeRemoveErrorCode } from "../host/worktree-host";
import type { AgentOption } from "../lib/agent-catalog";
import type { LaunchCommandChoices } from "../lib/launch-command";
import { click, mount, press, settle } from "../ui/controls/preset-test-kit";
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
  behind: 0,
  ...over,
});

const MAIN = wt("/w/deck", "main", { isMain: true });
const DONE_A = wt("/w/wt/done-a", "done-a");
const DONE_B = wt("/w/wt/done-b", "done-b");
const WIP = wt("/w/wt/wip", "wip", { dirtyCount: 3, merged: false, ahead: 2 });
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
  document.querySelector('input[aria-label="Filter agents or projects"]') as HTMLInputElement;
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
  it("shows the uncommitted count, merged and ahead with a plain meaning", async () => {
    const h = host([MAIN, DONE_A, WIP]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(worktreesScope());
    const marks = (label: string): string[] =>
      [...(row(label)?.querySelectorAll<HTMLElement>(".command-bar__mark") ?? [])].map(
        (el) => `${el.getAttribute("aria-label")}|${el.textContent}`,
      );
    expect(marks("wip")).toEqual(["3 uncommitted files|3", "2 commits ahead|2"]);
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
    await press(buttonByText("Remove") as HTMLElement, { key: "Enter" });
    await click(buttonByText("Remove") as HTMLElement);
    expect(h.removeSpy).toHaveBeenCalledTimes(1);
    expect(h.removeSpy).toHaveBeenCalledWith("/w/deck", "/w/wt/done-a");
    // The lists are read again after a success.
    expect(h.inspect.mock.calls.length).toBeGreaterThan(1);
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

  it("names the uncommitted count and offers Remove anyway; a dirty refusal leaves the row", async () => {
    const h = host([MAIN, WIP], async () => ({ ok: false, error: "dirty" }));
    const view = await mount(<CommandBar {...props(h.value)} />);
    await highlight("wip");
    await press(filter(), { key: "Backspace" });
    expect(confirmGroup()?.textContent).toContain("3 uncommitted files will be lost");
    expect(confirmGroup()?.textContent).toContain("Not merged into main");
    await click(buttonByText("Remove anyway") as HTMLElement);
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

describe("removal from the chip menu (LW-6)", () => {
  const checkout = (label: string): HTMLElement =>
    [...document.querySelectorAll<HTMLElement>('[role="menuitem"][data-checkout]')].find((el) =>
      el.textContent?.startsWith(label),
    ) as HTMLElement;

  it("shows status marks, confirms inline on ⌫ and removes without force", async () => {
    const h = host([MAIN, WIP]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(document.querySelector(".command-bar__project") as HTMLElement);
    expect(checkout("wip").querySelector('[aria-label="3 uncommitted files"]')).not.toBeNull();
    await press(checkout("wip"), { key: "Backspace" });
    expect(confirmGroup()?.textContent).toContain("3 uncommitted files will be lost");
    expect(h.removeSpy).not.toHaveBeenCalled();
    await click(buttonByText("Remove anyway") as HTMLElement);
    expect(h.removeSpy).toHaveBeenCalledExactlyOnceWith("/w/deck", "/w/wt/wip");
    await view.unmount();
  });

  it("does not start on the main checkout", async () => {
    const h = host([MAIN, DONE_A]);
    const view = await mount(<CommandBar {...props(h.value)} />);
    await click(document.querySelector(".command-bar__project") as HTMLElement);
    await press(checkout("main"), { key: "Backspace" });
    expect(confirmGroup()).toBeNull();
    expect(h.removeSpy).not.toHaveBeenCalled();
    await view.unmount();
  });
});
