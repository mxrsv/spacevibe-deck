// @vitest-environment jsdom
import { act } from "preact/test-utils";
import { describe, expect, it, vi } from "vitest";
import type { AgentOption } from "../lib/agent-catalog";
import type { LaunchCommandChoices } from "../lib/launch-command";
import { click, mount, press, settle, waitUntil } from "../ui/controls/preset-test-kit";
import { CommandBar, type CommandBarProps } from "./command-bar";
import type { CommandBarProject } from "./command-bar-model";

const agent = (id: string, label: string, missing = false): AgentOption => ({
  id,
  label,
  detail: id,
  missing,
});
const AGENTS = [
  agent("claude", "Claude Code"),
  agent("codex", "Codex"),
  agent("amp", "Amp"),
  agent("gemini", "Gemini", true),
];
const COMMANDS: Record<string, LaunchCommandChoices> = {
  claude: { default: "claude", commands: ["claude", "claude --dangerously-skip-permissions"] },
  codex: { default: "codex", commands: ["codex"] },
  amp: { default: "amp", commands: ["amp"] },
};
const PROJECTS: readonly CommandBarProject[] = [
  { path: "/w/deck", name: "deck", branch: "main", age: null },
  { path: "/w/bench-api", name: "bench-api", branch: "dev", age: "2d" },
  { path: "/w/academy", name: "academy", branch: "main", age: "3w" },
];

function props(over: Partial<CommandBarProps> = {}) {
  return {
    projects: PROJECTS,
    currentPath: "/w/deck",
    agents: AGENTS,
    commands: COMMANDS,
    defaultPick: ["codex"],
    onRun: vi.fn(),
    onPickProject: vi.fn(),
    onOpenFolder: vi.fn(),
    onNewWorktree: vi.fn(),
    onClone: vi.fn(),
    onRetry: vi.fn(),
    ...over,
  } satisfies CommandBarProps;
}

const chip = (label: string): HTMLButtonElement =>
  document.querySelector(`.command-bar__chip[aria-label="${label}"]`) as HTMLButtonElement;
const pressed = (): string[] =>
  [...document.querySelectorAll<HTMLElement>('.command-bar__chip[aria-pressed="true"]')].map(
    (el) => el.getAttribute("aria-label") ?? "",
  );
const runButton = (): HTMLButtonElement =>
  document.querySelector("button.command-bar__run") as HTMLButtonElement;
const filter = (): HTMLInputElement =>
  document.querySelector("input.command-bar__filter") as HTMLInputElement;
const projectChip = (): HTMLElement =>
  document.querySelector(".command-bar__project") as HTMLElement;

