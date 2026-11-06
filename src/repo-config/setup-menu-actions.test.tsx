// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "preact/test-utils";
import { settingsOpen } from "../chrome/events";
import { initializeDesktopEnvironment, resetDesktopEnvironmentForTests } from "../lib/platform";
import { repositoryScans } from "../repositories/repositories-store";
import { activeCategory } from "../ui/settings/active-category-store";
import { selectedProject } from "../ui/settings/settings-focus-store";
import { click, mount, settle } from "../ui/controls/preset-test-kit";
import { ProjectRailHeaderActions } from "../ui/project-rail/project-rail-header-actions";
import { actionGroups, type CardActions } from "../ui/worktree-card-menus";
import { resetRepoConfigStoreForTests, setRepoConfig } from "./repo-config-store";
import { SetupFailedMark } from "./setup-failed-mark";
import { applySetupFinished, resetSetupOutcomesForTests } from "./setup-outcomes-store";
import { setupMenuActions } from "./setup-menu-actions";

const gate = vi.hoisted(() => ({ on: true }));
vi.mock("./repo-config-enabled", () => ({ repoConfigEnabled: () => gate.on }));
const runSetup = vi.hoisted(() => vi.fn(async () => ({ kind: "ok" as const })));
vi.mock("./worktree-setup", () => ({ runWorktreeSetup: runSetup }));
vi.mock("../host/repo-config-host", () => ({
  readRepoConfig: async () => {
    throw new Error("not used");
  },
}));

const REPO = "/w/deck";
const WT = "/w/deck-worktrees/feat";
const config = (setup: string[]) => ({
  shared: null,
  local: null,
  effective: { setup, sharedFiles: [], branchPrefix: "" },
  origin: {},
  errors: [],
});
const scan = (kind: "repository" | "plain") =>
  kind === "repository"
    ? ({ kind, key: `${REPO}/.git`, root: REPO, worktrees: [] } as const)
    : ({ kind, reason: "not a repository" } as const);

beforeEach(() => {
  gate.on = true;
  runSetup.mockClear();
  initializeDesktopEnvironment({ platform: "macos", homeDir: "/h" });
  repositoryScans.value = new Map([[REPO, scan("repository")]]);
  setRepoConfig(REPO, config(["npm ci"]));
  selectedProject.value = null;
  settingsOpen.value = false;
});
afterEach(() => {
  resetRepoConfigStoreForTests();
  resetSetupOutcomesForTests();
  resetDesktopEnvironmentForTests();
});

describe("setupMenuActions", () => {
  it("offers Re-run on a worktree whose repo has a setup, and runs it without copying files", () => {
    const actions = setupMenuActions({ path: WT, repositoryPath: REPO });
    expect(actions.rerun).toBeDefined();
    actions.rerun?.();
    expect(runSetup).toHaveBeenCalledWith({ repoPath: REPO, worktreePath: WT, copyShared: false });
  });

  it("offers only Project settings on the main checkout", () => {
    const actions = setupMenuActions({ path: REPO, repositoryPath: REPO });
    expect(actions.rerun).toBeUndefined();
    expect(actions.settings).toBeDefined();
  });

  it("offers no Re-run when the repo has no setup", () => {
    setRepoConfig(REPO, config([]));
    expect(setupMenuActions({ path: WT, repositoryPath: REPO }).rerun).toBeUndefined();
  });

  it("offers nothing while the switch is off or on a folder git does not know", () => {
    gate.on = false;
    expect(setupMenuActions({ path: WT, repositoryPath: REPO })).toEqual({});
    gate.on = true;
    repositoryScans.value = new Map([[REPO, scan("plain")]]);
    expect(setupMenuActions({ path: WT, repositoryPath: REPO })).toEqual({});
  });

  it("offers no Re-run on Windows, where setup does not run", () => {
    resetDesktopEnvironmentForTests();
    initializeDesktopEnvironment({ platform: "windows", homeDir: "C:\\h" });
    expect(setupMenuActions({ path: WT, repositoryPath: REPO }).rerun).toBeUndefined();
  });

  it("Project settings… opens Settings on the Projects page with that repo selected", () => {
    setupMenuActions({ path: WT, repositoryPath: REPO }).settings?.();
    expect(settingsOpen.value).toBe(true);
    expect(activeCategory.value).toBe("projects");
    expect(selectedProject.value).toBe(REPO);
  });
});

