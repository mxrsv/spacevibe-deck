import { beforeEach, describe, expect, it, vi } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CHANNELS } from "./channels";
import { registerRepoConfig } from "./register-repo-config";

const mocks = vi.hoisted(() => ({
  handlers: new Map<string, (event: unknown, payload: unknown) => unknown>(),
}));
vi.mock("electron", () => ({
  app: { isPackaged: true },
  ipcMain: {
    handle: (name: string, callback: (event: unknown, payload: unknown) => unknown) =>
      mocks.handlers.set(name, callback),
  },
}));

const call = (channel: string, payload: unknown) =>
  Promise.resolve().then(() => mocks.handlers.get(channel)?.({}, payload));

describe("repo config IPC", () => {
  beforeEach(() => mocks.handlers.clear());

  it("throws on both channels while the switch is off", async () => {
    registerRepoConfig({ snapshot: () => ({ repoConfig: false }) });
    await expect(call(CHANNELS.repoConfigRead, { repoPath: "/tmp" })).rejects.toThrow(
      "not available",
    );
    await expect(
      call(CHANNELS.repoConfigWrite, { repoPath: "/tmp", setup: ["x"] }),
    ).rejects.toThrow("not available");
  });

  it("keeps the setup channels behind the switch too, without building the service", async () => {
    const registration = registerRepoConfig({ snapshot: () => ({ repoConfig: false }) });
    for (const channel of [
      CHANNELS.repoSetupPrepare,
      CHANNELS.repoSetupDecide,
      CHANNELS.repoSetupOutcomes,
    ]) {
      await expect(call(channel, { runId: "x", allow: true })).rejects.toThrow("not available");
    }
    expect(registration.setupService).toBeTypeOf("function");
  });

  it("writes then answers with the re-read config when the switch is on", async () => {
    registerRepoConfig({ snapshot: () => ({ repoConfig: true }) });
    const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "rcipc-")));
    try {
      execFileSync("git", ["init", "-q"], { cwd: root });
      const reply = (await call(CHANNELS.repoConfigWrite, {
        repoPath: root,
        setup: ["npm i"],
        branchPrefix: "kt/",
      })) as { effective: { setup: string[]; branchPrefix: string } };
      expect(reply.effective).toMatchObject({ setup: ["npm i"], branchPrefix: "kt/" });
      await expect(call(CHANNELS.repoConfigRead, { repoPath: "relative" })).rejects.toThrow(
        "Not a usable",
      );
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
