// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { act } from "preact/test-utils";
import { mount, settle, waitUntil } from "../../controls/preset-test-kit";

// The page talks to the real main-process handlers over a fake bridge, so an edit is checked
// where it lands: in the repo's `.deck/config.json`.
const bridge = vi.hoisted(() => ({
  handlers: new Map<string, (event: unknown, payload: unknown) => unknown>(),
}));
vi.mock("electron", () => ({
  app: { isPackaged: true },
  ipcMain: {
    handle: (name: string, handler: (event: unknown, payload: unknown) => unknown) =>
      bridge.handlers.set(name, handler),
  },
}));
vi.mock("../../../host/bridge", () => ({
  invoke: async (name: string, payload: unknown) =>
    structuredClone(await bridge.handlers.get(name)?.({}, structuredClone(payload))),
}));
vi.mock("../../../repo-config/repo-config-enabled", () => ({ repoConfigEnabled: () => true }));

import { registerRepoConfig } from "../../../../electron/ipc/register-repo-config";
import { repositoryScans } from "../../../repositories/repositories-store";
import { repoConfigs, resetRepoConfigStoreForTests } from "../../../repo-config/repo-config-store";
import { selectedProject } from "../settings-focus-store";
import { ProjectsSection } from "./projects-section";

let root: string;
const deck = () => path.join(root, ".deck");
const writeFile = (name: string, body: string) => {
  fs.mkdirSync(deck(), { recursive: true });
  fs.writeFileSync(path.join(deck(), name), body);
};
const field = (label: string): HTMLInputElement | HTMLTextAreaElement =>
  document.querySelector(`[aria-label="${label}"]`) as HTMLInputElement;
const saved = (): Record<string, unknown> =>
  JSON.parse(fs.readFileSync(path.join(deck(), "config.json"), "utf8"));
const commit = async (el: HTMLInputElement | HTMLTextAreaElement, value: string) => {
  await act(async () => {
    el.focus();
    el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => el.blur());
  await settle();
};

beforeEach(() => {
  root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "proj-")));
  execFileSync("git", ["init", "-q"], { cwd: root });
  bridge.handlers.clear();
  registerRepoConfig({ snapshot: () => ({ repoConfig: true }) });
  repositoryScans.value = new Map([
    [root, { kind: "repository", key: `${root}/.git`, root, worktrees: [] }],
  ]);
  selectedProject.value = null;
});
afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
  resetRepoConfigStoreForTests();
});

describe("Projects page", () => {
  it("shows the effective values of the picked repo", async () => {
    writeFile(
      "config.json",
      JSON.stringify({ setup: ["npm ci", "echo hi"], branchPrefix: "feat/" }),
    );
    await mount(<ProjectsSection />);
    await waitUntil(() => field("Branch prefix").value !== "", 5000);
    expect(field("Setup commands").value).toBe("npm ci\necho hi");
    expect(field("Branch prefix").value).toBe("feat/");
  });

  it("writes an edit into .deck/config.json with flat keys and keeps other keys", async () => {
    writeFile("config.json", JSON.stringify({ future: 1, setup: ["a"] }));
    await mount(<ProjectsSection />);
    await waitUntil(() => repoConfigs.value[root] !== undefined, 5000);
    await commit(field("Branch prefix"), "kt/");
    await waitUntil(() => saved().branchPrefix === "kt/", 5000);
    expect(JSON.parse(fs.readFileSync(path.join(deck(), "config.json"), "utf8"))).toEqual({
      future: 1,
      setup: ["a"],
      branchPrefix: "kt/",
    });
    await commit(field("Shared files"), ".env*\n\n.npmrc");
    await waitUntil(() => saved().sharedFiles !== undefined, 5000);
    expect(
      JSON.parse(fs.readFileSync(path.join(deck(), "config.json"), "utf8")).sharedFiles,
    ).toEqual([".env*", ".npmrc"]);
  });

  it("labels a value from config.local.json and does not edit it", async () => {
    writeFile("config.json", JSON.stringify({ branchPrefix: "feat/" }));
    writeFile("config.local.json", JSON.stringify({ branchPrefix: "me/" }));
    await mount(<ProjectsSection />);
    await waitUntil(() => document.body.textContent?.includes("Overridden") === true, 5000);
    expect(document.body.textContent).toContain("Overridden on this machine");
    expect(field("Branch prefix").value).toBe("me/");
    await commit(field("Branch prefix"), "other/");
    expect(JSON.parse(fs.readFileSync(path.join(deck(), "config.json"), "utf8"))).toEqual({
      branchPrefix: "feat/",
    });
  });

  it("shows a malformed file's error and saves nothing", async () => {
    writeFile("config.json", "{ half");
    await mount(<ProjectsSection />);
    await waitUntil(() => document.querySelector('[role="alert"]') !== null, 5000);
    expect(document.querySelector('[role="alert"]')?.textContent).toContain("config.json");
    await commit(field("Setup commands"), "rm -rf /");
    expect(fs.readFileSync(path.join(deck(), "config.json"), "utf8")).toBe("{ half");
    expect(repoConfigs.value[root]?.effective).toBeNull();
  });

  it("holds exactly the three config fields: no worktree clean-up lives here", async () => {
    await mount(<ProjectsSection />);
    const labels = [...document.querySelectorAll("textarea, input")].map((el) =>
      el.getAttribute("aria-label"),
    );
    expect(labels).toEqual(["Setup commands", "Shared files", "Branch prefix"]);
    expect(document.body.textContent?.toLowerCase()).not.toContain("clean");
  });

  it("switches repository with the buttons and says Setup runs with sh", async () => {
    const other = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "proj2-")));
    try {
      execFileSync("git", ["init", "-q"], { cwd: other });
      fs.mkdirSync(path.join(other, ".deck"));
      fs.writeFileSync(path.join(other, ".deck", "config.json"), '{"branchPrefix":"zz/"}');
      repositoryScans.value = new Map([
        [root, { kind: "repository", key: "a", root, worktrees: [] }],
        [other, { kind: "repository", key: "b", root: other, worktrees: [] }],
      ]);
      selectedProject.value = other;
      await mount(<ProjectsSection />);
      await waitUntil(() => field("Branch prefix").value === "zz/", 5000);
      expect(field("Branch prefix").value).toBe("zz/");
      expect(document.body.textContent).toContain("Runs with sh");
    } finally {
      fs.rmSync(other, { recursive: true, force: true });
    }
  });

  it("lists one repository for its checkouts and saves to the primary checkout, not a worktree", async () => {
    const linked = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "proj-wt-")));
    try {
      execFileSync("git", ["init", "-q"], { cwd: linked });
      const entry = (p: string) => ({
        path: p,
        head: null,
        branch: null,
        bare: false,
        detached: false,
        locked: null,
        prunable: null,
      });
      const shared = [entry(root), entry(linked)];
      // Each checkout has a scan of its own; the linked one is scanned first.
      repositoryScans.value = new Map([
        [linked, { kind: "repository", key: "same", root: linked, worktrees: shared }],
        [root, { kind: "repository", key: "same", root, worktrees: shared }],
      ]);
      await mount(<ProjectsSection />);
      await waitUntil(() => repoConfigs.value[root] !== undefined, 5000);
      expect(document.querySelectorAll('[role="group"] button')).toHaveLength(0);
      await commit(field("Branch prefix"), "kt/");
      await waitUntil(() => saved().branchPrefix === "kt/", 5000);
      expect(fs.existsSync(path.join(linked, ".deck"))).toBe(false);
    } finally {
      fs.rmSync(linked, { recursive: true, force: true });
    }
  });
});