describe("checkout menu rows", () => {
  const cardActions: CardActions = {
    agents: [],
    onRunAgent: () => {},
    onSplitHere: () => {},
  } as unknown as CardActions;
  const subject = {
    project: "deck",
    path: WT,
    repositoryPath: REPO,
    branch: "feat",
    label: "feat",
    labelled: true,
  };
  const ids = () => actionGroups(cardActions, subject).flatMap((rows) => rows.map((r) => r.id));

  it("adds Re-run setup and Project settings… to the shared menu rows", () => {
    expect(ids()).toEqual(expect.arrayContaining(["rerun-setup", "project-settings"]));
  });

  it("leaves the menu as shipped while the switch is off", () => {
    gate.on = false;
    expect(ids()).not.toContain("rerun-setup");
    expect(ids()).not.toContain("project-settings");
  });
});

describe("SetupFailedMark", () => {
  it("shows for a failed setup, and clears once a later run succeeds", async () => {
    const view = await mount(<SetupFailedMark path={WT} />);
    expect(document.querySelector('[aria-label="Setup failed"]')).toBeNull();
    await act(async () => applySetupFinished({ worktreePath: WT, state: "failed", exitCode: 1 }));
    expect(document.querySelector('[aria-label="Setup failed"]')?.getAttribute("title")).toBe(
      "Setup failed",
    );
    await act(async () => applySetupFinished({ worktreePath: WT, state: "ok", exitCode: 0 }));
    expect(document.querySelector('[aria-label="Setup failed"]')).toBeNull();
    await view.unmount();
  });

  it("stays off for another checkout and while the switch is off", async () => {
    applySetupFinished({ worktreePath: WT, state: "failed" });
    const view = await mount(<SetupFailedMark path="/w/other" />);
    expect(document.querySelector('[aria-label="Setup failed"]')).toBeNull();
    await view.update(<SetupFailedMark path={WT} />);
    expect(document.querySelector('[aria-label="Setup failed"]')).not.toBeNull();
    await view.unmount();
    gate.on = false;
    const off = await mount(<SetupFailedMark path={WT} />);
    expect(document.querySelector('[aria-label="Setup failed"]')).toBeNull();
    await off.unmount();
  });
});

describe("project header menu", () => {
  const base = {
    newAgent: () => {},
    canMoveUp: false,
    canMoveDown: false,
    moveUp: () => {},
    moveDown: () => {},
    hide: () => {},
  };
  it("lists Project settings… when the project has it, and presses through", async () => {
    const projectSettings = vi.fn();
    const view = await mount(
      <ProjectRailHeaderActions
        name="deck"
        tabbable
        commands={{ ...base, projectSettings }}
        menuOpen
        onMenuOpenChange={() => {}}
        onRemove={() => {}}
      />,
    );
    await settle();
    const item = [...document.querySelectorAll('[role="menuitem"]')].find((el) =>
      el.textContent?.includes("Project settings…"),
    ) as HTMLElement;
    expect(item).toBeDefined();
    await click(item);
    expect(projectSettings).toHaveBeenCalledOnce();
    await view.unmount();
  });

  it("omits it when the command is absent", async () => {
    const view = await mount(
      <ProjectRailHeaderActions
        name="deck"
        tabbable
        commands={base}
        menuOpen
        onMenuOpenChange={() => {}}
        onRemove={() => {}}
      />,
    );
    await settle();
    expect(document.body.textContent).not.toContain("Project settings…");
    await view.unmount();
  });
});
