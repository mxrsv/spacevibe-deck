/**
 * Renderer-facing services: git/worktree info, session resume lookup, agent
 * detection, desktop environment, editor/file links, prompt assets, images,
 * token usage and session history, plus the accelerator-suspend signal a
 * Shortcuts row sends while recording a chord.
 */
import path from "node:path";
import { app, BrowserWindow, ipcMain, type IpcMainInvokeEvent } from "electron";
import { CHANNELS } from "./channels";
import { detectAgents, dirsExist } from "../agents";
import { gitBranch } from "../git";
import { scanRepository } from "../worktrees";
import { addWorktree } from "../git/worktree";
import { inspectWorktrees, listBranches, removeWorktree } from "../git/worktree-manage";
import { createDirectory } from "../fs/create-directory";
import { readStarState, starRepository } from "../github-star";
import { resolveResume, validateResumeRequests } from "../resume/resolve";
import { resolveSessionTails } from "../resume/session-tail";
import { createClaudeRegistry } from "../agent-registry/claude-registry";
import { listSessions } from "../sessions/list";
import { resolvePaths, openEditor } from "../links";
import { listExternalApps, openInApp } from "../external-apps";
import { workspaceForPath } from "../fs/workspace-for-path";
import { listPromptAssets } from "../prompt-assets";
import { pickImageAsDataUrl, readWorkspaceImageAsDataUrl, scanWorkspaceFavicon } from "../images";
import { createUsageService } from "../usage/service";
import { USAGE_CACHE_FILE } from "../usage/model";
import { createAgentLimitsService } from "../agent-limits/service";

export interface RegisterServicesDeps {
  readonly labelOf: (event: IpcMainInvokeEvent) => string;
  readonly setRecording: (senderId: number, recording: boolean) => void;
  readonly imageRootsFor: (senderId: number) => readonly string[] | Promise<readonly string[]>;
  readonly activateImageRootFor: (senderId: number, root: unknown) => boolean | Promise<boolean>;
}

