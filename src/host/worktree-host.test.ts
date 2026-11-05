import { beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "./bridge";

vi.mock("./bridge", () => ({ invoke: vi.fn() }));

describe("worktree-host", () => {
  beforeEach(() => {
    vi.mocked(invoke).mockReset();
    vi.unstubAllGlobals();
  });

  it("available is false when no __deckHost bridge is present (Tauri, browser dev)", async () => {
    vi.stubGlobal("__deckHost", undefined);
    vi.resetModules();
    const { available } = await import("./worktree-host");
    expect(available).toBe(false);
  });

  it("available is true when the Electron preload has installed __deckHost", async () => {
    vi.stubGlobal("__deckHost", { invoke: vi.fn(), listen: vi.fn() });
    vi.resetModules();
    const { available } = await import("./worktree-host");
    expect(available).toBe(true);
  });

  it("addWorktree sends the flat { repoPath, branch, destPath } payload", async () => {
    vi.resetModules();
    const bridge = await import("./bridge");
    vi.mocked(bridge.invoke).mockResolvedValue({ ok: true, path: "/dest" });
    const { addWorktree } = await import("./worktree-host");

    const result = await addWorktree({
      repoPath: "/repo",
      branch: "feature/x",
      destPath: "/dest",
    });

    expect(bridge.invoke).toHaveBeenCalledWith("worktree_add", {
      repoPath: "/repo",
      branch: "feature/x",
      destPath: "/dest",
    });
    expect(result).toEqual({ ok: true, path: "/dest" });
  });
  it("inspect, remove and branches send flat payloads on their own channels", async () => {
    vi.resetModules();
    const bridge = await import("./bridge");
    vi.mocked(bridge.invoke).mockResolvedValue({ ok: true });
    const host = await import("./worktree-host");

    await host.inspectWorktrees({ repoPath: "/repo" });
    await host.removeWorktree({ repoPath: "/repo", path: "/repo-wt/a" });
    await host.listBranches({ repoPath: "/repo" });

    expect(bridge.invoke).toHaveBeenNthCalledWith(1, "worktree_inspect", { repoPath: "/repo" });
    expect(bridge.invoke).toHaveBeenNthCalledWith(2, "worktree_remove", {
      repoPath: "/repo",
      path: "/repo-wt/a",
    });
    expect(bridge.invoke).toHaveBeenNthCalledWith(3, "worktree_branches", { repoPath: "/repo" });
  });
});