async function type(field: HTMLInputElement, value: string): Promise<void> {
  await act(async () => {
    field.value = value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await settle();
}

type Modifiers = Pick<MouseEventInit, "shiftKey" | "metaKey" | "ctrlKey">;

/** A double-click: the two clicks a browser sends, then the dblclick, with a render between. */
async function doubleClick(target: HTMLElement, keys: Modifiers = {}): Promise<void> {
  for (const type of ["click", "click", "dblclick"]) {
    await act(async () => {
      target.dispatchEvent(new MouseEvent(type, { bubbles: true, ...keys }));
    });
    await settle();
  }
}

/** A click with a modifier held, which `click()` cannot send. */
async function modClick(target: HTMLElement, keys: Modifiers): Promise<void> {
  await act(async () => {
    target.dispatchEvent(new MouseEvent("click", { bubbles: true, ...keys }));
  });
  await settle();
}

const shiftClick = (target: HTMLElement): Promise<void> => modClick(target, { shiftKey: true });

describe("CommandBar picking", () => {
  it("starts with the default pick and a Run button that is only a glyph", async () => {
    const view = await mount(<CommandBar {...props()} />);
    expect(pressed()).toEqual(["Codex"]);
    expect(runButton().getAttribute("aria-label")).toBe("Run");
    expect(runButton().textContent).toBe("");
    await view.unmount();
  });

  it("falls back to the first agent that can run when no default is given", async () => {
    const view = await mount(<CommandBar {...props({ defaultPick: [] })} />);
    expect(pressed()).toEqual(["Claude Code"]);
    await view.unmount();
  });

  it("shows a name only on a picked chip", async () => {
    const view = await mount(<CommandBar {...props()} />);
    const name = (label: string) => chip(label).querySelector(".command-bar__chip-name");
    expect(name("Codex")?.getAttribute("aria-hidden")).toBeNull();
    expect(name("Amp")?.getAttribute("aria-hidden")).toBe("true");
    await view.unmount();
  });

  it("a click picks only that agent; shift adds and removes", async () => {
    const view = await mount(<CommandBar {...props()} />);
    await click(chip("Amp"));
    expect(pressed()).toEqual(["Amp"]);
    await shiftClick(chip("Claude Code"));
    // Chips list in Settings order; the pick itself keeps the order it was made in.
    expect(pressed()).toEqual(["Claude Code", "Amp"]);
    await shiftClick(chip("Amp"));
    expect(pressed()).toEqual(["Claude Code"]);
    await view.unmount();
  });

  it("⌘-click and Ctrl-click add and remove like shift (LBX-5)", async () => {
    const view = await mount(<CommandBar {...props()} />);
    await modClick(chip("Amp"), { metaKey: true });
    expect(pressed()).toEqual(["Codex", "Amp"]);
    await modClick(chip("Claude Code"), { ctrlKey: true });
    // `pressed()` reads the chips in Settings order.
    expect(pressed()).toEqual(["Claude Code", "Codex", "Amp"]);
    await modClick(chip("Amp"), { metaKey: true });
    expect(pressed()).toEqual(["Claude Code", "Codex"]);
    await view.unmount();
  });

  it("restarts from the default when the target project changes", async () => {
    const view = await mount(<CommandBar {...props()} />);
    await click(chip("Amp"));
    await view.update(
      <CommandBar {...props({ currentPath: "/w/academy", defaultPick: ["claude"] })} />,
    );
    expect(pressed()).toEqual(["Claude Code"]);
    await view.unmount();
  });

  it("tips the exact command a chip types, profile pick included", async () => {
    const view = await mount(<CommandBar {...props()} />);
    const tip = (): string | undefined =>
      document.body.querySelector('[data-slot="tooltip-content"]')?.textContent ?? undefined;
    // Keyboard modality first, so focus counts as focus-visible as it does after a Tab.
    await press(document.body, { key: "Tab" });
    chip("Claude Code").focus();
    await waitUntil(() => tip() !== undefined);
    expect(tip()).toBe("claudeDouble-click to run");
    await view.unmount();
  });

  it("lists only agents that are installed", async () => {
    const view = await mount(<CommandBar {...props({ defaultPick: ["gemini"] })} />);
    expect(document.body.textContent).not.toContain("Gemini");
    expect(pressed()).toEqual(["Claude Code"]);
    await view.unmount();
  });
});

describe("CommandBar run", () => {
  it("runs the picked agents in order, with no override on a default profile", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await shiftClick(chip("Claude Code"));
    await click(runButton());
    expect(p.onRun).toHaveBeenCalledWith(["codex", "claude"], "target");
    await view.unmount();
  });

  it("a double-click runs that agent alone, even with a group picked", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await shiftClick(chip("Amp"));
    expect(pressed()).toEqual(["Codex", "Amp"]);
    await doubleClick(chip("Claude Code"));
    expect(p.onRun).toHaveBeenCalledTimes(1);
    expect(p.onRun).toHaveBeenCalledWith(["claude"], "target");
    await view.unmount();
  });

  it("a shift or ⌘ double-click toggles twice and runs nothing", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await doubleClick(chip("Amp"), { shiftKey: true });
    await doubleClick(chip("Amp"), { metaKey: true });
    expect(p.onRun).not.toHaveBeenCalled();
    expect(pressed()).toEqual(["Codex"]);
    await view.unmount();
  });

  it("Enter outside a button runs the pick", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await press(filter(), { key: "Enter" });
    expect(p.onRun).toHaveBeenCalledWith(["codex"], "target");
    await view.unmount();
  });

  it("Enter on a chip is that chip's own press, not a run", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await press(chip("Amp"), { key: "Enter" });
    expect(p.onRun).not.toHaveBeenCalled();
    await view.unmount();
  });

  it("does not run while a launch is pending", async () => {
    const p = props({ pending: true });
    const view = await mount(<CommandBar {...p} />);
    expect(runButton().disabled).toBe(true);
    await press(filter(), { key: "Enter" });
    expect(p.onRun).not.toHaveBeenCalled();
    await view.unmount();
  });

  it("has no profile caret: every agent runs on its default command", async () => {
    const view = await mount(<CommandBar {...props()} />);
    expect(document.querySelector('[aria-label="Launch profile"]')).toBeNull();
    await view.unmount();
  });
});