export function registerServices(deps: RegisterServicesDeps): void {
  const limits = createAgentLimitsService({
    appData: app.getPath("appData"),
    executable: process.execPath,
  });
  ipcMain.handle(CHANNELS.agentLimitsSnapshot, () => limits.snapshot());
  app.once("will-quit", () => limits.close());
  process.once("exit", () => limits.close());
  ipcMain.handle(CHANNELS.gitBranch, (_event, { cwd }) => gitBranch(cwd));
  // Never rejects: every failure arrives as a `plain` scan, so the rail degrades
  // to the flat folder list Deck already shows rather than raising an error.
  ipcMain.handle(CHANNELS.gitRepository, (_event, { path: repoPath }) => scanRepository(repoPath));
  ipcMain.handle(
    CHANNELS.worktreeAdd,
    (_event, { repoPath, branch, destPath, base, checkoutExisting }) =>
      addWorktree({
        repoPath,
        branch,
        destPath,
        base,
        checkoutExisting: checkoutExisting === true,
      }),
  );
  ipcMain.handle(CHANNELS.worktreeInspect, (_event, { repoPath }) => inspectWorktrees(repoPath));
  ipcMain.handle(CHANNELS.worktreeRemove, (_event, { repoPath, path: target }) =>
    removeWorktree({ repoPath, path: target }),
  );
  ipcMain.handle(CHANNELS.worktreeBranches, (_event, { repoPath }) => listBranches(repoPath));
  ipcMain.handle(CHANNELS.createDirectory, (_event, { parent, name }) =>
    createDirectory({ parent, name }),
  );
  // Neither rejects: "Star on GitHub" degrades to opening the repository page,
  // so an absent or signed-out `gh` is an ordinary answer, not an error.
  ipcMain.handle(CHANNELS.githubStarState, () => readStarState());
  ipcMain.handle(CHANNELS.githubStar, () => starRepository());
  ipcMain.handle(CHANNELS.resumeLookup, (_event, { requests }) =>
    resolveResume(app.getPath("home"), validateResumeRequests(requests)),
  );
  // Same payload and the same validator as `resume_lookup` above — the rail
  // asks the same question restore does, and answers with what the session
  // said rather than its id.
  ipcMain.handle(CHANNELS.sessionTail, (_event, { requests }) =>
    resolveSessionTails(app.getPath("home"), validateResumeRequests(requests)),
  );
  // The Claude registry (stage 1). One poller for the whole process — every
  // window asks the same question — answering its latest snapshot at once and
  // polling on its own 5 s clock only while someone keeps asking. Never
  // rejects: a failed poll is the previous list flagged stale.
  const claudeRegistry = createClaudeRegistry();
  ipcMain.handle(CHANNELS.agentRegistry, () => claudeRegistry.read());
  ipcMain.handle(CHANNELS.windowLabel, (event) => deps.labelOf(event));
  // Rejects when the probe could not answer; the renderer's agent store keeps
  // its last good list and retries rather than caching an empty one.
  ipcMain.handle(CHANNELS.detectAgents, (_event, { names }) => detectAgents(names ?? []));
  ipcMain.handle(CHANNELS.dirsExist, (_event, { paths }) => dirsExist(paths));
  ipcMain.handle(CHANNELS.desktopEnvironment, () => ({
    isDevelopment: !app.isPackaged,
    // `homeDir`, not `home`: Rust's struct is `#[serde(rename_all = "camelCase")]`
    // so that has always been the wire key. `platform.ts` rejects anything else,
    // the caller swallows the error, and the app silently falls back to
    // `platform: "unsupported"` — where `hasPrimaryModifier` returns false for
    // every event and EVERY keyboard shortcut stops working, with nothing in the
    // console to say why.
    platform:
      process.platform === "darwin"
        ? "macos"
        : process.platform === "win32"
          ? "windows"
          : "unsupported",
    homeDir: app.getPath("home"),
  }));
  ipcMain.handle(CHANNELS.resolvePaths, (_event, { cwd, paths }) => resolvePaths(cwd, paths));
  ipcMain.handle(CHANNELS.openEditor, (_event, { request }) =>
    // Destructured: the renderer wraps the payload in `{ request }` to match the
    // Rust parameter name, so taking the payload whole read `.editor` off the
    // wrapper and every file link failed as "editor not supported".
    openEditor(request),
  );
  // Never rejects: "no open workspace holds this file" is an ORDINARY answer —
  // it is how a click reaches the external app — so an unreadable root degrades
  // to null rather than turning a link into an error bar.
  ipcMain.handle(CHANNELS.workspaceForPath, (_event, { path: target, roots }) =>
    workspaceForPath({ path: target, roots: roots ?? [] }),
  );
  ipcMain.handle(CHANNELS.externalApps, () => listExternalApps());
  ipcMain.handle(CHANNELS.openInApp, (_event, { appId, path: target, isDirectory }) =>
    openInApp({ appId, path: target, isDirectory: isDirectory === true }),
  );
  ipcMain.handle(CHANNELS.listPromptAssets, (_event, { agent, cwd }) =>
    listPromptAssets(agent, cwd ?? null),
  );
  ipcMain.handle(CHANNELS.readWorkspaceImageAsDataUrl, async (event, { path: target }) =>
    readWorkspaceImageAsDataUrl(target, await deps.imageRootsFor(event.sender.id)),
  );
  ipcMain.handle(CHANNELS.activateImageWorkspaceRoot, async (event, { root }) =>
    deps.activateImageRootFor(event.sender.id, root),
  );
  ipcMain.handle(CHANNELS.pickImageAsDataUrl, (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    return pickImageAsDataUrl(window ?? undefined);
  });
  ipcMain.handle(CHANNELS.scanWorkspaceFavicon, async (event, { dir, marks }) => {
    const roots = await deps.imageRootsFor(event.sender.id);
    if (!roots.some((root) => workspaceForPath({ path: dir, roots: [root] }) !== null)) return null;
    return scanWorkspaceFavicon(dir, marks === true);
  });
  // Token usage: one command, no payload — the scan takes no renderer input.
  // Failures inside the scan are in-band (`sources[].state`, `skippedLines`);
  // a rejection here is user-safe while the detail stays in main's log.
  const usageService = createUsageService({
    home: app.getPath("home"),
    cachePath: path.join(app.getPath("userData"), USAGE_CACHE_FILE),
    reportCacheWriteFailure: (error) => {
      console.error("Deck: the usage cache could not be written:", error);
    },
  });
  ipcMain.handle(CHANNELS.usageSnapshot, async () => {
    try {
      return await usageService.snapshot();
    } catch (error) {
      console.error("Deck: the usage scan failed:", error);
      throw new Error("the usage scan failed", { cause: error });
    }
  });
  ipcMain.handle(CHANNELS.sessionsList, (_event, { limit }) =>
    listSessions(app.getPath("home"), typeof limit === "number" ? limit : undefined),
  );
  ipcMain.handle(CHANNELS.suspendMenuAccelerators, (event, { suspended }) => {
    deps.setRecording(event.sender.id, suspended === true);
  });
}
