# Unattended PR pipeline (nightly routine + PR screenshots)

Record: Active task plan — approved 2026-10-16 in conversation (owner: "Đồng ý kế hoạch đã sửa,
được push nhánh thử để chạy workflow_dispatch, routine được viết CHANGELOG trong PR").
Started: 2026-10-16
Base revision: `origin/main` `3c8d70d6`. Local `main` (`efa60a72`) has diverged from `origin/main`
(159 ahead / 93 behind at start); this work branches from `origin/main` because the cloud routine
and CI see GitHub, not this checkout.
Branch / worktree: `chore/unattended-pr-pipeline` at
`/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/unattended-pr-pipeline`.
Spec: none; requirements are the conversation scope below.

## Scope

Goal: code gets written and reviewed while the owner is away. A nightly Claude Code cloud routine
implements one owner-approved issue and opens a PR; CI comments screenshots on the PR so the
owner can review and merge from a phone.

Included (wave 1):

1. One-shot cloud probe: can the routine environment run `npm ci`, `npm test`, `npm run build`,
   `electron:build` and screenshot Electron under Xvfb.
2. `pr-shots.yml`: screenshot job on PRs, PNGs on the `pr-assets` branch, one PR comment.
3. Agent task issue form, `claude-ready` label, "Unattended routine" section in `AGENTS.md`.
4. Nightly routine, 01:00 Asia/Saigon, one issue per run.

Dropped after inspecting the repo: new CI (exists in `ci.yml`), `release-please` (conflicts with
`release:cut` + `electron-release.yml`), web preview deploys (the app is Electron; Vercel builds
only `marketing/`).

Later waves, not started: fail UI PRs without screenshots, a second routine that reviews and fixes
red PRs, conditional auto-merge after 1–2 weeks of measuring how many routine PRs merge unedited.

Decisions:

- Routine PRs carry their own `CHANGELOG.md` `## Unreleased` entry (exception to "write it on
  `main` at merge time"), so the owner can merge from a phone.
- The routine acts only on `claude-ready` issues labelled by `mxrsv`; the issue form never adds
  that label (public repo, prompt-injection risk). The rule lives in both the routine prompt and
  `AGENTS.md`.
- `pr-shots.yml` splits into `shoot` (runs PR code, read-only token) and `publish` (write token,
  runs no PR code); fork PRs get the artifact only.

## Tasks

| # | Task | Status | Evidence |
| - | ---- | ------ | -------- |
| 1 | Cloud probe routine `trig_01RFrgdYMUr5BsTXpBXmybes` | done (fired twice: schedule + manual run) | Ubuntu 24.04, Node 22, root, xvfb + Electron libs preinstalled. `npm ci`, lint, build, `electron:build` green. `npm test` 6469 pass / 1 fail (`protocol.test.ts` IPv6 skip helper, sandbox has no IPv6). Electron binary needs `node node_modules/electron/install.js`. `shoot.cjs` works with `--no-sandbox` after its arguments. `gh auth status` fails; docs: GraphQL (`gh pr`, `gh issue`) is blocked, REST goes through the proxy |
| 2 | `pr-shots.yml` + CI docs entry | done on PR #52 | Run 38922407956 green; latest run comments 4 PNGs (HTTP 200 from raw.githubusercontent.com), one comment edited in place |
| 2b | `shoot.ts` stale board selectors | fixed `40f64907` | CI log `open workspace -> panes`; 02-panes shows rail + shell. Not run locally (seeds real userData) |
| 3 | Issue form + `AGENTS.md` "Unattended routine" (`claude/` branches, baseline test run, REST only) | done, `ac5b85a9` `805f071d` `c7487025` | prettier clean; pre-push 327/327 |
| 3a | `claude-ready` label | created | `gh label list` |
| 4 | Nightly routine `trig_01H2ikWtRVg9wizc6ce4Z14r` | created **disabled**, cron `0 18 * * *` (01:00 Asia/Saigon), Opus, connectors cleared | — |
| 5 | First real run | blocked on owner | Needs #52 merged (routine clones `main`; `pr-shots.yml` must be on `main`), then enable + one `claude-ready` issue |

Open risks: PR creation via `gh api -X POST .../pulls` from the cloud is undocumented; the prompt
falls back to an issue comment with a compare link. Fallback design if it fails:
`claude-code-action` on `issues: labeled` with a `sender.login == 'mxrsv'` guard (needs a
`CLAUDE_CODE_OAUTH_TOKEN` secret). Screenshots show a fixed tour (board, panes, top tabs), not
each PR's own change — per-PR scenes are wave 2.

Out-of-scope findings (raised, not fixed): `skipWithoutIpv6` in
`electron/dev-servers/protocol.test.ts:126` crashes on an undefined context; local `main` diverged
from `origin/main`; 11 worktrees alive against a limit of three.

## Handoff

- 2026-10-21: #52 merged as `372da17c`, after merging `origin/main` into the branch (`67f510d1`).
  That merge kept the fixed Shoot step and dropped the duplicate early "Unattended routine"
  section (`bcf66602`), so `AGENTS.md` now names `claude/<issue>-<slug>`. CI was green: check,
  shoot, backend-check, publish. The routine has been enabled since 2026-10-16. Its 5 runs all
  ended with `No eligible issue.` From here on, requirements live in
  `~/.claude/docs/specs/2026-10-21-night-shift-cloud-agents.md`. That spec's Rollout steps 2–6
  are next.

- Owner: merge #52, enable the routine, file one small issue with the Agent task form and label it.
- Then: read the first run's log (`RemoteTrigger list_runs`), confirm a PR opened and got shots.
- Branch `chore/unattended-pr-pipeline` and its worktree go away after #52 merges.