describe("CommandBar filter", () => {
  it("narrows the chips", async () => {
    const view = await mount(<CommandBar {...props()} />);
    await type(filter(), "amp");
    expect(document.querySelectorAll(".command-bar__chip").length).toBe(1);
    expect(chip("Amp")).not.toBeNull();
    await view.unmount();
  });

  it("lists matching projects under the bar, not the current one", async () => {
    const view = await mount(<CommandBar {...props()} />);
    await type(filter(), "de");
    // The list also holds agents whose name matches ("Codex"); the projects are the ones asked for.
    const hits = [...document.querySelectorAll('.command-bar__hit[data-kind="project"]')].map(
      (el) => el.textContent,
    );
    expect(hits.length).toBe(1);
    expect(hits[0]).toContain("academy");
    await view.unmount();
  });

  // LBX-3 (changed from LW-4's "Enter only picks"): an agent row is the last choice, so it runs.
  it("Enter on a typed agent's row runs that agent alone, even with a group picked", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await shiftClick(chip("Claude Code"));
    expect(pressed()).toEqual(["Claude Code", "Codex"]);
    await type(filter(), "amp");
    await press(filter(), { key: "Enter" });
    expect(p.onRun).toHaveBeenCalledTimes(1);
    expect(p.onRun).toHaveBeenCalledWith(["amp"], "target");
    expect(filter().value).toBe("");
    expect(p.onPickProject).not.toHaveBeenCalled();
    await view.unmount();
  });

  // LBX-1: a typo that matches nothing used to run the pick while the chips row stood empty.
  it("Enter on a filter that matches nothing runs nothing", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await type(filter(), "codx");
    expect(document.querySelectorAll(".command-bar__chip").length).toBe(0);
    await press(filter(), { key: "Enter" });
    expect(p.onRun).not.toHaveBeenCalled();
    expect(p.onPickProject).not.toHaveBeenCalled();
    await view.unmount();
  });

  it("Enter with a scope icon on and no row highlighted runs nothing; an arrow then picks", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await click(
      document.querySelector('.command-bar__scope[aria-label="Projects"]') as HTMLElement,
    );
    await press(filter(), { key: "Enter" });
    expect(p.onRun).not.toHaveBeenCalled();
    expect(p.onPickProject).not.toHaveBeenCalled();
    await press(filter(), { key: "ArrowDown" });
    await press(filter(), { key: "Enter" });
    expect(p.onPickProject).toHaveBeenCalledWith("/w/bench-api");
    expect(p.onRun).not.toHaveBeenCalled();
    await view.unmount();
  });

  it("Enter picks the first matching project when no agent matches", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await type(filter(), "bench");
    await press(filter(), { key: "Enter" });
    expect(p.onPickProject).toHaveBeenCalledWith("/w/bench-api");
    expect(p.onRun).not.toHaveBeenCalled();
    expect(filter().value).toBe("");
    await view.unmount();
  });

  // LBX-17: Escape first hides the list and keeps the text, then clears it, then closes.
  it("Escape hides the list, then clears the filter, then closes the launcher", async () => {
    const onClose = vi.fn();
    const view = await mount(<CommandBar {...props({ onClose })} />);
    await type(filter(), "amp");
    expect(document.querySelector(".command-bar__hits")).not.toBeNull();
    await press(filter(), { key: "Escape" });
    expect(document.querySelector(".command-bar__hits")).toBeNull();
    expect(filter().value).toBe("amp");
    await press(filter(), { key: "Escape" });
    expect(filter().value).toBe("");
    expect(onClose).not.toHaveBeenCalled();
    await press(filter(), { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    await view.unmount();
  });

  it("a press outside the bar hides the list; Enter brings it back and runs nothing", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await type(filter(), "de");
    expect(document.querySelector(".command-bar__hits")).not.toBeNull();
    // Inside the bar (the field) the list stays.
    filter().dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await settle();
    expect(document.querySelector(".command-bar__hits")).not.toBeNull();
    await act(async () => {
      document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    });
    await settle();
    expect(document.querySelector(".command-bar__hits")).toBeNull();
    expect(filter().value).toBe("de");
    await press(filter(), { key: "Enter" });
    expect(document.querySelector(".command-bar__hits")).not.toBeNull();
    expect(p.onRun).not.toHaveBeenCalled();
    // An arrow or more typing brings it back too.
    await press(filter(), { key: "Escape" });
    await press(filter(), { key: "ArrowDown" });
    expect(document.querySelector(".command-bar__hits")).not.toBeNull();
    await view.unmount();
  });
});

