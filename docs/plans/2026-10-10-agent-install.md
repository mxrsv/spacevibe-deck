# Install agents from Deck — implementation plan

Date: 2026-10-10
Record: Active task plan. The owner authorized implementing it on 2026-10-10 (spec, Status).
Spec: [Install agents from Deck](../specs/2026-10-10-agent-install.md) — decisions 1–4, INST-D1–D3,
INST-S1–S5, INST-R1–R4, INST-N1–N3, INST-P1–P2, INST-F1. The spec owns the requirements; this
plan owns the approach, tasks, gates and handoff.
Canonical path (gitignored, exists only in the primary checkout; every worktree session reads
and updates it here by absolute path):
`/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-10-10-agent-install.md`
Baseline: `main` at `c356e864` (local `main`, 1 commit ahead of `origin/main` `d8702af6`).
Host: **Electron only.** Tauri and the browser preview keep today's `Not installed` text
behind an `available` flag (INST-S5). No IPC channel, payload or main-process code changes.
Status: Implemented 2026-10-10. Tracks A–F are merged on local `main` through `7e281c7e`, and
nothing is pushed. The plan stays active until the owner has reviewed the surfaces by eye and
decided the open items in the lead's 2026-10-10 handoff note.

## How to use this plan (read first)

- You are an implementing agent (Sonnet) given ONE track below. Read the
  [Operating contract](#operating-contract), the [Interface contracts](#interface-contracts),
  your track, and the spec. Do nothing outside your track's write set and touch points.
- Every claim below about the code was checked against `main` at `c356e864` on 2026-10-10.
  Line numbers are approximate after other merges; search by symbol.
- When your track ends, fill in its row in [Handoff](#handoff) in this file (absolute path above).

## Facts this plan starts from (verified at `c356e864`)

- **Agents.** `src/lib/agents/agent-registry.ts` lists 14 definitions; 12 are active
  (`claude`, `codex`, `opencode`, `agy`, `gemini`, `copilot`, `amp`, `kimi`, `kiro-cli`, `grok`,
  `vibe`, `droid`). `cursor-agent` and `crush` are `withdrawn` (never probed, listed or
  classified). `agent-registry.test.ts` pins this order. Seven files use `unreadAgent(...)`
  (`agent-definition.ts:127`, `Pick<BuiltinAgent, "id" | "label" | "url">`).
- **`src/lib/agents/` imports nothing outside itself.** The main process compiles it
  (`electron/agents.ts` imports `agent-registry`), and the landing page's agent strip imports
  it (`marketing/landing-prototype/src/agent-strip.js`, whitelisted in `.vercelignore`). A new
  import from `../platform` or anywhere else would leak into both builds.
- **`BuiltinAgent`** (`agent-definition.ts:13-34`) has `id`, `label`, `defaultCommand?`, `url`.
  The `url` doc comment still says "Opened by the row's ↗ control" (removed 2026-08-19,
  `launch-profile-editor.tsx` header).
- **Quick-agent rows.** `quickAgentChoices()` (`src/settings/quick-agent-choices.ts:22-50`) is
  the one list behind the launch page's editor (`src/launcher/quick-agent-editor.tsx`) and
  Settings → Quick agents (`src/ui/settings/quick-agents-section.tsx`). `blocked` is
  `Looking for installed agents…` / `Disabled in agent settings` / `Not installed` / null. The
  editor renders the reason INSIDE the checkbox's `<label>`; the section renders it as
  `ToggleRow`'s `desc` (`src/ui/controls/config-row.tsx`, `desc?: string`).
- **Settings → Agents** (`src/ui/settings/launch-profile-editor.tsx`): rows split on
  `detectedAgents` names (:409-411), not on `disabledAgents`. The collapsed details of a missing
  agent print `Install <Agent>, then refresh detection. Launch settings can be prepared in
  advance.` (:248-251). **Refresh** (:421-431) calls
  `ensureAgentsDetected(BUILTIN_AGENTS.map(id))` — built-ins only, and never forced.
- **Detection cache** (`src/terminal/agent-detection-store.ts`): `REVALIDATE_AFTER_MS = 30_000`
  (:45). The cache key IS the name list (`cacheKey`, :80-82). A warm, fresh key answers from
  cache; a warm, stale key answers from cache and refreshes behind; a cold key awaits a probe.
  `probe()` joins an in-flight probe of the same key. **The file contains exactly one literal NUL
  byte**, the separator in `names.join("<NUL>")` on line 81. Plain `grep` treats the file as
  binary and silently prints nothing; use `grep -a` or `tr -d '\000' <`.
- **Boot probe** (`src/ui/app.tsx` ~:797-803, `useSignalEffect`):
  `ensureAgentsDetected(probeNames(settings.value.customAgents))`. `probeNames`
  (`src/lib/agent-catalog.ts`) = every active built-in, then each custom agent's binary.
- **Discovery.** macOS: `$SHELL -ilc "command -v …; true"` with `env: process.env`
  (`electron/agents.ts` `discoverAgents`), so rc-file PATH changes made by an installer are
  seen by the next probe. Windows: walks the MAIN PROCESS's `process.env.PATH`
  (`discoverAgentsWindows` → `electron/platform/windows.ts` `resolveOnPath`, ~:121-138), no shell.
- **Panes inherit `process.env`** (`electron/pty/spawn.ts` `buildEnv(base, …)`); on macOS the
  pane shell is `process.env.SHELL || /bin/zsh` with `-l` (`electron/platform/macos.ts:35`). On
  Windows it is `pwsh.exe`, falling back to `powershell.exe` 5.1 (`windows.ts:76`).
- **Launch path** (`src/terminal/tab-manager.ts`):
  - `launchAgentAtTarget(target, agentId, canCommit, checkoutRoots = () => [])` (:1514-1588)
    takes its command from `pageAgentCommand(agentId)` (:1412, null when the agent is not
    found), re-checks `pageAgentCommand(agentId) === command` inside `valid()`, creates the pane
    with `createPageLaunchPane` (:1452), then `launchCommandByPane.set(paneId, command)`,
    `pageLaunchOwners.set(paneId, owner)`, `armLaunch([{ id: paneId, command }], owned)` and
    `countAgentLaunch(agentId)`. It returns
    `{ kind: "spawned", receipt: { tabKey, paneId, canFocus } }`, `cancelled` or
    `failed` with agent-worded text ("Go back and try again", "Could not open the agent…").
  - `armLaunch` (:397-412) runs `prepareLaunch`, which **augments** codex/opencode commands
    when signal adapters are on (`src/lib/launch-augment.ts`). `launcher.arm(entries)` is the
    bare prompt-readiness gate (`src/terminal/agent-launch.ts`: macOS first output with a 3 s
    fallback, Windows `pty:prompt-ready`, 15 s timeout).
  - `captureSession()` (:1932-1960) writes `launchCommand: launchCommandFor(id)` into the
    journal (`session.json`, debounced 1 s — `docs/internals/session-restore.md`).
  - Public API (`tab-manager-types.ts` `TabManager`): `captureAgentLaunchTarget`,
    `launchAgentAtTarget` (:161-166), `focusAgentLaunch(receipt)` (calls
    `activateForAttention` when `receipt.canFocus()`), `renameTab(index, name)`,
    `activeWorkspacePath()`.
- **Targets** (`src/terminal/agent-launch-target.ts`): `split | first-pane | new-space`.
  `resolveAgentLaunchTarget` returns `first-pane` when no tab matches the workspace.
  `createPageLaunchPane` refuses a `first-pane` target once that folder has a tab.
- **Home folder in the renderer:** `getDesktopEnvironment().homeDir` (`src/lib/platform.ts`,
  validated absolute at init; `""` on the `unsupported` fallback). `tab-manager.ts:290-291` and
  `app.tsx` (`launchContextRow`, ~:1454) already read it. `getDesktopEnvironment().platform` is
  `"macos" | "windows" | "unsupported"`.
- **Launch page wiring** (`app.tsx` `openAgentLaunchPage`, ~:1340-1421): names a new space with
  `manager.renameTab(index, autoSpaceName(...))`, reveals with
  `requestAnimationFrame(() => manager.focusAgentLaunch(receipt))` and skips focusing while
  `settingsOpen.value` or `boardOpen.value`.
- **The TabManager is created once** in the boot-once effect (`app.tsx` ~:637-765):
  `tabsRef.current = manager;` (~:669) and the cleanup `return () => { disposeUsageCounters();
  manager.dispose(); }` (~:761-764).
- **Settings never unmounts.** `SettingsScreen` (`src/ui/settings/settings-screen.tsx` ~:105-110)
  always renders the active category and toggles `is-open`, so a section's mount effect does not
  mean "shown". `settingsOpen` is a module signal in `src/chrome/events.ts`.
- **Window focus** is observable in the renderer as the `window` `focus` event:
  `src/host/window-host.ts:115-131` builds `onFocusChanged` from exactly that.
- **External links:** `openUrl(url)` in `src/host/shell-host.ts:8` → main `shell_open_url`
  (`electron/ipc/register-shell.ts:64-74`, http/https only).
- **Electron-only flag:** `agentLaunchPageAvailable` (`agent-launch-page-store.ts:118-119`,
  `__deckHost !== undefined`); `src/host/agent-registry-host.ts` uses the same test as
  `available`.
- **Telemetry:** `countAgentLaunch` (`src/telemetry/usage-counters.ts:23`) is the only agent
  counter on this path.
- **statusLine.** Any Deck build that starts rewrites `~/.claude/settings.json` `statusLine` and
  the manifest `~/Library/Application Support/SpaceVibe/agent-limits/statusline-owner.json`
  (`electron/agent-limits/service.ts:22,31` uses **appData**, so scratch userData does not
  isolate it; `claude-reader.ts` `installClaudeLimitCollector`). Manifest shape verified
  2026-10-10: `{ "original": { "type", "command", "refreshInterval" }, "installedCommand": string }`.
- **Other sessions.** Seven worktrees from other sessions exist under
  `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/` — never touch them.
  `fix/comprehensive-review-remediation` (20 commits, unmerged) edits other hunks of
  `tab-manager.ts` (~:65-1104, ~:2249) and `app.tsx` (~:224-255, ~:555, ~:2382). If it lands
  first, expect a small rebase, not a conflict in this plan's touch points.
- **Launch actions package C** (PAGE3–PAGE6) is `Not started` and has no plan. Its write set
  includes `quick-agent-editor.tsx`, `agent-launch-cards.tsx` and `agent-launch-page.css`, and its
  touch point is the same `launchAgentAtTarget` override.

## Spec discrepancies and interpretations

None of these changes a requirement. Each names the evidence and the handling this plan uses.

1. **"All 15 built-ins" (lead's brief, not the spec).** The registry has 14 definitions and 12
   active (`agent-registry.ts:31-46`, pinned by `agent-registry.test.ts`). Handling: install data
   for the 12 active agents; the withdrawn `cursor-agent` and `crush` get no `install` (nothing
   lists them). `docs/user/agents.md` already says "twelve agents".
2. **INST-P1 acceptance on Windows.** The spec says the probe runs through the user's
   interactive login shell; that is macOS only. Windows discovery reads the main process's
   `process.env.PATH` (`electron/agents.ts` `discoverAgentsWindows` → `windows.ts`
   `resolveOnPath`). An installer that adds a NEW PATH entry (user PATH in the registry) is
   invisible to Deck until it restarts; one that drops the binary into a directory already on
   PATH (e.g. npm's global prefix) is found. Handling: INST-P1 is met and E2E-verified on
   macOS; Windows is a documented limitation in `docs/user/agents.md` (Windows is not
   runtime-verified anyway). Changing Windows discovery (re-reading PATH from the registry) edits
   `electron/agents.ts` and is beyond this spec → **owner decision**, not in this plan.
3. **The shared command-override parameter.** The spec (Forks) says the override "skips the
   recording and the count" and is one parameter shared with launch-actions PAGE4. A PAGE4
   per-visit profile pick IS an agent launch and must still be recorded (journal/resume) and
   counted. Handling: the parameter is a discriminated union, `LaunchCommandOverride`, with ONE
   variant now, `{ kind: "install", command }`, which skips both. Package C adds its own variant
   to the same union instead of a second parameter. See [Interface contracts](#interface-contracts).
4. **INST-S1's first surface vs launch-actions PAGE6.** PAGE6 ("no `Add agent` card or
   editor") removes the launch page's `Show in quick launch` editor — the surface from the
   user's report and INST-S1's first bullet. Handling: this plan implements INST-S1 on the
   editor as it ships today. When package C is planned, the owner decides whether the editor
   survives or the Install control moves; flagged in [Risks](#risks).
5. **INST-P2 also fixes a live bug.** Refresh probes built-ins only, a different cache key from
   the boot probe whenever custom agents exist; that cold probe REPLACES `detectedAgents`, so
   every custom agent reads as missing until the next boot-key probe. Using
   `probeNames(customAgents)` with `force` (INST-P2) removes it.
6. **Install commands bypass `commandProblem`.** `docs/internals/terminal.md` (Materialization)
   and `docs/user/agents.md` say a command is refused if it contains pipes, quotes, `&&` …
   Vendor installers legitimately contain `| bash` and `| iex`. Handling: install commands are
   shipped constants validated by a unit test (single line, trimmed, https source, date) and by a
   single-line check at the override door; the user doc says the "refused" rule applies to
   commands the user writes.
7. **Interpretations (no requirement change; implementers follow these):**
   - **INST-S1 "enabled".** No Install/Get for a disabled agent on any surface, including
     Settings → Agents' `Available to install` rows (which list disabled agents too). The
     offer function is the one place this is decided.
   - **INST-S4.** Where Install or Get is on the row, the details drop the sentence
     `Install <Agent>, then refresh detection.` and keep `Launch settings can be prepared in
     advance.` The Get link sits on the row (INST-F1); it is not repeated in the details. With
     no offer (Tauri, browser, disabled), today's full text stays.
   - **INST-R1 "focuses it".** Settings and the launch page cover the stage, so after a
     `spawned` result the host closes Settings, the launch page and the Open board, then
     focuses the pane on the next animation frame. On `failed` nothing closes, so the INST-R4
     message stays visible next to the button.
   - **INST-R1a naming.** The home-folder pane's space is also named `Install <Agent>` (the
     space exists only for the install).
   - **INST-R4 wording.** `launchAgentAtTarget`'s failure texts are agent-worded. The host
     shows `Couldn't open a terminal for the install. Try again.` and logs the original
     message with `console.error` (C6).
   - **INST-P1 "shown".** Launch page/board cards and the editor: on mount. Settings surfaces:
     when `settingsOpen` becomes true while the section is rendered, and on mount while open.

## Interface contracts

Tracks build against these exact shapes. A change to any of them is a hard stop (record it in
the handoff and ask), because another track depends on it.

### `src/lib/agents/agent-definition.ts` (Track A)

```ts
/** One vendor-documented install command for one OS, typed verbatim into a Deck pane. */
export interface InstallCommand {
  /** Exactly the vendor's text: one line, no leading/trailing whitespace. */
  readonly command: string;
  /** The official page it was read off (https). */
  readonly source: string;
  /** The day it was read, `YYYY-MM-DD`. */
  readonly checked: string;
}

/** Per-OS install commands. `null` = no verified command for that OS (Deck offers `Get`). */
export interface AgentInstall {
  /** Run by the user's login shell (zsh by default). */
  readonly macos: InstallCommand | null;
  /** Run by PowerShell: `pwsh` 7, else Windows PowerShell 5.1 — so no `&&` / `||`. */
  readonly windows: InstallCommand | null;
}

export interface BuiltinAgent {
  // …existing fields…
  /** Opened by the `Get` link of a missing agent with no install command (INST-F1). */
  readonly url: string;
  /** Absent only on withdrawn agents. Never set for custom agents (INST-D2). */
  readonly install?: AgentInstall;
}

export function unreadAgent(
  agent: Pick<BuiltinAgent, "id" | "label" | "url" | "install">,
): AgentDefinition; // body unchanged: `...agent` already carries `install`
```

The file keeps importing nothing. Its header gains the install rule next to the launch-flag
rule: every command is read off the vendor's official install documentation, with source and
date in the data; unverified = `null`, never a guess.

### `src/lib/agent-install.ts` (new, Track A) — pure, no signals, no host

```ts
import type { BuiltinAgent } from "./agents/agent-definition";
import type { DesktopPlatform } from "./platform"; // type-only

export type InstallOffer =
  | { readonly kind: "install"; readonly command: string }
  | { readonly kind: "get"; readonly url: string }
  | { readonly kind: "none" };

/** The agent's command for this OS, or null (`unsupported`, no `install`, or `null` entry). */
export function installCommandFor(agent: BuiltinAgent, platform: DesktopPlatform): string | null;

export interface InstallOfferInput {
  /** The active built-in with this id, or undefined (custom, stale or withdrawn id). */
  readonly agent: BuiltinAgent | undefined;
  readonly platform: DesktopPlatform;
  /** The host can open the install pane (INST-S5). */
  readonly available: boolean;
  /** A probe has settled (`agentsProbed`). */
  readonly probed: boolean;
  /** Not in `settings.disabledAgents`. */
  readonly enabled: boolean;
  /** The probe found this agent's binary. */
  readonly found: boolean;
  /** E2E seam result; replaces a NON-null command only. */
  readonly commandOverride?: string;
}

/**
 * `none` unless: agent is a built-in, platform is `macos` or `windows`, available,
 * probed, enabled and not found. Then `install` with the (overridden) command when
 * one exists for the platform, else `get` with `agent.url`.
 */
export function installOffer(input: InstallOfferInput): InstallOffer;
```

### `src/terminal/agent-detection-store.ts` (Track A)

```ts
export interface DetectOptions {
  /** Ignore the freshness window (INST-P1, INST-P2). */
  readonly force?: boolean;
}
export function ensureAgentsDetected(
  names: readonly string[],
  options?: DetectOptions,
): Promise<readonly DetectedAgent[]>;
```

Unforced behaviour is unchanged. Forced: never answers from cache; returns the promise of a probe
that STARTS AFTER the call (if a probe for the same key is in flight, one follow-up probe is
queued to start when it settles, and every forced call made meanwhile shares that follow-up);
publishes and stamps like any probe; a failure keeps the last good list.

### `src/launcher/agent-install-store.ts` (new, Track A) — window-scoped module store (R5)

```ts
import type { ReadonlySignal } from "@preact/signals";
import type { InstallOffer } from "../lib/agent-install";
import type { DetectedAgent } from "../terminal/pty-client";
import type { AgentLaunchReceipt, AgentLaunchResult } from "../terminal/agent-launch-target";

/** What App lends the store: the two operations that need the TabManager (Track E). */
export interface AgentInstallHost {
  /** Open the install pane and type `command`. Resolves; never rejects. */
  open(agentId: string, command: string): Promise<AgentLaunchResult>;
  /** Reveal and focus a pane an earlier press opened (INST-R3). */
  focus(receipt: AgentLaunchReceipt): void;
}

/** Registers the host; returns the unregister function. Only App calls it, only on Electron. */
export function registerAgentInstallHost(host: AgentInstallHost): () => void;
/** True while a host is registered (INST-S5). */
export const agentInstallAvailable: ReadonlySignal<boolean>;
/** The offer for one agent id, from the live signals (detectedAgents, agentsProbed,
 *  settings.disabledAgents, agentInstallAvailable, platform) plus the E2E seam. */
export function installOfferFor(agentId: string): InstallOffer;
/** Agents whose press is opening a pane right now (disable the button). */
export const agentInstallOpening: ReadonlySignal<ReadonlySet<string>>;
/** INST-R4: the message of the last press that failed before its pane existed, per agent. */
export const agentInstallErrors: ReadonlySignal<ReadonlyMap<string, string>>;
/** The Install press. Dedups to `host.focus` while the earlier pane can be focused. */
export function startAgentInstall(agentId: string): Promise<void>;
/** INST-P1: an agent list became visible; forces a full-list probe while an install is pending. */
export function noteAgentListShown(): void;
/** INST-P2 and INST-P1: a forced probe with `probeNames(settings.value.customAgents)`. */
export function probeAgentsNow(): Promise<readonly DetectedAgent[]>;
/** Test seam: clears host, receipts, pending, errors, listeners. */
export function resetAgentInstallForTests(): void;
```

Behaviour the store owns:
- **Pending (INST-P1).** An agent becomes pending when its `open` resolves `spawned`. It stops
  being pending once `detectedAgents` contains it (drop it from the set then, so a later
  uninstall does not re-arm it). Window close ends it (module state dies with the window).
- **Focus trigger.** While anything is pending, a `focus` listener on `globalThis` calls
  `probeAgentsNow()`. Attach on the first pending agent, detach when none is pending.
- **List trigger.** `noteAgentListShown()` calls `probeAgentsNow()` only while something is
  pending; otherwise it does nothing (the 30 s cache applies as today).
- **Dedup (INST-R3).** Keeps the last `spawned` receipt per agent; a press whose stored
  receipt's `canFocus()` is true calls `host.focus(receipt)` and opens nothing.
- **Errors (INST-R4).** A press clears the agent's error; `failed` stores `result.message`;
  a thrown host error is logged and stored as `Couldn't open a terminal for the install. Try
  again.`; `cancelled` stores nothing.
- **E2E seam.** Read `import.meta.env.VITE_DECK_E2E_INSTALL_COMMAND` INSIDE `installOfferFor`, on
  every call — not into a module-level const, which would capture `undefined` before a test's
  `vi.stubEnv` runs (Vite still inlines the expression statically in a build). Renderer-only
  file; NEVER in `src/lib/agents/`. When it is a non-empty string, `installOfferFor` passes
  `seam.replaceAll("{id}", agentId)` as `commandOverride`, which replaces only NON-null commands
  (an agent with no command still shows `Get`). Unset in every normal build, so Vite inlines
  `undefined` and the branch is dead. Comment it as an E2E-only seam.

### `src/terminal/agent-launch-target.ts` and the R4 seam (Track C)

```ts
/**
 * A command typed in place of the agent's own launch command. ONE parameter on
 * `launchAgentAtTarget`, shared with launch-actions PAGE4: package C adds its own
 * variant to this union, never a second parameter.
 */
export type LaunchCommandOverride = {
  /** An agent's vendor installer (agent install spec). Typed verbatim once the shell is
   *  ready; never recorded in the journal, never counted; the agent need not be installed. */
  readonly kind: "install";
  readonly command: string;
};
```

`tab-manager-types.ts` and `tab-manager.ts`:

```ts
launchAgentAtTarget(
  target: AgentLaunchTarget,
  agentId: string,
  canCommit: () => boolean,
  checkoutRoots?: () => readonly string[],
  override?: LaunchCommandOverride,
): Promise<AgentLaunchResult>;
```

### `src/launcher/agent-install-host.ts` (new, Track E)

```ts
import type { TabManager } from "../terminal/tab-manager-types";
import type { AgentLaunchTarget } from "../terminal/agent-launch-target";
import type { AgentInstallHost } from "./agent-install-store";

/** INST-R1 / R1a: a new space of the active workspace, else the home folder's first pane. */
export function installTarget(
  activeWorkspace: string | null,
  homeDir: string,
  capture: (workspacePath: string) => AgentLaunchTarget | null,
): AgentLaunchTarget | null;

export interface AgentInstallHostDeps {
  readonly manager: Pick<
    TabManager,
    | "activeWorkspacePath"
    | "captureAgentLaunchTarget"
    | "launchAgentAtTarget"
    | "focusAgentLaunch"
    | "renameTab"
  >;
  readonly checkoutRoots: () => readonly string[];
  readonly homeDir: () => string;
  /** Closes Settings, the launch page and the Open board so the pane can be seen. */
  readonly revealStage: () => void;
  readonly nextFrame: (run: () => void) => void;
}

export function createAgentInstallHost(deps: AgentInstallHostDeps): AgentInstallHost;
```

`installTarget`: `workspace = activeWorkspace ?? homeDir`; empty → `null`;
`capture(workspace)` is `first-pane` → use it; otherwise `{ kind: "new-space", workspacePath:
workspace }`; `capture` null → `null`.

## Waves and tracks

At most THREE of this feature's worktrees are alive at once (AGENTS.md). Seven worktrees from
other sessions already exist; they do not count against this plan and are never touched.

| Track | Wave | Requirements | Worktree slug | Branch | Depends on (merged on `main`) | Starts when |
| --- | --- | --- | --- | --- | --- | --- |
| A. Core | 1 | D1 shape, D2, S5, R3, R4 state, P1, P2, F1 decision | `agent-install-core` | `feat/agent-install-core` | — | now |
| B. Data | 1 | D1, D3 | `agent-install-data` | `feat/agent-install-data` | A (before B merges) | now |
| C. Launch override | 1 | R1 gate, R2, N1, N2, N3 | `agent-install-launch` | `feat/agent-install-launch` | — | now |
| D. Surfaces | 2 | S1–S5, F1, P1 triggers, P2 | `agent-install-ui` | `feat/agent-install-ui` | A | A merged |
| E. App wiring | 2 | R1, R1a, R3, R4 text | `agent-install-wiring` | `feat/agent-install-wiring` | A, C | A and C merged |
| F. Integration | 3 | all; E2E gate | `agent-install-e2e` | none (detached at merged `main`) | A–E | all merged |

Worktree budget: wave 1 = A + B + C (3). When A merges, D starts (B, C, D = 3). When C merges,
E starts (B, D, E = 3). F starts when A–E are merged and their worktrees removed.

Write sets are disjoint inside every wave. A file no track lists is out of scope for all of them.

| Track | Write set (only this track edits) | Touch points (shared; only the named part) |
| --- | --- | --- |
| A | `src/lib/agents/agent-definition.ts`; `src/lib/agent-install.ts` (+ `.test.ts`, new); `src/terminal/agent-detection-store.ts` (+ `.test.ts`); `src/launcher/agent-install-store.ts` (+ `.test.ts`, new) | none |
| B | `src/lib/agents/{claude,codex,opencode,agy,gemini,copilot,amp,kimi,kiro,grok,vibe,droid}.ts`; `src/lib/agents/install-commands.test.ts` (new) | none |
| C | `src/terminal/tab-manager.install-launch.test.ts` (new) | `src/terminal/tab-manager.ts` (`launchAgentAtTarget` only); `src/terminal/tab-manager-types.ts` (`launchAgentAtTarget` signature only); `src/terminal/agent-launch-target.ts` (add `LaunchCommandOverride` only); `docs/internals/terminal.md` (section "Transient agent launch targets" only) |
| D | `src/launcher/agent-install-control.tsx` (+ `.test.tsx`, new); `src/settings/quick-agent-choices.ts` (+ test); `src/launcher/quick-agent-editor.tsx` (+ `quick-agent-editor.test.tsx`, new); `src/ui/settings/quick-agents-section.tsx` (+ test); `src/ui/settings/launch-profile-editor.tsx` (+ `launch-profile-editor.test.tsx`, `launch-profile-editor.signals.test.tsx`); `src/styles/16-launch-profiles.css`; `docs/user/agents.md` | `src/launcher/agent-launch-cards.tsx` (one mount effect only); `src/launcher/agent-launch-page.test.tsx` (new cases for the list trigger; existing `QuickAgentChoice` literals only if a type change forces it); `src/launcher/agent-launch-page.css` (`.agent-launch-page__editor` rules only); `src/ui/controls/config-row.tsx` + `config-row.test.tsx` (one optional prop and its test, only if needed); `src/styles/07-config-rows.css` (rules for that prop only) |
| E | `src/launcher/agent-install-host.ts` (+ `.test.ts`, new) | `src/ui/app.tsx` (the boot-once TabManager effect: registration after `tabsRef.current = manager;` and its cleanup — nothing else); `src/ui/app.test.tsx` (only what this registration breaks, e.g. a mock of the new module) |
| F | none in code. On primary `main`: `CHANGELOG.md` (`## Unreleased`) | — |

Never edited by any track (another session's files, or forks): `docs/DESIGN-LANGUAGE.md`,
`docs/user/getting-started.md`, `src/files/ui/explorer-tab.tsx`, `src/gallery/section-registry.ts`,
`src/main.tsx`, `src/styles/02-shell.css`, `src/styles/14-dock.css`, every untracked
`src/gallery/sections/dev-servers-*`, `docs/specs/2026-10-05-terminal-performance.md`, every file
under `electron/`, `src-tauri/`, `package.json`, `package-lock.json`, `vite.config.ts`,
`electron-builder*.yml`, `scripts/electron-ipc-contract.test.ts`. Needing one is a hard stop.

---

## Track A — Core (wave 1)

**Covers:** INST-D1 (shape), INST-D2, INST-S5 (flag), INST-R3, INST-R4 (state), INST-P1, INST-P2,
INST-F1 (decision). **Worktree:** `agent-install-core`, branch `feat/agent-install-core`.
**Depends on:** nothing. Everyone else imports this track, so merge it as soon as it is green.

### Tasks (one commit each)

1. **`feat(agents): declare install commands on the agent definition`**
   - [ ] Add `InstallCommand`, `AgentInstall`, `BuiltinAgent.install?` and widen
     `unreadAgent`'s `Pick` exactly as in [Interface contracts](#interface-contracts).
   - [ ] Fix the `url` doc comment (Get link, INST-F1). Extend the file header with the install
     rule (vendor's official install docs, source + date in the data, `null` when unverified,
     no `&&`/`||` on Windows because of PowerShell 5.1).
   - [ ] Keep the file free of imports.
   - [ ] Test: the passthrough (`unreadAgent({ id, label, url, install })` keeps `install`) lives
     in `src/lib/agent-install.test.ts` (task 2). `agent-registry.test.ts` is not in your write
     set; leave it untouched.
2. **`feat(agents): decide the install offer for a missing agent`**
   - [ ] `src/lib/agent-install.ts`: `InstallOffer`, `installCommandFor`, `installOffer`,
     `InstallOfferInput` per the contract. Pure: no signals, no host, no DOM.
   - [ ] `src/lib/agent-install.test.ts` covers:
     - `install` only for a built-in that is available, probed, enabled, not found and has a
       command for the platform; the tooltip source is `command` verbatim;
     - `get` with `agent.url` when the platform entry is `null` or `install` is absent;
     - `none` for: `agent` undefined (custom id — INST-D2), not available (Tauri/browser —
       INST-S5), not probed, disabled, found, and platform `unsupported`;
     - `installCommandFor(agent, "unsupported")` is `null`;
     - `commandOverride` replaces a non-null command and never turns `get` into `install`;
     - the `unreadAgent` passthrough from task 1.
3. **`feat(agents): let a caller force a fresh agent probe`**
   - [ ] `ensureAgentsDetected(names, options?)` per the contract. Unforced path byte-for-byte
     the same behaviour. Forced path: no cache answer; if a probe for the same key is in flight,
     queue ONE follow-up that starts when it settles and share it among forced callers; return
     the probe's promise.
   - [ ] **NUL byte.** Line 81 holds a literal NUL. Either keep it — then after every edit
     `tr -cd '\000' < src/terminal/agent-detection-store.ts | wc -c` must print `1` — or replace
     it with the escape `"\u0000"` (same string value) and say so in the commit body; then the
     count must print `0` and `grep -n 'join(' src/terminal/agent-detection-store.ts` must show
     `"\u0000"`. Use the Edit tool, never sed/python, on this file.
   - [ ] Update the header comment (third rule list) with one line: a pending install forces a
     probe past the freshness window.
   - [ ] Tests in `agent-detection-store.test.ts` (the existing counted mock):
     - forced call on a fresh warm cache probes again and resolves to the new list;
     - three forced calls while one probe is in flight → exactly two probes in total, all
       three resolve to the second probe's answer;
     - forced failure keeps the last good list and does not stamp the cache;
     - unforced behaviour unchanged (existing tests stay green untouched).
4. **`feat(launcher): track installs started from Deck`**
   - [ ] `src/launcher/agent-install-store.ts` per the contract, signals from `@preact/signals`.
     It reads `detectedAgents`, `agentsProbed` (agent-detection-store), `settings`
     (settings-store), `BUILTIN_AGENTS` / `probeNames` (agent-catalog),
     `getDesktopEnvironment()` (lib/platform). Never imports `src/ui/` or `src/gallery/` (R7).
   - [ ] `startAgentInstall(id)`: ignore when already opening or no host or the offer is not
     `install`; dedup through the stored receipt's `canFocus()`; else `host.open(id, command)`;
     record pending/receipt/error per the contract; always clear `opening`.
   - [ ] Focus listener lifecycle and `noteAgentListShown` per the contract; both call
     `probeAgentsNow()`, which is `ensureAgentsDetected(probeNames(settings.value.customAgents),
     { force: true })`.
   - [ ] E2E seam per the contract (`import.meta.env.VITE_DECK_E2E_INSTALL_COMMAND`, `{id}`).
   - [ ] `src/launcher/agent-install-store.test.ts` (fake host; `vi.mock("../terminal/pty-client")`
     like the detection test, or mock `ensureAgentsDetected`):
     - offer is `none` with no host registered; `install` after `registerAgentInstallHost`;
       unregister returns it to `none`;
     - a press calls `host.open` with the platform command; a second press while the stored
       receipt can focus calls `host.focus` and not `open` (INST-R3); after `canFocus()` turns
       false a press opens again;
     - `failed` stores the message (INST-R4), the next press clears it; a thrown host error
       stores the generic text and logs;
     - double press while opening → one `open`;
     - after a `spawned` install, `window.dispatchEvent(new Event("focus"))` forces a probe with
       `probeNames(customAgents)` (declare a custom agent in settings and assert its binary is in
       the names) and `{ force: true }` (INST-P1);
     - `noteAgentListShown()` forces the same probe while pending and does nothing when not;
     - once `detectedAgents` contains the agent, focus and list triggers stop probing and the
       listener is detached;
     - `probeAgentsNow()` uses the full list and `force` (INST-P2);
     - with `vi.stubEnv("VITE_DECK_E2E_INSTALL_COMMAND", "sh /tmp/x {id}")` the offer command is
       `sh /tmp/x amp`; an agent with a `null` command still offers `get`. Restore with
       `vi.unstubAllEnvs()`.

### Gates (before merge)

```bash
npx vitest run src/lib/agent-install.test.ts src/terminal/agent-detection-store.test.ts \
  src/launcher/agent-install-store.test.ts src/lib/agents/
npx oxlint --quiet <changed .ts files>
npx prettier --check --ignore-unknown <changed files>
npx tsc -p tsconfig.json
npx tsc -p tsconfig.electron.json --noEmit   # agent-definition.ts is compiled by main
npm test -- scripts/ src/styles/
```

**Done:** four commits; every gate passed; NUL check reported; merged through the
[merge queue](#merge-queue); handoff row filled.

---

## Track B — Install data (wave 1)

**Covers:** INST-D1, INST-D3. **Worktree:** `agent-install-data`, branch
`feat/agent-install-data`. **Depends on:** A's type. Start now: write the data against the
contract's shape (Vitest strips types, so tests run before A merges). Before merging, rebase on
`main` after A has merged and run `tsc`.

### Rules for every command

- Read it off the vendor's **official** install documentation (vendor domain, vendor docs
  site, or the vendor's own GitHub repository README). Blogs, mirrors, package registries'
  third-party pages and memory do not count. Copy the command **verbatim**.
- `source` = the exact page URL you read; `checked` = the date you read it (`2026-10-10` today).
- **Which method, when the page lists several** — in this order: the vendor's own installer
  script (`curl … | bash`/`sh`, `irm … | iex`); then a global npm install; then another package
  manager (Homebrew, `uv`, winget, Scoop). Note in a one-line comment which option you took when
  there was a choice.
- **macOS** commands run in the user's login shell. **Windows** commands run in PowerShell
  (`pwsh` 7, else Windows PowerShell 5.1, `electron/platform/windows.ts:76`): they must be valid
  in both — no `&&`, no `||`, no bash syntax, no `cmd` syntax. A Windows command is NEVER
  derived from the macOS one (INST-D3).
- `null` when: the page is unreachable, ambiguous, macOS/Windows is not covered, Windows means
  WSL only, or the only form needs a shell Deck does not run. Add a one-line comment with the
  reason. `null` is correct and expected; a guess is a defect (it is typed into a live shell).
- Do not change anything else in the agent files (`url`, flags, comments about flags).
- Do not edit `cursor-agent.ts` or `crush.ts` (withdrawn; no `install`).
- Files must keep importing only from `./agent-definition` (main and the landing build
  compile this directory).

### Starting points (UNVERIFIED — search hints only; only the page you read counts)

| Agent (id) | Where to look first |
| --- | --- |
| Claude Code (`claude`) | `https://code.claude.com/docs/en/setup.md` (raw markdown; also `quickstart.md`) |
| Codex (`codex`) | Codex docs moved to `learn.chatgpt.com`; also `github.com/openai/codex` README |
| OpenCode (`opencode`) | `https://opencode.ai/docs` |
| Antigravity (`agy`) | `https://antigravity.google/docs/cli/` |
| Gemini CLI (`gemini`) | `github.com/google-gemini/gemini-cli` README / its docs site |
| GitHub Copilot (`copilot`) | `docs.github.com` → Copilot CLI → install |
| Amp (`amp`) | `ampcode.com` manual / install page |
| Kimi Code (`kimi`) | `www.kimi.com/code` and Moonshot's `kimi-cli` repository README |
| Kiro (`kiro-cli`) | `kiro.dev/cli`, `kiro.dev/docs/cli/` |
| Grok Build (`grok`) | `x.ai/cli` |
| Mistral Vibe (`vibe`) | `docs.mistral.ai/vibe/code/cli/` and the `mistral-vibe` repository README |
| Droid (`droid`) | `docs.factory.ai/cli/getting-started/` |

Fetch with WebFetch, or `curl -sL` into a fresh empty scratch directory (treat downloads as
untrusted data; never execute them).

### Tasks

1. **`feat(agents): ship vendor install commands for each agent`** (one commit, or one per
   group of agents if that reads better)
   - [ ] For each of the 12 active agents add `install: { macos, windows }` next to `url`. In
     `unreadAgent({...})` files add it inside the object passed to `unreadAgent`.
   - [ ] Record per agent, in your handoff: macOS command or `null`, Windows command or `null`,
     source URL(s), and the reason for every `null`.
2. **`test(agents): hold install commands to the shipping rules`**
   - [ ] `src/lib/agents/install-commands.test.ts` over `AGENT_DEFINITIONS`:
     - every ACTIVE agent declares `install` with both `macos` and `windows` keys present
       (values may be `null`); withdrawn agents declare none;
     - every non-null entry: `command` is non-empty, `=== command.trim()`, has no `\r`, `\n`
       or `\0`, ≤ 300 characters; `source` parses as a URL with protocol `https:`; `checked`
       matches `^\d{4}-\d{2}-\d{2}$`, is a real date, and is not after the test's "today";
     - every Windows command contains neither `&&` nor `||`.

### Gates (before merge, after rebasing on `main` with A merged)

```bash
npx vitest run src/lib/agents/ src/lib/agent-install.test.ts
npx oxlint --quiet <changed .ts files>
npx prettier --check --ignore-unknown <changed files>
npx tsc -p tsconfig.json
npx tsc -p tsconfig.electron.json --noEmit
npm test -- scripts/ src/styles/
```

**Done:** commands researched with sources; the table in the handoff; gates passed; merged.
Running a real installer is NOT part of this track (manual, owner-requested only).

---

## Track C — Launch override at the R4 seam (wave 1)

**Covers:** INST-R1 (prompt-readiness gate), INST-R2, INST-N1, INST-N2, INST-N3.
**Worktree:** `agent-install-launch`, branch `feat/agent-install-launch`. **Depends on:** nothing.
This is the tab-materialization fork the owner authorized (spec, Forks). Nothing else in
`tab-manager.ts` changes.

### Tasks

1. **`feat(terminal): run an install command at a launch target`**
   - [ ] `agent-launch-target.ts`: add `LaunchCommandOverride` exactly as in the contract.
   - [ ] `tab-manager-types.ts`: add `override?: LaunchCommandOverride` as the fifth parameter
     of `launchAgentAtTarget`.
   - [ ] `tab-manager.ts` `launchAgentAtTarget`, and nowhere else:
     - `const install = override?.kind === "install";`
     - an install override whose `command.trim()` is empty, or that contains `\r` or `\n`,
       returns `{ kind: "failed", message: "This install command cannot be run." }` before any
       pane is created (C7: validate at the door; the shell would run a newline early);
     - the command is `override.command` when installing (the agent need not be detected);
     - `valid()` drops the `pageAgentCommand(agentId) === command` check when installing (the
       agent is missing, so that function answers `null`); keep `!disposed && canCommit()`;
     - when installing: do NOT `launchCommandByPane.set` (INST-N2), do NOT `countAgentLaunch`
       (INST-N1); keep `pageLaunchOwners.set(paneId, owner)` so a write failure is still
       reported; arm through the bare gate, not `armLaunch`:
       `if (owned()) launcher.arm([{ id: paneId, command }])` — `armLaunch` → `prepareLaunch`
       augments codex/opencode commands, and INST-R2 says Deck adds nothing;
     - without an override the function behaves exactly as today (no diff on that path beyond
       the branch).
   - [ ] Comment the branch in one or two lines (why: journal would replay an installer;
     telemetry contract has no install key).
2. **`test(terminal): an install launch is not an agent launch`**
   - [ ] `src/terminal/tab-manager.install-launch.test.ts`, reusing
     `tab-manager.fixtures.ts` (`wire`, `processInfo`, `freshWindowFocusController`) and the
     mocks at the top of `tab-manager.launch-agent-at-target.test.ts`;
     `vi.mock("../telemetry/usage-counters", …)` to spy on `countAgentLaunch`. Cases:
     - `new-space` target in a folder with a tab, agent NOT in `detectedAgents`, override
       `{ kind: "install", command: "curl -fsSL https://example.test/i.sh | bash" }` → `spawned`;
       no write before readiness; exactly one write, to the new pane, equal to
       `command + "\r"` after the macOS fallback (`advanceTimersByTimeAsync(3000)`);
     - `tm.launchCommandFor(paneId)` is `null` and `tm.captureSession()` holds
       `launchCommand: null` for that pane (INST-N2);
     - `countAgentLaunch` never called (INST-N1); the same launch WITHOUT the override (agent
       detected) still calls it once — contrast case;
     - `first-pane` target for `/Users/dev` with no tabs → `spawned`, one tab whose
       `workspacePath` is `/Users/dev` (INST-R1a seam);
     - verbatim with signal adapters on: pass `signalConfig` so `signalsEnabled` is true, enable
       the codex adapter, override `codex --version` → the write is exactly `codex --version\r`
       (no `-c tui.notification_condition=always`) (INST-R2);
     - a command containing `\n` → `failed`, no new pane, no write;
     - `pageAgentCommand` is not consulted: `detectedAgents = []` still spawns.
3. **`docs(internals): note that an install launch stays out of the journal`**
   - [ ] `docs/internals/terminal.md`, section "Transient agent launch targets", one short
     paragraph: an Install press reaches `launchAgentAtTarget` with a `LaunchCommandOverride`
     of kind `install`; it is armed verbatim through `AgentLauncher` (no adapter augmentation),
     never recorded in `launchCommandByPane` — so the journal cannot replay an installer — and
     never counted. Link the type with a relative path. Nothing else in the file.

### Gates (before merge)

```bash
# There is no tab-manager.test.ts; the file is tested by the 22 `tab-manager.*.test.ts(x)`
# suites. The path prefix runs all of them, plus the target test beside agent-launch-target.ts.
npx vitest run src/terminal/tab-manager src/terminal/agent-launch-target.test.ts
npx oxlint --quiet <changed .ts files>
npx prettier --check --ignore-unknown <changed files>
npx tsc -p tsconfig.json
npm test -- scripts/ src/styles/
```

**Done:** three commits; gates passed; diff of `tab-manager.ts` limited to
`launchAgentAtTarget` (show `git diff main -- src/terminal/tab-manager.ts | grep '^@@'` in the
handoff); merged.

---

## Track D — Surfaces (wave 2)

**Covers:** INST-S1–S5, INST-F1, INST-P1 (list triggers), INST-P2 (Refresh), living docs.
**Worktree:** `agent-install-ui`, branch `feat/agent-install-ui`, created from `main` after A
merged. **Depends on:** A. Does not need C or E: with no host registered, `installOfferFor`
answers `none` and every surface shows today's text; tests register a fake host.

**Hard stop at start:** launch-actions package C has started — any of
`git -C /Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck worktree list | grep launch-page-details`,
a `docs/plans/*launch-page-details*` plan, or a commit on `main` touching
`src/launcher/quick-agent-editor.tsx` or `src/launcher/agent-launch-cards.tsx` after `c356e864`.
Both packages own those files.

### Design constraints (all surfaces)

- One shared control, `src/launcher/agent-install-control.tsx`
  (`AgentInstallControl({ agentId, label })`), reading `installOfferFor(agentId)`,
  `agentInstallOpening`, `agentInstallErrors`:
  - `install` → `<button type="button" class="cfg-btn …">Install</button>`; the label is the
    one word `Install` (INST-S3); `title` = the exact command, plain text (INST-S3, no styled or
    monospace preview — DL-4.1 is an invariant); `aria-label` = `Install <Agent>`; `disabled`
    while the agent is in `agentInstallOpening`; press → `void startAgentInstall(agentId)`.
  - `get` → `<a href={url} title={url}>Get</a>` whose click calls `preventDefault()` and
    `openUrl(url)` from `src/host/shell-host.ts`; a rejected `openUrl` is logged and shown
    inline as `Couldn't open the link` (C5/C6). `aria-label` = `Get <Agent>`.
  - `none` → renders nothing; the caller keeps today's text.
  - An error from `agentInstallErrors` renders next to the control as
    `<span role="alert">…</span>` (INST-R4).
  - Styling: existing tokens and classes only (`cfg-btn`, DL-5.2 / DL-21 states come with it).
    No new `font-weight` declaration (the `src/styles/` Windows-weight ledger fails on one); no
    raw colours, durations or radii (the `scripts/` design-language suite checks tokens).
    Remember there is no global `box-sizing` reset: avoid percentage widths beside padding.
- Never inside a `<label>` (INST-S2). The checkbox / switch stays disabled until the probe finds
  the agent, exactly as today (`toggleable` unchanged).
- Custom agents never get a control (INST-D2 — the offer is `none` for them).

### Tasks

1. **`feat(launcher): add the install control`**
   - [ ] `agent-install-control.tsx` + `agent-install-control.test.tsx` (jsdom; fake host via
     `registerAgentInstallHost`; `vi.mock("../host/shell-host")` for `openUrl`):
     - Install shows for a missing, enabled built-in with a command; `title` equals the
       command; text is exactly `Install`;
     - press calls the host's `open` once; disabled while opening;
     - a `failed` result shows its message in a `role="alert"` next to the button;
     - Get shows when the platform command is `null`; `title` is the url; click calls `openUrl`
       with it and does not navigate; a rejected `openUrl` shows the inline message;
     - nothing renders with no host (Tauri/browser gate, INST-S5), for a found agent, for a
       disabled agent and for a custom id.
     Use `initializeDesktopEnvironment({ platform: "macos", homeDir: "/Users/dev" })` and
     `resetDesktopEnvironmentForTests()` as `tab-manager.launch-agent-at-target.test.ts` does, and
     `resetAgentInstallForTests()` in `afterEach`.
2. **`feat(launcher): offer Install in the quick launch editor`**
   - [ ] `quick-agent-choices.ts`: add OPTIONAL `readonly offer?: InstallOffer` to
     `QuickAgentChoice` (absent = `none`), set from `installOfferFor(agent.id)`; `blocked` and
     `toggleable` unchanged. Optional on purpose: `agent-launch-page.test.tsx:195-196` builds
     `QuickAgentChoice` literals and the root `tsconfig.json` typechecks tests. Extend
     `quick-agent-choices.test.ts`: `offer` is `install` only for the missing enabled built-in,
     `none` for a custom agent, a disabled agent, before the probe and with no host.
   - [ ] `quick-agent-editor.tsx`: each `<li>` holds the existing `<label>` (checkbox, glyph,
     name, and the `blocked` text ONLY when the offer is absent or `none`), then, as a sibling of
     the label, `<AgentInstallControl>` when the offer is `install` or `get`. Mount effect:
     `useEffect(() => noteAgentListShown(), [])`.
   - [ ] `agent-launch-page.css`: only `.agent-launch-page__editor …` rules — the `<li>` lays
     the label and the control on one row; the disabled-dim rule (`input:disabled ~ *`) must not
     dim the control (it is outside the label, so check the selector still only reaches label
     children).
   - [ ] `quick-agent-editor.test.tsx` (new): the Install button is not a descendant of any
     `<label>`; clicking it does not toggle or call `onToggle`; the checkbox stays disabled; the
     `Not installed` text is absent when a control renders and present when the offer is `none`.
3. **`feat(settings): offer Install in Settings → Quick agents`**
   - [ ] `quick-agents-section.tsx`: for a choice with an offer, render the control where the
     `Not installed` description was (key column), not in the value slot — the value slot keeps
     its one switch. If `ToggleRow`/`ConfigRow` cannot take a node there, add ONE optional prop
     to `config-row.tsx` (e.g. `note?: ComponentChildren`, rendered in `cfg-row__key` instead of
     `desc`) without changing any existing caller's output, plus its rule in
     `07-config-rows.css` if needed.
   - [ ] List trigger: call `noteAgentListShown()` when `settingsOpen.value` is true — an effect
     keyed on `settingsOpen.value` (`src/chrome/events.ts`), because Settings stays mounted
     while closed.
   - [ ] Extend `quick-agents-section.test.tsx`: Install replaces `Not installed` for a missing
     built-in with a host registered; the switch stays disabled and pressing Install does not
     flip it; no host → today's `Not installed` desc; opening Settings while an install is
     pending calls the forced probe once.
4. **`feat(settings): offer Install on the Available to install rows`**
   - [ ] `launch-profile-editor.tsx` `AgentRow`: on the `.lp-agent` row itself (not only the
     collapsed details), render `<AgentInstallControl>` for an offer (INST-S1, INST-F1).
     Details paragraph (INST-S4): with an offer, drop `Install <Agent>, then refresh detection.`
     and keep `Launch settings can be prepared in advance.`; with `none`, today's text.
   - [ ] **Refresh** (INST-P2): `refresh` calls `probeAgentsNow()` (forced, full list) and keeps
     the `refreshing` guard around its promise. Replace the stale comment that says
     `ensureAgentsDetected` has no force flag.
   - [ ] List trigger keyed on `settingsOpen.value` as in task 3.
   - [ ] Header comment: the ↗ removal paragraph now says the `Get` link returns for a missing
     agent with no install command (spec decision 3); installed rows show no link.
   - [ ] `16-launch-profiles.css`: the control's placement in `.lp-agent` (keep the row's grid
     intact at the 480px gallery width — `launch-profiles-section.tsx` reviews 720/480).
   - [ ] Extend `launch-profile-editor.test.tsx` (and `.signals.test.tsx` only if its fixtures
     need the new store reset):
     - an `Available to install` row shows `Install` with the command as `title`, outside any
       `<label>`, and the details drop the first sentence;
     - a row with a `null` command shows `Get`; an installed row shows neither;
     - a disabled missing agent shows neither and keeps today's text;
     - no host → today's text everywhere;
     - Refresh forces a probe with `probeNames(customAgents)` even inside the 30 s window.
5. **`feat(launcher): re-probe when the launch cards show during an install`**
   - [ ] `agent-launch-cards.tsx`: add `useEffect(() => noteAgentListShown(), [])` — nothing
     else in the file. It covers the launch page and the Open board's cards
     (`board-agent-launcher.tsx`).
   - [ ] Test in `src/launcher/agent-launch-page.test.tsx` (it renders the cards): mounting
     the page with an install pending forces one probe; with nothing pending, none.
6. **`docs(user): explain installing an agent from Deck`**
   - [ ] `docs/user/agents.md`, in "Settings → Agents" and "Quick agents", in the product's
     voice, no implementation detail: a missing agent shows **Install** (hover shows the exact
     command; it opens a terminal named `Install <Agent>` in a new space — in your home folder
     when no folder is open — and runs the vendor's command there; answer its prompts there;
     Deck notices the agent when you come back to the window or open an agent list, or press
     **Refresh**); an agent Deck has no verified command for shows **Get**, which opens its
     website. Windows: an installer that adds a new folder to `PATH` is seen after Deck
     restarts. The "commands are refused if they contain pipes…" paragraph applies to commands
     you write. Links relative to the file, anchored to code that exists.
   - [ ] `bash ~/.claude/scripts/docs-anchors.sh` (run from the primary checkout path for this
     file if the worktree reports the known environmental `AGENTS.md:4 [../AGENTS.md]` miss).

### Gates (before merge)

```bash
npx vitest run src/launcher/agent-install-control.test.tsx src/launcher/quick-agent-editor.test.tsx \
  src/launcher/agent-launch-page.test.tsx src/settings/quick-agent-choices.test.ts \
  src/ui/settings/quick-agents-section.test.tsx src/ui/settings/launch-profile-editor.test.tsx \
  src/ui/settings/launch-profile-editor.signals.test.tsx src/ui/settings/sections/agents-section.test.tsx \
  src/open-board/
# plus src/ui/controls/config-row.test.tsx when config-row.tsx changed
npx oxlint --quiet <changed .ts/.tsx files>
npx prettier --check --ignore-unknown <changed files>
npx tsc -p tsconfig.json
npm test -- scripts/ src/styles/
```

Visual check (no Electron in this track): `npm run prototype:gallery -- --port <free port>`;
the Settings → Agents specimen (`launch-profiles-section.tsx`) must still render at 720px and
480px. It shows today's text (no host in the gallery). Screenshots, if any, go to the session
scratch dir. Adding a gallery specimen that registers a fake host is allowed but optional; it
must not touch `src/gallery/section-registry.ts`.

**Done:** six commits; gates passed; merged; handoff lists every surface and its test.

---

## Track E — App wiring (wave 2)

**Covers:** INST-R1 (new space, name, focus), INST-R1a (home folder), INST-R3 (focus side),
INST-R4 (message text). **Worktree:** `agent-install-wiring`, branch `feat/agent-install-wiring`,
created from `main` after A and C merged. **Depends on:** A, C.

### Tasks

1. **`feat(launcher): open install panes through the tab manager`**
   - [ ] `src/launcher/agent-install-host.ts` per the contract:
     - `installTarget(activeWorkspace, homeDir, capture)` as specified.
     - `open(agentId, command)`:
       1. `target = installTarget(manager.activeWorkspacePath(), homeDir(), (p) =>
          manager.captureAgentLaunchTarget(p, checkoutRoots()))`; `null` → `failed` with the
          install message.
       2. `result = await manager.launchAgentAtTarget(target, agentId, () => true,
          checkoutRoots, { kind: "install", command })`.
       3. `spawned` → rename the receipt's tab (index from `tabViews.value` by `tabKey`,
          `src/terminal/tabs-store.ts`) to `` `Install ${label}` `` (label from
          `BUILTIN_AGENTS`, fallback the id); then `revealStage()`; then
          `nextFrame(() => manager.focusAgentLaunch(receipt))`.
       4. `failed` → `console.error` the original message; return
          `{ kind: "failed", message: "Couldn't open a terminal for the install. Try again." }`.
       5. A thrown error → same as 4. `cancelled` passes through.
     - `focus(receipt)`: `revealStage()` then `nextFrame(() => manager.focusAgentLaunch(receipt))`.
   - [ ] `agent-install-host.test.ts` with a fake manager:
     - workspace open → `new-space` target in the active workspace; the override is
       `{ kind: "install", command }`; space renamed `Install Amp`; `revealStage` runs, then
       focus on the next frame (INST-R1);
     - no tab → `first-pane` target for `homeDir` (INST-R1a); home already has a tab and is not
       active → `new-space` in home; `homeDir` `""` and no workspace → `failed`, no launch;
     - `failed` → install wording returned, original logged, `revealStage` NOT called (the
       error stays next to the button, INST-R4);
     - `focus` reveals and focuses the given receipt.
2. **`feat(app): register the install host on Electron`**
   - [ ] `src/ui/app.tsx`, boot-once TabManager effect only: right after
     `tabsRef.current = manager;`
     `const unregisterInstallHost = agentLaunchPageAvailable ? registerAgentInstallHost(createAgentInstallHost({...})) : () => {};`
     and call `unregisterInstallHost()` in that effect's existing cleanup. `checkoutRoots` is
     the same expression `openAgentLaunchPage` uses (`repositoryScans` worktree paths);
     `homeDir: () => getDesktopEnvironment().homeDir`; `revealStage` sets `settingsOpen.value =
     false`, calls `agentLaunchPage.close()`, sets `boardOpen.value = false`;
     `nextFrame: requestAnimationFrame`. No other line of `app.tsx` changes; no reformatting.
   - [ ] Run `src/ui/app.test.tsx` (it is beside the changed file) and fix only what this change
     broke.

### Gates (before merge)

```bash
npx vitest run src/launcher/agent-install-host.test.ts src/launcher/agent-install-store.test.ts \
  src/ui/app.test.tsx
npx oxlint --quiet <changed .ts/.tsx files>
npx prettier --check --ignore-unknown <changed files>
npx tsc -p tsconfig.json
npm test -- scripts/ src/styles/
```

**Done:** two commits; `git diff main -- src/ui/app.tsx` shows only the registration and its
cleanup; gates passed; merged. The E2E belongs to Track F.

---

## Track F — Integration and E2E gate (wave 3)

**Starts when** A–E are merged on local `main` and their worktrees are removed. One session.
**Worktree:** `git -C <primary> worktree add --detach ../../spacevibe-deck-worktrees/agent-install-e2e main`,
then `npm install` inside it. No commits in this worktree. Remove it at the end.
**Locks:** take `mkdir /tmp/deck-electron.lock` (write `agent-install-e2e <ISO time>` into
`/tmp/deck-electron.lock/owner`) before any Electron run; release it after. If it exists, wait
or stop with a handoff; never delete another session's lock. Check no Deck is running from this
plan's scratch: `pgrep -fl "<scratch userData path>"`.

### F1. Full gates on the merged tree (no seam)

```bash
npm test                      # full suite
npm run build                 # tsc + renderer bundle
npm run electron:build        # main/preload typecheck + bundle
npm run lint
npm run generate:menu:check
bash ~/.claude/scripts/docs-anchors.sh   # environmental AGENTS.md:4 miss in a worktree is known
```

Known flakes — attribute, never fix: rerun the failing file alone and on the parent commit
(`git stash` is forbidden; use a second detached worktree if a pristine comparison is needed):
`scripts/` timing tests under load, `search-bar` timeout, `prompt-popover` "Errors 1" teardown,
`codex-integration` EPIPE (0 failed tests, uncaught error), `updater-smoke`,
`verify-electron-monaco-smoke-package` "kill EPERM". A failure in a file this feature changed is
NOT a flake: stop and report.

### F2. Scratch setup (all under the session scratch dir `$S`, never the repo)

- `$S/userdata/` — empty; `$S/shots/` — screenshots; `$S/bin/` — stub binaries (empty at start);
  `$S/ws/` — a scratch workspace folder (`git init` it); `$S/zdot/.zshrc`:
  ```zsh
  export PATH="$S/bin:$PATH"          # write the absolute path, not "$S"
  if [[ -n $ZSH_EXECUTION_STRING && $ZSH_EXECUTION_STRING == *"command -v"* ]]; then
    print -r -- "$EPOCHREALTIME $ZSH_EXECUTION_STRING" >> "$S/probe.log"
  fi
  PROMPT='e2e%# '
  ```
  This is sourced by the discovery probe (`zsh -ilc`) and by every pane shell, because both
  inherit `process.env` (`ZDOTDIR`). The owner's rc files and PATH are never read or edited.
- `$S/fake-install.sh` (the harmless install command; `{id}` is the agent id):
  ```sh
  #!/bin/sh
  id="$1"; : > "$S/ran-$id"; echo "DECK_E2E_INSTALL $id"
  i=0; while [ ! -e "$S/release-$id" ] && [ $i -lt 600 ]; do sleep 0.2; i=$((i+1)); done
  [ -e "$S/release-$id" ] || exit 1
  printf '#!/bin/sh\necho stub\n' > "$S/bin/$id"; chmod +x "$S/bin/$id"; echo "DECK_E2E_DONE $id"
  ```
  (absolute paths written in, not `$S`). It writes only inside `$S`. It waits on a release file
  so INST-R3 can be checked before the row flips.
- Build WITH the seam, after F1 passed:
  `VITE_DECK_E2E_INSTALL_COMMAND="sh $S/fake-install.sh {id}" npm run build && npm run electron:build`.
  Confirm the seam is in the bundle: `grep -l "fake-install.sh" dist/assets/*.js` prints a file.
  Every install command the app offers is now the fake one; agents with no command still show
  `Get`. **Never press Install on a build without the seam.** This `dist/` is never packaged or
  shipped; the worktree that holds it is deleted in F4.
- **statusLine backup (before the first launch):** copy `~/.claude/settings.json` to
  `$S/claude-settings.before.json` and
  `~/Library/Application Support/SpaceVibe/agent-limits/statusline-owner.json` to
  `$S/statusline-owner.before.json` (both `chmod 600`). Record the `statusLine` value.
- Wrapper `$S/wrapper.cjs`: `const { app } = require("electron"); app.setPath("userData", "<abs $S/userdata>"); require("<abs worktree>/dist-electron/electron/main.cjs");`
- Launch from a scratch Node script with `playwright-core` (`require` it by absolute path from
  the worktree's `node_modules`):
  `_electron.launch({ executablePath: "<worktree>/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron", args: ["<abs $S/wrapper.cjs>"], env: { ...process.env, SHELL: "/bin/zsh", ZDOTDIR: "<abs $S/zdot>", PATH: "/usr/bin:/bin:/usr/sbin:/sbin" } })`,
  then `app.firstWindow()`. Do NOT use Playwright MCP or `npm run dev` (they prove nothing about
  IPC, PTYs or persistence).
- **Never launch `claude`** and never press a launch card of a real agent: Claude resumes real
  sessions. Pick the agents to install from the rows that show `Install` at start (prefer `amp`
  and `kimi`).
- `app.close()` hangs on this app: end with `app.process().kill("SIGKILL")`, then confirm
  `pgrep -fl "<abs $S/userdata>"` prints nothing.

### F3. Flows to walk (report each with its observed result)

1. **Custom agent for the full-list proof.** Settings → Agents → Agent identities: add an agent
   named `E2E Marker` with command `e2e-probe-marker`. Wait until `probe.log` shows a line with
   `e2e-probe-marker`.
2. **No workspace → home folder (INST-R1a).** With no tab open: Settings → Agents. A missing
   agent X shows `Install` on the `Available to install` row; its `title` is
   `sh $S/fake-install.sh X`; the details drop `Install X, then refresh detection.`. Press it.
   Expect: Settings closes; one tab exists whose workspace is the home folder, named
   `Install <X label>`; its pane is focused (`document.activeElement` inside that pane); the rail
   shows the home folder; `$S/ran-X` exists within 10 s. Screenshot.
3. **Journal (INST-N2).** Wait 3 s; read `$S/userdata/session.json`: the install pane's
   `launchCommand` is `null` and the string `fake-install.sh` appears nowhere in the file.
4. **Dedup (INST-R3).** Before releasing X, open Settings → Agents again: X still shows
   `Install` (the forced probe ran — a new `probe.log` line — and did not find it). Press it.
   Expect: no new pane (pane count unchanged), the existing install pane focused, Settings
   closed.
5. **Focus re-probe (INST-P1).** `touch $S/release-X`; wait for `$S/bin/X`. Note `probe.log`'s
   line count. Make the window lose and regain focus: first try
   `app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.blur(); w.focus(); })`;
   if no new line appears within 5 s, dispatch `window.dispatchEvent(new Event("focus"))` in the
   page and say in the report which one produced the probe. Expect one new line whose
   `command -v` list holds every active built-in AND `e2e-probe-marker`. Then open Settings →
   Agents: X is under `Installed` (no restart, no Refresh); Settings → Quick agents: X's switch
   is enabled. Screenshot.
6. **Workspace open → new space (INST-R1).** Open `$S/ws` (stub the native dialog in main if the
   flow needs it: `app.evaluate(({ dialog }) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: ["<abs $S/ws>"] }); })`).
   Open the launch page (`New agent` / ⌘T) → `Add agent` → the `Show in quick launch` editor:
   missing agent Y shows `Install` beside, not inside, its label; pressing it does not toggle the
   checkbox. Expect: the launch page closes; a new space in `$S/ws` named `Install <Y label>`,
   focused; `$S/ran-Y` exists. Screenshot.
7. **List re-probe (INST-P1).** `touch $S/release-Y`; wait for `$S/bin/Y`; do NOT change window
   focus. Open the launch page: a new `probe.log` line within 5 s; open the editor: Y's checkbox
   is enabled.
8. **Refresh (INST-P2).** In Settings → Agents press Refresh twice within 30 s: each press adds
   a `probe.log` line with the full list.
9. **Get (INST-F1)**, only if some agent has a `null` macOS command: its row shows `Get` with the
   url as `title`. Stub `shell.openExternal` in main
   (`app.evaluate(({ shell }) => { shell.openExternal = async (u) => { globalThis.__opened = u; }; })`),
   click `Get`, read `globalThis.__opened` back with `app.evaluate`. If every agent has a macOS
   command, report "covered by unit tests only".
10. **No telemetry key (INST-N1)** — unit-tested in Track C; not observable here. Say so.

Screenshots go to `$S/shots/`, never the repo; describe them in the handoff.

### F4. Teardown

- Kill Electron (SIGKILL) and confirm nothing from `$S/userdata` is running.
- **Restore the statusLine.** Read the current `~/.claude/settings.json` and the current
  manifest. If the current `statusLine.command` equals the current manifest's
  `installedCommand` (the scratch run wrapped it), write back the backed-up `statusLine` object
  into `~/.claude/settings.json` with a small Node or `python3 -I` script in `$S` that changes ONLY
  that key (preserve every other key and the file mode), and copy
  `$S/statusline-owner.before.json` back over the manifest. If the current command differs from
  both the scratch `installedCommand` and the backup (the owner edited it meanwhile), change
  nothing and report it. Verify: the `statusLine` value now equals the backup's.
- Release `/tmp/deck-electron.lock`; `git worktree remove` the E2E worktree.

### F5. CHANGELOG and close

- On the primary checkout, `main`: add ONE bullet under `## Unreleased`, after the existing
  bullets, user-facing, e.g. **Install a missing agent from Deck.** — Install on the rows of a
  missing agent opens a terminal and runs the vendor's command there; Deck notices the agent
  when you come back; agents without a known command get a Get link. Electron only. Link one
  source file relatively. Commit with
  `git -C <primary> commit -m "docs(changelog): note installing agents from Deck" -m "Claude-Session: https://claude.ai/code/session_01BusdDYt1dFiPmXrfK8SCRg" -- CHANGELOG.md`.
- Set the spec's Status only if the owner asks (the spec is committed; this plan does not edit it).
- Fill in the handoff. No push.

---

## Merge queue

One merge at a time, from the primary checkout, by the track's own session (or the lead):

1. Take the lock: `mkdir /tmp/deck-agent-install-merge.lock` and write
   `<track> <ISO time>` into `owner`. If it exists, wait; never delete someone else's.
2. In the worktree: `git rebase main` (local `main`, not `origin/main`). Resolve conflicts only
   inside your own write set or touch point, keeping the other side's behaviour. Anything else
   is a hard stop.
3. Re-run the track's gates on the rebased tree.
4. `git -C /Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck merge --ff-only <branch>`.
   It refuses if an incoming commit touches a file that is dirty in the primary checkout; that
   means you edited a forbidden file — hard stop.
5. `git -C <primary> worktree remove ../../spacevibe-deck-worktrees/<slug>` and
   `git -C <primary> branch -d <branch>`.
6. `rmdir` the lock. Fill in the handoff row.

Order: **A** first (B, D and E import it). **C** whenever green (independent). **B** after A
(rebase, `tsc`). **D** after A. **E** after A and C. **F** last. Within those constraints, first
come, first served.

No push to `origin`, no tag, no release, no version bump. `CHANGELOG.md` is written only in F5.

---

## Operating contract

**Authorization.** The owner approved this spec's implementation on 2026-10-10, including the R4
command override on `launchAgentAtTarget` named in the spec. This plan is the authorization for
the tasks it lists: run them and their gates without asking again.

**Decide alone, then record one line with the reason in your handoff row:** names of private
helpers and test cases; CSS structure inside the existing tokens and scales; test shape; commit
order inside a task; exact inline wording of the `Couldn't open the link` message.

**Hard stops — commit what is green on your branch, write the blocker plus two or three options
with a recommendation in your handoff row, and end the session (do not wait mid-task):**
1. A change outside your write set and touch points, or a touch point beyond the named part.
2. Any file on the "never edited" list in [Waves and tracks](#waves-and-tracks): another
   session's dirty files (`docs/DESIGN-LANGUAGE.md`, `docs/user/getting-started.md`,
   `src/files/ui/explorer-tab.tsx`, `src/gallery/section-registry.ts`, `src/main.tsx`,
   `src/styles/02-shell.css`, `src/styles/14-dock.css`, untracked `src/gallery/sections/dev-servers-*`,
   `docs/specs/2026-10-05-terminal-performance.md`), `electron/**`, `src-tauri/**`, dependency,
   bundle, signing, updater or version config.
3. Another AGENTS.md fork: PTY ownership, process classification, the window coordinator, pane
   layout, close/quit coordination, a DL invariant (§1–4, §7, §20, §21), IPC payload shape (R6),
   Electron/Tauri cutover scope, a sibling repo. The only R4 change allowed is Track C's.
4. An interface contract above would have to change.
5. A red gate your change caused that you cannot fix inside your write set. A red gate from
   another session or track is attributed (rerun alone, compare with the parent commit), not fixed.
6. At start: a track you depend on is not merged on local `main`, or the worktree cannot be
   created, or `git status` in your worktree shows changes you did not make.
7. Track D only: launch-actions package C has started (see Track D).
8. Running a real vendor installer, launching `claude`, or pressing Install on a build without
   the E2E seam — never; if a flow seems to need it, stop.

**Where you work.**
- Create your worktree from the primary checkout:
  `git -C /Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck worktree add ../../spacevibe-deck-worktrees/<slug> -b <branch> main`,
  then `npm install` inside it. Work only there, with absolute paths.
- Never edit the primary checkout except: this plan file (your handoff row), and, in F5,
  `CHANGELOG.md`. Never `git stash`, `reset`, `clean`, `checkout -- .`, `add -A`, `commit -a`.
- Never touch the seven worktrees from other sessions or their branches.
- One Electron at a time across every checkout (`/tmp/deck-electron.lock`). Tracks A–E run no
  Electron at all.

**Commits.**
- Conventional commits with a scope (`feat(agents)`, `feat(launcher)`, `feat(terminal)`,
  `feat(settings)`, `feat(app)`, `test(…)`, `docs(…)`), English only (R1), one commit per task.
- Add new files with `git add -- <new paths>`, then commit with `git commit -m … -- <paths>`.
  Never commit by staging the whole tree.
- Every commit message ends with the line
  `Claude-Session: https://claude.ai/code/session_01BusdDYt1dFiPmXrfK8SCRg`.

**Traps.**
- **Use the Edit tool for code edits**, not `sed`/`python` rewrites (they corrupted files here
  before). `sed` only for a bulk rename, followed by `tsc`.
- **`agent-detection-store.ts` holds one literal NUL byte** (line 81); plain `grep` prints
  nothing for it. See Track A task 3.
- **`useSignalEffect` runs on an animation frame**, not a microtask: a test that changes a
  signal and expects the effect waits a frame (`await new Promise(requestAnimationFrame)` under
  jsdom, or advance fake timers by ~16 ms), not just `await Promise.resolve()`.
- **preact/compat rewrites `onBlur` to `focusout`**: a synthetic `blur` event reaches no
  handler; use `element.focus()` / `element.blur()` in tests.
- **`src/styles.css` has no global `box-sizing` reset**: a percentage width beside padding
  overflows; form controls get `border-box` from the user agent, plain elements do not.
- **Settings stays mounted while closed**; key "shown" on `settingsOpen`, not on mount.
- **`src/lib/agents/` imports nothing outside itself** (main process and landing build).
- **The E2E seam lives only in `agent-install-store.ts`**; `import.meta.env` would break the
  CJS main build if it reached `src/lib/agents/`.
- **Vitest does not typecheck.** Run `npx tsc -p tsconfig.json` (and the electron config where
  listed) before you call a track green.
- **Policy suites read the working tree** (`npm test -- scripts/ src/styles/`); run them in your
  worktree, which holds only your changes.

**Reporting.** Each gate is reported as passed, failed or unrun, with its last output lines. A
change reported without the full suite, `npm run build` or `electron:build` says so (those run
in Track F).

---

## Risks

- **PAGE6 deletes the editor surface** (discrepancy 4). Owner decision when package C is
  planned: keep the `Show in quick launch` editor (with Install), or move Install elsewhere.
  Until then, Track D and package C must not run at the same time.
- **Windows re-probe after a PATH change** (discrepancy 2) — documented limitation; a fix edits
  `electron/agents.ts` and needs an owner decision.
- **Vendor commands drift.** Each carries its source and date; a wrong command is typed into a
  live shell. Re-check on the release train; running real installers stays a manual,
  owner-requested check.
- **An installer that runs the agent's own binary** may be classified as the agent for a moment
  (INST-N3, accepted). If the journal is captured in that moment, restore may type the agent's
  resume command in that pane (the classified `agent` drives restore). Accepted with N3; noted
  so nobody files it as a regression.
- **`fix/comprehensive-review-remediation`** (another session) edits other hunks of
  `tab-manager.ts` and `app.tsx`; rebase before merge (merge queue step 2).
- **DL §5 (Config row) is a pattern**; Track D places the Install control in the key column of
  Settings → Quick agents. If the owner wants the DL text to name it, that is an edit to
  `docs/DESIGN-LANGUAGE.md`, which another session holds now — do it after that file is free.
- **E2E focus simulation** may need the synthetic `focus` event; F3 step 5 reports which one ran.

---

## Handoff

Each track fills in its own row (status: Not started / In progress / Blocked / Merged), then adds
dated notes below the table: decided-alone items, blockers with options, attributed flakes.

| Track | Status | Branch / worktree | Commits (on `main`) | Verification observed |
| --- | --- | --- | --- | --- |
| A. Core | Merged 2026-10-10 (worktree and branch removed) | `feat/agent-install-core` / `agent-install-core` | `f3fa7096`, `404e87b8`, `68d647e0`, `80a5b4af` | vitest (agent-install, detection store, install store, `src/lib/agents/`): 4 files, 45 tests passed, re-run after rebase on `e2dea8f7`; oxlint, prettier, `tsc -p tsconfig.json`, `tsc -p tsconfig.electron.json --noEmit` clean; `scripts/` + `src/styles/`: 22 files, 300 tests passed; NUL count in `agent-detection-store.ts` = 1 (kept) |
| B. Data | Merged 2026-10-10 (worktree and branch removed; merge lock released) | `feat/agent-install-data` / `agent-install-data` | `f5ef96db`, `bdac290e` | after rebase on `59ef2b96`: vitest `src/lib/agents/` + `agent-install.test.ts`: 3 files, 88 tests passed; oxlint, prettier clean; `tsc -p tsconfig.json` and `tsc -p tsconfig.electron.json --noEmit` clean; `scripts/` + `src/styles/`: 22 files, 300 tests passed |
| C. Launch override | Merged 2026-10-10 (worktree and branch removed) | `feat/agent-install-launch` / `agent-install-launch` | `c632267b`, `b48b669e`, `e2dea8f7` | vitest `src/terminal/tab-manager` + target: 24 files, 365 tests passed; oxlint, prettier, `tsc -p tsconfig.json` clean; `scripts/` + `src/styles/`: 22 files, 300 tests passed; `tab-manager.ts` hunks vs `edc68f1e`: `@@ -5,6 +5,7 @@` (type import), `@@ -1516,18 +1517,25 @@`, `@@ -1546,13 +1554,24 @@`, `@@ -1561,7 +1580,7 @@` (last three inside `launchAgentAtTarget`) |
| D. Surfaces | Merged 2026-10-10 (worktree and branch removed) | `feat/agent-install-ui` / `agent-install-ui` | `d2c95bfa`, `335f149d`, `97348e2c`, `b277cb39`, `5d7f9229`, `75154906`, `c48efc5e` | rebased on `bdac290e`: `tsc -p tsconfig.json` clean; vitest `src/launcher/`, `quick-agent-choices`, `src/ui/settings/`, `src/open-board/`, `config-row`, `app.test.tsx`, `src/lib/agents/`, `agent-install.test.ts`: 46 files, 645 tests passed; `scripts/` + `src/styles/`: 22 files, 300 tests passed; oxlint and prettier clean; `docs-anchors.sh`: only the known `AGENTS.md:4` worktree miss |
| E. App wiring | Merged 2026-10-10 (worktree and branch removed) | `feat/agent-install-wiring` / `agent-install-wiring` | `1dde3011`, `59ef2b96` | vitest host + store + `app.test.tsx`: 3 files, 103 tests passed; oxlint, prettier, `tsc -p tsconfig.json` clean; `scripts/` + `src/styles/`: 22 files, 300 tests passed; `git diff main -- src/ui/app.tsx` before merge: two import lines, the registration block, `unregisterInstallHost();` in the cleanup |
| F. Integration + E2E | Done 2026-10-10 (worktree removed, lock released) | detached `c48efc5e` / `agent-install-e2e` | CHANGELOG `7e281c7e` | F1 all green on `c48efc5e`: `npm test` 453 files passed + 1 skipped, 6513 tests passed; `npm run build`, `electron:build`, `lint` (warnings only), `generate:menu:check` exit 0; `docs-anchors.sh` only the known `AGENTS.md:4` miss. F3 flows 1-8 passed on the seam build (macOS, Electron); 9 and 10 unit-test only. See notes. |

### Notes

- 2026-10-10 (planner): plan written at `main` `c356e864`. No code. Wave 1 (A, B, C) can start.
- 2026-10-10 (Track C): merged ff-only on `edc68f1e` (main had not moved). Decided alone: (1) the one
  `tab-manager.ts` line outside the function is the `type LaunchCommandOverride` import; (2) the
  install arm is an inline async IIFE (arms synchronously, like `armLaunch` without signals) so
  the diff stays inside the function; (3) the "pane moved or closed" chrome message says
  "install" for an install and is byte-identical for an agent launch; (4) the failure texts of
  the shared catch and the write-failure chrome message (`Could not start the agent…`, in the
  launcher's `onWriteFailure`, outside this track) stay agent-worded on an install — Track E maps
  the former to its INST-R4 text; the latter is a chrome toast and was left alone. Gate
  `docs-anchors.sh` reported only the known `AGENTS.md:4 [../AGENTS.md]` worktree miss. Full
  suite, `npm run build` and `electron:build` unrun (Track F).
- 2026-10-10 (Track A): merged ff-only after rebasing on `e2dea8f7` (Track C landed first). Decided
  alone: (1) NUL byte kept (count 1 before and after); (2) a forced call with no probe in flight
  starts one at once, with a probe of another key in flight it also starts at once, and only a
  same-key probe in flight gets the shared follow-up; (3) store tests mock `../lib/agent-catalog`
  `BUILTIN_AGENTS` with two fixtures because Track B's data is not on `main` yet; (4) the store
  tracks pending with a plain `Set` plus a sync `effect` on `detectedAgents` that detaches the
  focus listener when the set empties; (5) `agentInstallOpening`/`agentInstallErrors` are
  read-only views of internal signals replaced (never mutated) on every change; (6) the header
  rule list of the detection store went from "Three" to "Four" rules. Full suite, `npm run
  build`, `electron:build` unrun (Track F).
- 2026-10-10 (Track E): merged ff-only on `80a5b4af` (main had not moved). Decided alone: (1) `nextFrame` in
  `app.tsx` is `(run) => void requestAnimationFrame(run)`, not the bare function, because calling a
  detached `requestAnimationFrame` as `deps.nextFrame(...)` makes `this` the deps object and the
  browser throws `Illegal invocation`; (2) `app.tsx` also gained the two import lines the
  registration needs; (3) `open` catches any throw (including from `renameTab`/reveal) and maps it
  to the INST-R4 text, logging the original with `console.error`; (4) a target with a `null`
  capture, or no workspace and no home folder, is a `failed` before any launch; (5) a `split`
  capture of the active workspace becomes `new-space` there, `first-pane` is kept as captured.
  `app.test.tsx` does not mount `App`, so it needed no change and does not exercise the
  registration; Track F covers it. Full suite, `npm run build`, `electron:build` unrun (Track F).
- 2026-10-10 (Track D): six task commits plus one CSS fix, rebased on `59ef2b96`, gates green, merge pending
  the lock above (asked the lead; will not delete another session's lock). Decided alone: (1) `Get` is an
  `<a class="cfg-btn">` so it wears the same pill skin as `Install`; (2) one extra file-local hook,
  `useNoteAgentListWhileSettingsOpen`, lives in `agent-install-control.tsx` and serves both Settings
  surfaces; (3) the control renders `[data-agent-install="<id>"][data-agent-install-kind="install|get"]`,
  and the key-column note is a new optional `note` prop on `ConfigRow`/`ToggleRow` (rule in
  `07-config-rows.css`); (4) on a row the control caps at 50% width and right-aligns so a failure message
  wraps under the button (`16-launch-profiles.css`); (5) tests mock `agent-catalog` so `amp` has a command and
  every other agent has `null`, because Track B's data was not on `main`; (6) the link failure text is
  `Couldn't open the link`. Visual check: gallery Settings → Agents at 720px and 480px with a runtime-registered
  fake host, plus the editor and Quick agents section mounted from the dev server; screenshots in scratch.
  Full suite, `npm run build`, `electron:build`, E2E unrun (Track F).
- 2026-10-10 (Track B): merged ff-only on `59ef2b96` after A, C and E (tsc ran against the real
  types). Commands read off vendor pages with `curl -sL` into a scratch dir (never executed) and
  cross-checked by WebFetch; every installer URL answers 200. Source URLs are in each agent file.
  Windows `null`: `amp` (page says Windows via WSL; Windows tab not in the served HTML), `vibe`
  (README is two steps: install uv, then `uv tool install mistral-vibe`). Other notes:
  (1) `agy` page is client-rendered; two rendering fetches agreed, raw HTML has no command;
  (2) `grok` read from `github.com/xai-org/grok-build` README because `x.ai/cli` answers 403;
  (3) `kimi` from the `MoonshotAI/kimi-code` README (the old `kimi-cli` repo is archived);
  (4) Windows `opencode`, `copilot` use npm (Deck's order: script, npm, other); Copilot's WinGet
  and OpenCode's Scoop/Chocolatey are documented alternatives, and npm needs Node on the user's
  machine; (5) `gemini` has no script, npm on both OS; (6) the Codex Windows command wraps
  `irm | iex` in `powershell -ExecutionPolicy ByPass -c "…"` exactly as the README prints it.
- 2026-10-10 (Track F): E2E run on a seam build, scratch userData and ZDOTDIR under `/tmp/deck-agent-install-e2e/`.
  Flows: (1) custom `E2E Marker` added, next full-list probe held `command -v e2e-probe-marker`; the custom row
  shows `Not installed` with no control. (2) No workspace: Install on Amp closed Settings, opened `Install Amp` in
  the home folder (`/Users/kyantran`), xterm focused, `ran-amp` created, details dropped the `Install Amp, then
  refresh detection.` sentence. (3) `session.json`: pane `launchCommand` and `agent` null, `fake-install` absent.
  (4) Reopened Settings (probe lines +2 on open, row still Install), pressed again: still 1 pane and 1 rail tab,
  xterm focused, Settings closed. (5) `release-amp`, then a **synthetic** `window.dispatchEvent(new Event("focus"))`
  produced exactly one probe line (all 12 built-ins + `e2e-probe-marker`); native `BrowserWindow.blur()/focus()` did
  not (the window never became OS-focused, `isFocused()` false, so no DOM focus event). Amp then sat under Installed
  and its Quick agents switch was enabled; Kimi's stayed disabled. (6) Pressed Install in the launch editor: beside
  not inside the label, checkbox untouched. With `ws` active the pane opened as a new space `Install Grok Build` in
  `ws`; launch page closed; xterm focused. (7) After `release-grok`, opening the launch page added probe lines and
  Grok's checkbox became enabled, with no focus change. (8) Refresh pressed twice: one full-list probe line each.
  (9) No `Get`: every active agent has a macOS command, covered by unit tests only. (10) N1 is unit-tested.
  Observation, not fixed: pressing Install in the launch page editor for folder `ws` while the active tab belonged
  to the home folder put the pane in the home folder (`Install Kimi Code` in `/Users/kyantran`), not in the page's
  folder. That matches INST-R1 ("active workspace") but a user may expect the page's folder; owner call.
  Harness notes: the plan's `.zshrc` leaves `$EPOCHREALTIME` empty (needs `zmodload zsh/datetime`), so `probe.log`
  has no timestamps; the worktree's `npm install` did not fetch the Electron binary, `node node_modules/electron/install.js`
  did. statusLine: before and after identical (the owner's Deck Dev wrapper was already installed; this run did not
  rewrite it; manifest and `claude-statusline.cjs` byte-identical, nothing restored). Screenshots in
  `/tmp/deck-agent-install-e2e/shots/`. Spec Status left alone.
- 2026-10-10 (lead): checked the evidence.
  - Spot-checked four install commands against the vendor sources: claude, kimi, grok and vibe
    on macOS all match verbatim.
  - Viewed the E2E screenshots: 01, 02 and 04.
  - Killed an orphaned `driver.cjs` (pid 72831, ppid 1) that Track F left alive. It had no
    Electron child.
- 2026-10-10 (lead): items open for the owner. None of them blocks the merged work.
  1. **Eye review** of the three surfaces. This is the frontend gate.
  2. **Push or release timing.** Local `main` is 28 commits ahead of `origin/main`.
  3. **Windows PATH re-probe limitation** (spec discrepancy 2). Fixing it would edit
     `electron/agents.ts`.
  4. **Install from the launch page editor** opens in the *active* workspace, not the page's
     selected folder (Track F observation). This matches INST-R1's wording, but it may surprise
     a user.
  5. **Pending installs keep probing.** A pending install whose pane was closed without
     installing triggers a login-shell probe on every window focus until the window closes. That
     matches INST-P1; a possible refinement would end pending when the install pane closes.
  6. **Windows commands for opencode and copilot** use `npm` (Node required). Scoop/Chocolatey or
     WinGet are the documented alternatives.
  7. **Launch-actions PAGE6** would delete the `Show in quick launch` editor (discrepancy 4).
- 2026-10-10 (lead): follow-up after the owner tried a real Grok Build install. An install
  started from Deck now pins the found agent to the saved quick agents (spec decision 5,
  INST-P3). Commits on `main`: `041be215` (code and tests), `87e2551b` (spec and user docs, plus
  the stale "up to five" wording in Quick agents), and a CHANGELOG commit.
  - Gates: store 18/18; `src/launcher/` + `quick-agent-choices` 161/161; `scripts/` +
    `src/styles/` 300/300; `tsc`, oxlint and prettier clean.
  - E2E (Sonnet, seam build): saved picks `["opencode"]` become `["opencode","amp"]` after the
    install; another probe leaves `amp` there once; with `null` picks the setting stays `null`
    and the card still shows. statusLine and manifest are byte-identical to the backup.
- 2026-10-11 (lead): three read-only review subagents (TypeScript, UI, security) ran over the
  merged feature; the lead spot-checked the findings it relayed.
  - **Fixed — MEDIUM:** Settings > Agents mounted two lists that each called
    `useNoteAgentListWhileSettingsOpen`, so opening Settings during a pending install forced two
    login-shell probes. The hook now runs once in `AgentsSection` (`bff11703`). The regression
    test mounts the whole section and failed with 2 calls before the fix.
  - **Open — LOW, not fixed; the owner asked for the MEDIUM only (2026-10-11):**
    - UI: an error overlaps the agent name in the narrow quick-launch editor cells. Install
      renders at 13px beside Get at 11px in that editor. A failed Install drops keyboard focus to
      `body`, because the button is `disabled` rather than `aria-disabled`. One failure renders
      two `role="alert"`.
    - Logic: install panes never leave `pageLaunchOwners`. Write-failure and Windows-timeout
      messages for install panes are worded for agents. Cross-window INST-R3 dedup is per
      window; document it as an accepted limitation.
    - Security hardening:
      - `install-commands.test.ts` should allowlist https hosts and npm packages and ban
        `-k`/`--insecure`.
      - The launch override guard should reject control characters.
      - The E2E seam should fail a production build when it is set.
    - Tests:
      - The "does not pin … without an install from Deck" store test never spawns.
      - The launch-profile-editor "puts Install on the … row" test runs the failure branch.
  - Out of scope, report only: `docs.factory.ai` redirects to `docs.factory.com`; recheck it
    before release.
- 2026-10-11 (lead): the owner said push. The 24 install commits, from `c356e864` through the
  fix, were cherry-picked onto `origin/main` in a detached worktree; the 8 diff-column commits
  on local `main` were left out. Pushed as `d71b8d5b..62d99b0f`.
  - Composed tree: `tsc` clean. The touched areas plus `scripts/` ran 4051/4053. The two
    failures are the Tauri IPC contract test, which `npm test` excludes, and a packaging smoke
    test that passes alone.
  - Pre-push hook: the first try failed with one timing test, then went green on retry
    (611/611).
  - Local `main` keeps the original SHAs as twins. Not released.
