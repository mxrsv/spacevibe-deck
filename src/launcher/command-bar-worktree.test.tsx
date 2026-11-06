// @vitest-environment jsdom
import { act } from "preact/test-utils";
import { describe, expect, it, vi } from "vitest";
import type { AgentOption } from "../lib/agent-catalog";
import type { LaunchCommandChoices } from "../lib/launch-command";
import { click, mount, press, settle } from "../ui/controls/preset-test-kit";
import { CommandBar, type CommandBarProps } from "./command-bar";
import type { BarWorktreeHost } from "./use-bar-worktrees";

const AGENTS: AgentOption[] = [
  { id: "claude", label: "Claude Code", detail: "claude", missing: false },
  { id: "codex", label: "Codex", detail: "codex", missing: false },
];
const COMMANDS: Record<string, LaunchCommandChoices> = {
  claude: { default: "claude", commands: ["claude"] },
  codex: { default: "codex", commands: ["codex"] },
};

function host(over: Partial<BarWorktreeHost> = {}) {
  return {
    available: true,
    inspect: vi.fn(async () => ({
      ok: true as const,
      defaultBranch: "main",
      worktrees: [
        {
          path: "/w/deck",
          branch: "main",
          isMain: true,
          dirtyCount: 0,
          merged: true,
          ahead: 0,
          behind: 0,
          added: 0,
          removed: 0,
        },
        {
          path: "/w/deck-wt/feat-a",
          branch: "feat-a",
          isMain: false,
          dirtyCount: 0,
          merged: false,
          ahead: 1,
          behind: 0,
          added: 0,
          removed: 0,
        },
      ],
    })),
    branches: vi.fn(async () => ({
      ok: true as const,
      defaultBranch: "main",
      branches: [
        { name: "main", hasWorktree: true },
        { name: "feat-a", hasWorktree: true },
        { name: "old-idea", hasWorktree: false },
      ],
    })),
    create: vi.fn(async () => ({ ok: true as const, path: "/w/deck-worktrees/feat-new" })),
    ...over,
  } satisfies BarWorktreeHost;
}