describe("CommandBar project menu", () => {
  const search = (): HTMLInputElement | null =>
    document.querySelector('input[aria-label="Find a project"]');

  it("opens from the chip with its search focused, and Escape returns to the chip", async () => {
    const view = await mount(<CommandBar {...props()} />);
    await click(projectChip());
    expect(document.activeElement).toBe(search());
    await press(search() as HTMLElement, { key: "Escape" });
    expect(search()).toBeNull();
    expect(document.activeElement).toBe(projectChip());
    await view.unmount();
  });

  it("picks a project from the menu, closes, and hands focus to the filter", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await click(projectChip());
    await press(search() as HTMLElement, { key: "ArrowDown" });
    await press(search() as HTMLElement, { key: "Enter" });
    expect(p.onPickProject).toHaveBeenCalledWith("/w/bench-api");
    expect(search()).toBeNull();
    expect(document.activeElement).toBe(filter());
    // The menu's Enter was its own: the bar did not also run.
    expect(p.onRun).not.toHaveBeenCalled();
    await view.unmount();
  });

  it("runs Open folder and Clone repository from the menu (LBX-21)", async () => {
    const p = props();
    const view = await mount(<CommandBar {...p} />);
    await click(projectChip());
    const actions = (): HTMLElement[] => [
      ...document.querySelectorAll<HTMLElement>(".command-bar-menu__action"),
    ];
    expect(actions().map((action) => action.textContent)).toEqual([
      "Open folder…⌘O",
      "Clone repository…",
    ]);
    await click(actions()[0]);
    expect(p.onOpenFolder).toHaveBeenCalledTimes(1);
    expect(search()).toBeNull();
    await click(projectChip());
    await click(actions()[1]);
    expect(p.onClone).toHaveBeenCalledTimes(1);
    expect(search()).toBeNull();
    await view.unmount();
  });

  // LBX-16: a project that is not a repository has no checkouts, so its chip has one zone.
  it("has no branch zone for a project that is not a repository", async () => {
    const view = await mount(<CommandBar {...props()} />);
    expect(document.querySelector(".command-bar__checkout")).toBeNull();
    expect(document.querySelector(".command-bar__target")?.hasAttribute("data-split")).toBe(false);
    await view.unmount();
  });
});

describe("CommandBar states", () => {
  it("first run offers Open folder and Clone, and shows no chips (LBX-12)", async () => {
    const p = props({ projects: [], currentPath: null, firstRun: true });
    const view = await mount(<CommandBar {...p} />);
    const buttons = [...document.querySelectorAll<HTMLElement>(".command-bar__bar button")];
    expect(buttons.map((b) => b.textContent)).toEqual(["Open folder⌘O", "Clone"]);
    expect(document.querySelector(".command-bar__first-hint")?.textContent).toBe(
      "or drop a folder anywhere",
    );
    expect(document.querySelector(".command-bar__bar input")).toBeNull();
    expect(document.querySelector(".command-bar__chips")).toBeNull();
    expect(document.querySelectorAll(".command-bar__chip").length).toBe(0);
    // Enter does not run anything, and the primary button holds focus so Enter opens a folder.
    expect(document.activeElement).toBe(buttons[0]);
    await click(buttons[0]);
    await click(buttons[1]);
    expect(p.onOpenFolder).toHaveBeenCalledTimes(1);
    expect(p.onClone).toHaveBeenCalledTimes(1);
    expect(p.onRun).not.toHaveBeenCalled();
    await view.unmount();
  });

  it("shows a failure with Retry", async () => {
    const p = props({ failure: "The shell never became ready" });
    const view = await mount(<CommandBar {...p} />);
    const alert = document.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toContain("The shell never became ready");
    await click(alert.querySelector("button") as HTMLElement);
    expect(p.onRetry).toHaveBeenCalledTimes(1);
    await view.unmount();
  });

  it("names where the run lands, beside an agent or in a new space", async () => {
    const view = await mount(<CommandBar {...props()} />);
    const line = () => document.querySelector(".command-bar__destination")?.textContent;
    expect(line()).toBe("New space in deck");
    await view.update(<CommandBar {...props({ beside: "Claude Code" })} />);
    expect(line()).toBe("Beside Claude CodeNew space");
    await view.unmount();
  });
});