function props(over: Partial<CommandBarProps> = {}) {
  return {
    projects: [{ path: "/w/deck", name: "deck", branch: "main", age: null }],
    currentPath: "/w/deck",
    repoPath: "/w/deck",
    agents: AGENTS,
    commands: COMMANDS,
    defaultPick: ["codex"],
    worktreeHost: host(),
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
const scope = (name: string): HTMLElement =>
  document.querySelector(`.command-bar__scope[aria-label="${name}"]`) as HTMLElement;
const kinds = (): string[] =>
  [...document.querySelectorAll<HTMLElement>(".command-bar__hit")].map(
    (el) => el.dataset.kind ?? "",
  );
// LBX-16: the chip is two zones, the project and the checkout; read both.
const chipText = (): string => document.querySelector(".command-bar__target")?.textContent ?? "";
const checkoutZone = (): HTMLElement =>
  document.querySelector(".command-bar__checkout") as HTMLElement;
const destination = (): string =>
  document.querySelector(".command-bar__destination")?.textContent ?? "";
const runButton = (): HTMLElement =>
  document.querySelector("button.command-bar__run") as HTMLElement;

async function type(value: string): Promise<void> {
  await act(async () => {
    filter().value = value;
    filter().dispatchEvent(new Event("input", { bubbles: true }));
  });
  await settle();
}

describe("CommandBar worktree surface", () => {
  it("turning Worktrees on lists only worktrees; turning it off lists nothing", async () => {
    const view = await mount(<CommandBar {...props()} />);
    expect(kinds()).toEqual([]);
    await click(scope("Worktrees"));
    expect(scope("Worktrees").getAttribute("aria-pressed")).toBe("true");
    expect(kinds()).toEqual(["worktree", "worktree"]);
    await click(scope("Worktrees"));
    expect(kinds()).toEqual([]);
    await view.unmount();
  });

  it("merges every group while a typed filter has no icon on", async () => {
    const view = await mount(<CommandBar {...props()} />);
    await type("feat");
    expect(kinds()).toEqual(
      ["worktree", "create-worktree"]
        .filter((k) => k !== "create-worktree")
        .concat("create-worktree"),
    );
    expect(kinds()).toContain("worktree");
    await view.unmount();
  });

  // LBX-1: the list shows worktrees, so Enter with none highlighted must not run in the checkout.
  it("Worktrees on and nothing highlighted: Enter runs nothing and changes nothing", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await click(scope("Worktrees"));
    await press(filter(), { key: "Enter" });
    expect(p.onRun).not.toHaveBeenCalled();
    expect(p.onPickProject).not.toHaveBeenCalled();
    expect(kinds()).toEqual(["worktree", "worktree"]);
    await view.unmount();
  });

  // LBX-2: a typo in a repository used to leave the create row highlighted, so Enter, Enter made it.
  it("a typo with no icon on: Enter, Enter creates no worktree and runs nothing", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await type("codx");
    expect(kinds()).toEqual(["create-worktree"]);
    await press(filter(), { key: "Enter" });
    await press(filter(), { key: "Enter" });
    await settle();
    expect(p.worktreeHost.create).not.toHaveBeenCalled();
    expect(p.onRun).not.toHaveBeenCalled();
    expect(chipText()).not.toContain("codx");
    // An arrow still reaches the row, for a user who did mean it.
    await press(filter(), { key: "ArrowDown" });
    await press(filter(), { key: "Enter" });
    expect(chipText()).toContain("codx");
    await view.unmount();
  });

  // LBX-4: Esc undoes a new-worktree destination before it closes the bar.
  it("Esc returns a new worktree to the current checkout, and only the next Esc closes", async () => {
    const onClose = vi.fn();
    const p = props({ onClose });
    const view = await mount(<CommandBar {...p} />);
    await click(scope("Worktrees"));
    await type("feat-new");
    await press(filter(), { key: "Enter" });
    expect(chipText()).toContain("feat-new");
    await press(filter(), { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    expect(chipText()).toContain("main");
    expect(chipText()).not.toContain("feat-new");
    expect(destination()).toBe("New space in deck");
    await press(filter(), { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    await view.unmount();
  });

  it("Enter on a worktree row changes the chip and never runs", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await click(scope("Worktrees"));
    await press(filter(), { key: "ArrowDown" });
    await press(filter(), { key: "ArrowDown" });
    await press(filter(), { key: "Enter" });
    expect(p.onRun).not.toHaveBeenCalled();
    expect(p.onPickProject).toHaveBeenCalledWith("/w/deck-wt/feat-a");
    expect(chipText()).toContain("feat-a");
    expect(kinds()).toEqual([]);
    await view.unmount();
  });

  it("a typed new name offers a create row; Run then creates, retargets and launches", async () => {
    const onPickProject = vi.fn();
    const onRun = vi.fn();
    const p = props({ onPickProject, onRun });
    const view = await mount(<CommandBar {...p} />);
    await click(scope("Worktrees"));
    await type("feat-new");
    expect(kinds()).toEqual(["create-worktree"]);
    await press(filter(), { key: "Enter" });
    expect(p.onRun).not.toHaveBeenCalled();
    expect(chipText()).toContain("feat-new");
    expect(chipText()).toContain("new");
    expect(destination()).toBe("New worktree feat-new from main");

    await click(runButton());
    await settle();
    expect(p.worktreeHost.create).toHaveBeenCalledWith({
      repoPath: "/w/deck",
      branch: "feat-new",
      destPath: "/w/deck-worktrees/feat-new",
      base: "main",
      checkoutExisting: false,
    });
    expect(p.onPickProject).toHaveBeenCalledWith("/w/deck-worktrees/feat-new");
    expect(p.onRun).toHaveBeenCalledWith(["codex"], "target");
    expect(onPickProject.mock.invocationCallOrder[0]).toBeLessThan(
      onRun.mock.invocationCallOrder[0],
    );
    await view.unmount();
  });

  it("a not-aimed worktree is not launched: create runs, onRun does not, the message shows", async () => {
    const onPickProject = vi.fn(() => false);
    const p = props({ onPickProject });
    const view = await mount(<CommandBar {...p} />);
    await click(scope("Worktrees"));
    await type("feat-new");
    await press(filter(), { key: "Enter" });
    await click(runButton());
    await settle();
    expect(p.worktreeHost.create).toHaveBeenCalledOnce();
    expect(p.onRun).not.toHaveBeenCalled();
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(
      "Worktree created, but the bar could not aim at it. Pick it from the project menu.",
    );
    await view.unmount();
  });

  it("a project switch while the worktree is created neither retargets nor launches", async () => {
    let resolveCreate: (value: { ok: true; path: string }) => void = () => {};
    const create = vi.fn(
      () => new Promise<{ ok: true; path: string }>((resolve) => (resolveCreate = resolve)),
    );
    const p = props({
      worktreeHost: host({ create }),
      projects: [
        { path: "/w/deck", name: "deck", branch: "main", age: null },
        { path: "/w/other", name: "other", branch: "main", age: null },
      ],
    });
    const view = await mount(<CommandBar {...p} />);
    await click(scope("Worktrees"));
    await type("feat-new");
    await press(filter(), { key: "Enter" });
    await click(runButton());
    await view.update(<CommandBar {...p} currentPath="/w/other" repoPath="/w/other" />);
    await act(async () => resolveCreate({ ok: true, path: "/w/deck-worktrees/feat-new" }));
    await settle();
    expect(p.onPickProject).not.toHaveBeenCalled();
    expect(p.onRun).not.toHaveBeenCalled();
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(
      "Worktree created in deck. Pick it from the project menu.",
    );
    await view.unmount();
  });

  it("a rail request presets New worktree…; typing a name makes it the new destination; Esc backs out", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} newWorktreeRequest={0} />);
    await view.update(<CommandBar {...p} newWorktreeRequest={1} />);
    await settle();
    expect(chipText()).toContain("New worktree…");
    expect(chipText()).not.toContain("new");
    expect(runButton().hasAttribute("disabled")).toBe(true);
    // LBX-8: the field says it waits for a name, and the disabled Run hangs its hint on a wrapper.
    expect(filter().placeholder).toBe("New branch name");
    expect(filter().getAttribute("aria-label")).toBe("New branch name");
    expect(runButton().parentElement?.classList.contains("command-bar__run-hint")).toBe(true);
    // LBX-10: Create only lives in the chip menu, not in the bar.
    expect(document.querySelector(".command-bar__bar [aria-label='Create only']")).toBeNull();
    expect(destination()).toBe("New worktree in deck");

    await type("feat-x");
    expect(chipText()).toContain("feat-x");
    expect(chipText()).toContain("new");
    expect(runButton().hasAttribute("disabled")).toBe(false);
    expect(destination()).toBe("New worktree feat-x from main");
    expect(kinds()).toEqual(["create-worktree"]);

    await type("");
    expect(chipText()).toContain("New worktree…");
    expect(runButton().hasAttribute("disabled")).toBe(true);

    const onClose = vi.fn();
    await view.update(<CommandBar {...p} newWorktreeRequest={1} onClose={onClose} />);
    await press(filter(), { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    expect(chipText()).toContain("main");
    expect(chipText()).not.toContain("New worktree…");
    expect(runButton().hasAttribute("disabled")).toBe(false);
    await view.unmount();
  });

  it("choosing an existing branch row then Run attaches to it: checkoutExisting, no base", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await click(scope("Branches"));
    await type("old-idea");
    expect(kinds()).toEqual(["branch"]);
    await press(filter(), { key: "Enter" });
    await click(runButton());
    await settle();
    expect(p.worktreeHost.create).toHaveBeenCalledWith({
      repoPath: "/w/deck",
      branch: "old-idea",
      destPath: "/w/deck-worktrees/old-idea",
      base: null,
      checkoutExisting: true,
    });
    await view.unmount();
  });

  it("Create only, from the chip menu, creates and never launches", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await click(scope("Worktrees"));
    await type("feat-new");
    await press(filter(), { key: "Enter" });
    await click(checkoutZone());
    await settle();
    const createOnly = [
      ...document.querySelectorAll<HTMLElement>(".command-bar-menu__action"),
    ].find((el) => el.textContent?.includes("Create only"));
    await click(createOnly as HTMLElement);
    await settle();
    expect(p.worktreeHost.create).toHaveBeenCalledOnce();
    expect(p.onPickProject).toHaveBeenCalledWith("/w/deck-worktrees/feat-new");
    expect(p.onRun).not.toHaveBeenCalled();
    await view.unmount();
  });

  it("a failed creation shows its message, does not launch, and Retry tries again", async () => {
    const create = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, error: "branch-exists" })
      .mockResolvedValueOnce({ ok: true, path: "/w/deck-worktrees/feat-new" });
    const p = props({ worktreeHost: host({ create }) });
    const view = await mount(<CommandBar {...p} />);
    await click(scope("Worktrees"));
    await type("feat-new");
    await press(filter(), { key: "Enter" });
    await click(runButton());
    await settle();
    const alert = document.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toContain("A branch with that name already exists");
    expect(p.onRun).not.toHaveBeenCalled();
    expect(p.onPickProject).not.toHaveBeenCalled();

    await click(alert.querySelector("button") as HTMLElement);
    await settle();
    expect(create).toHaveBeenCalledTimes(2);
    expect(p.onRun).toHaveBeenCalledWith(["codex"], "target");
    expect(p.onRetry).not.toHaveBeenCalled();
    await view.unmount();
  });

  it("the branch zone lists the checkouts, untagged, and New worktree… focuses the filter", async () => {
    const view = await mount(<CommandBar {...props()} />);
    await click(checkoutZone());
    await settle();
    const items = [...document.querySelectorAll<HTMLElement>('[role="menuitem"][data-checkout]')];
    // LBX-19, LBX-20: no "worktree" tag, and no ahead count on the row (feat-a has no line count).
    expect(items.map((el) => el.textContent)).toEqual(["main", "feat-a"]);
    // The current checkout holds the focus, so the arrows start from it.
    expect(document.activeElement).toBe(items[0]);
    const actions = [...document.querySelectorAll<HTMLElement>(".command-bar-menu__action")];
    await click(actions.find((el) => el.textContent?.includes("New worktree")) as HTMLElement);
    expect(document.querySelector(".command-bar-menu")).toBeNull();
    expect(document.activeElement).toBe(filter());
    await view.unmount();
  });

  it("stays quiet when the host is unavailable", async () => {
    const view = await mount(
      <CommandBar {...props({ worktreeHost: host({ available: false }) })} />,
    );
    await click(scope("Worktrees"));
    expect(kinds()).toEqual([]);
    await view.unmount();
  });

  // LBX-18: a long checkout list scrolls inside the menu, with its actions fixed under it.
  it("keeps the checkouts in the part that scrolls and the actions below it", async () => {
    const view = await mount(<CommandBar {...props()} />);
    await click(checkoutZone());
    await settle();
    const list = document.querySelector(".command-bar-menu--checkout .command-bar-menu__list");
    const rows = [...document.querySelectorAll("[data-checkout]")];
    const action = document.querySelector(".command-bar-menu--checkout .command-bar-menu__action");
    expect(rows.length).toBe(2);
    expect(rows.every((row) => list?.contains(row))).toBe(true);
    expect(list?.contains(action as Node)).toBe(false);
    await view.unmount();
  });

  it("walks the checkout menu with the arrows, and Escape hands the focus back to its zone", async () => {
    const view = await mount(<CommandBar {...props()} />);
    await click(checkoutZone());
    await settle();
    const rows = [...document.querySelectorAll<HTMLElement>("[data-checkout]")];
    expect(document.activeElement).toBe(rows[0]);
    await press(rows[0], { key: "ArrowDown" });
    expect(document.activeElement).toBe(rows[1]);
    await press(rows[1], { key: "Escape" });
    expect(document.querySelector(".command-bar-menu")).toBeNull();
    expect(document.activeElement).toBe(checkoutZone());
    await view.unmount();
  });

  // LBX-15: a merged list names its groups once each; a single-group list names none.
  it("labels each group of a merged list, and no group of a single one", async () => {
    const view = await mount(<CommandBar {...props()} />);
    const labels = (): string[] =>
      [...document.querySelectorAll(".command-bar__group")].map((el) => el.textContent ?? "");
    await type("a");
    expect(labels()).toEqual(["Agents", "Worktrees", "Branches"]);
    await type("");
    await click(scope("Worktrees"));
    expect(kinds()).toEqual(["worktree", "worktree"]);
    expect(labels()).toEqual([]);
    await view.unmount();
  });

  // LBX-14: one glyph per concept: the Worktrees scope, a worktree result and a checkout row
  // draw the same one, and the Branches scope another.
  it("draws a worktree with one glyph everywhere in the bar", async () => {
    const view = await mount(<CommandBar {...props()} />);
    const glyph = (el: Element | null | undefined): string =>
      el?.querySelector("svg")?.innerHTML ?? "missing";
    await click(scope("Worktrees"));
    const result = document.querySelector('.command-bar__hit[data-kind="worktree"]');
    expect(glyph(result)).toBe(glyph(scope("Worktrees")));
    await click(scope("Worktrees"));
    await click(checkoutZone());
    await settle();
    const checkoutRow = document.querySelector("[data-checkout]");
    expect(glyph(checkoutRow)).toBe(glyph(scope("Worktrees")));
    expect(glyph(scope("Branches"))).not.toBe(glyph(scope("Worktrees")));
    await view.unmount();
  });
});