describe("CommandBar placement (LBX-6)", () => {
  const option = (label: "Beside" | "New space"): HTMLElement =>
    [...document.querySelectorAll<HTMLElement>(".command-bar__placement-item")].find(
      (el) => el.textContent?.startsWith(label) === true,
    ) as HTMLElement;
  const shown = (): string[] =>
    [...document.querySelectorAll<HTMLElement>(".command-bar__placement-item")]
      .filter((el) => el.getAttribute("aria-pressed") === "true")
      .map((el) => el.textContent ?? "");

  it("over a live space Enter splits beside, ⌘↵ opens a new space", async () => {
    const p = props({ beside: "Claude Code" });
    const view = await mount(<CommandBar {...p} />);
    expect(shown()).toEqual(["Beside Claude Code"]);
    await press(filter(), { key: "Enter" });
    expect(p.onRun).toHaveBeenLastCalledWith(["codex"], "target");
    await press(filter(), { key: "Enter", metaKey: true });
    expect(p.onRun).toHaveBeenLastCalledWith(["codex"], "new-space");
    await view.unmount();
  });

  it("a press on New space makes Enter open a new space, and ⌘↵ then splits", async () => {
    const p = props({ beside: "Claude Code" });
    const view = await mount(<CommandBar {...p} />);
    await click(option("New space"));
    expect(shown()).toEqual(["New space"]);
    await press(filter(), { key: "Enter" });
    expect(p.onRun).toHaveBeenLastCalledWith(["codex"], "new-space");
    await press(filter(), { key: "Enter", ctrlKey: true });
    expect(p.onRun).toHaveBeenLastCalledWith(["codex"], "target");
    await view.unmount();
  });

  it("does not remember the choice: a new opening starts at its default", async () => {
    const first = await mount(<CommandBar {...props({ beside: "Claude Code" })} />);
    await click(option("New space"));
    await first.unmount();
    const again = await mount(<CommandBar {...props({ beside: "Claude Code" })} />);
    expect(shown()).toEqual(["Beside Claude Code"]);
    await again.unmount();
  });

  it("the tab strip's + starts at New space", async () => {
    const p = props({ beside: "Claude Code", startNewSpace: true });
    const view = await mount(<CommandBar {...p} />);
    expect(shown()).toEqual(["New space"]);
    await click(runButton());
    expect(p.onRun).toHaveBeenLastCalledWith(["codex"], "new-space");
    await view.unmount();
  });

  it("with no pane to split beside there is one placement and ⌘↵ runs it", async () => {
    const p = props({ startNewSpace: true });
    const view = await mount(<CommandBar {...p} />);
    expect(document.querySelector(".command-bar__placement-item")).toBeNull();
    await press(filter(), { key: "Enter", metaKey: true });
    expect(p.onRun).toHaveBeenLastCalledWith(["codex"], "target");
    await view.unmount();
  });
});

describe("CommandBar missing agents (LBX-7)", () => {
  it("Enter on a not-installed row opens where agents are installed; no chip appears", async () => {
    const onSetUpAgent = vi.fn();
    const p = props({ onSetUpAgent });
    const view = await mount(<CommandBar {...p} />);
    await type(filter(), "gem");
    const row = document.querySelector('.command-bar__hit[data-kind="agent"]');
    expect(row?.textContent).toContain("not installed");
    await press(filter(), { key: "Enter" });
    expect(onSetUpAgent).toHaveBeenCalledTimes(1);
    expect(p.onRun).not.toHaveBeenCalled();
    expect(chip("Gemini")).toBeNull();
    await view.unmount();
  });

  it("names the field for what it searches (LBX-8)", async () => {
    const view = await mount(<CommandBar {...props()} />);
    expect(filter().placeholder).toBe("Search agents, projects, branches");
    expect(filter().getAttribute("aria-label")).toBe("Search agents, projects, branches");
    await view.unmount();
  });

  it("locks the scope icons while a launch is pending (LBX-11)", async () => {
    const view = await mount(<CommandBar {...props({ pending: true })} />);
    const scopes = [...document.querySelectorAll<HTMLButtonElement>(".command-bar__scope")];
    expect(scopes.length).toBe(4);
    for (const scope of scopes) expect(scope.disabled).toBe(true);
    await view.unmount();
  });

  it("puts the result list inside the bar, so it drops over the chips (LBX-9)", async () => {
    const view = await mount(<CommandBar {...props()} />);
    await type(filter(), "de");
    const hits = document.querySelector(".command-bar__hits");
    expect(hits?.parentElement?.classList.contains("command-bar__bar")).toBe(true);
    // DL-20.9: a floating list's rows are the menu's size; the button's own 14px text must not win.
    const row = document.querySelector(".command-bar__hit") as HTMLElement;
    expect(row.classList.contains("h-(--row-28)")).toBe(true);
    expect(row.classList.contains("text-(length:--type-meta)")).toBe(true);
    expect(row.classList.contains("text-sm")).toBe(false);
    expect(row.classList.contains("h-7")).toBe(false);
    await view.unmount();
  });

  it("floats over a live space when asked", async () => {
    const view = await mount(<CommandBar {...props({ floating: true })} />);
    expect(document.querySelector(".command-bar--floating")).not.toBeNull();
    await view.unmount();
  });
});
