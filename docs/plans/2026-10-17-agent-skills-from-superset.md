# Agent skills borrowed from Superset

Record: Active task plan — approved 2026-10-17 ("ok làm đi"); all slices committed on local `main`, not pushed
Started: 2026-10-17
Base revision: `main` `4623445c` (primary checkout holds another session's uncommitted
`CHANGELOG.md`, `docs/DESIGN-LANGUAGE.md`, `src/styles/12-usage.css`; none overlap this plan).
Spec: none; requirements are the conversation scope below.

## Requirements reference and delivery scope

Owner goal (2026-10-17): add repo skills that cut how much the owner has to supervise agents.
Source: `/scout` of `superset-sh/superset` `.agents/` (Elastic License 2.0 — ideas only, no
text or code copied). Owner approved both groups in conversation ("làm cả 2 nhóm"):
group A strengthens existing skills, group B adds new ones.

In scope: `.claude/skills/**` of this repo, a new `.agents/skills` link, and the `AGENTS.md`
lines that reference new skills. Out of scope: `~/.claude/skills` (separate repo, X1), the
nightly routine prompt, CI, application code.

Acceptance checks:

- A1–A3: each touched skill still loads (listed in a fresh session) and its new rules are present.
- A5: Codex lists `test-deck-app` and `landing-sync` from this repo.
- B1: a read-only run against a real PR with comments produces a triaged list and posts nothing.
- B3: a report-only run on this repo produces the table and removes nothing.

## Decide-mode verdicts

| # | Candidate | Target today | Verdict |
| - | --------- | ------------ | ------- |
| A1 | Evidence rules from `cdp-verification` (instance report, baseline, real vs synthetic, empty `console.error`, adversarial repeats) | `test-deck-app/SKILL.md:62-63` asks only "what you did, what you observed"; no instance, baseline or synthetic labelling | adapt — feature-scoped only; the skill and the AGENTS E2E gate exclude bug fixes, so fail-before/pass-after for bugs is not added here |
| A2 | Tool guard on report-only skills | `landing-sync` relies on prose "Read-only by default" (`landing-sync/SKILL.md:14-15`) | adapt, weak — `allowed-tools` only pre-approves (Claude Code docs, skills frontmatter table); the restricting key is `disallowed-tools`, Claude Code only, and Bash can still write. Add `disallowed-tools: Edit Write NotebookEdit` as a guardrail, not a lock |
| A3 | "Not checked: <reason>" + incident-first openings | `landing-sync` has no not-checked rule (grep empty); `test-deck-app` already opens with the browser-preview trap | adopt for the two repo skills |
| A4 | "Skill gaps" line in each report (feedback-to-self) | absent in both skills | adopt — one line, suggestion only |
| A5 | Share skills with Codex | no `.agents/` in this repo; Codex scans `$REPO_ROOT/.agents/skills` and follows symlinks (Codex skills docs) | adopt — `.agents/skills -> ../.claude/skills` |
| B1 | `respond-to-pr-comments` | no equivalent; pipeline plan lists "a second routine that reviews and fixes red PRs" as wave 2 (`2026-10-16-unattended-pr-pipeline.md`) | adopt interactive mode now; unattended mode blocked on PR #52 (OPEN) and first routine runs |
| B2 | Release-tag compatibility check | IPC cannot drift across releases (renderer and main ship together). The surface that outlives a release is the telemetry ingest: `backend/src/contract.test.mjs:12` checks the Worker against the **current** client only; `7e46883e` notes "a 400 is terminal and would drop a whole day". Updater changes are already a fork | skip as a skill — the durable fix is a test, raised below |
| B3 | `clean-worktrees` | 12 worktrees against the three-worktree rule (`AGENTS.md` Sessions and checkouts); one detached HEAD (`release-blockers` `e61b4cfa`); 8 `backup/*` branches | adopt with strict safety rules |
| — | Pre-PR diff check against `AGENTS.md` (`create-pr` gate) | routine has "Green before the PR" only | skip here — belongs in the routine prompt, i.e. the pipeline plan's wave 2 |
| — | `landing-sync` apply half (`refresh-compare-pages`) | already has "After the report" approval workflow (`landing-sync/SKILL.md:151`) | skip |

Skipped without porting value: `deslop`, `decide`, `create-plan`, `project-structure-validator`,
`incident-triage`, `trpc-compat`, `db-migrations`, `ci-check`, canary, Neon, ticket, task, redesign, mobile.

## Tasks

Run as ordered slices; each slice is one commit, `git commit -- <paths>`.

- [x] **S1: Group A in repo skills (A1–A4)**
  - Files: `.claude/skills/test-deck-app/SKILL.md`, `.claude/skills/landing-sync/SKILL.md`
  - Build: test-deck-app "Report" gains: checkout path + commit + userData dir; baseline before the
    feature; each step tagged `real input` or `synthetic (app.evaluate)`; collected
    `console.error` asserted empty; repeat/oscillate the main interaction; "Not checked: <reason>";
    "Skill gaps" line. landing-sync gains `disallowed-tools`, "Not checked" and "Skill gaps".
  - Verify: fresh session lists both skills; `npm run lint` (prettier ignores `*.md`, so this only
    proves nothing else broke); pre-push suites `scripts/` + `src/styles/`.
  - Commit: `docs(skills): require instance, baseline and synthetic labels in deck skill reports`
- [x] **S2: Codex link (A5)**
  - Files: new symlink `.agents/skills` → `../.claude/skills`
  - Verify: read-only `codex exec` asking it to list repo skills → names both. Note: `argument-hint`
    is a Claude-only key Codex ignores; a Windows checkout without `core.symlinks` sees a text file.
  - Commit: `chore(skills): share repo skills with Codex through .agents/skills`
- [x] **S3: `clean-worktrees` (B3)**
  - Files: new `.claude/skills/clean-worktrees/SKILL.md`; one link in `AGENTS.md` "Sessions and checkouts"
  - Build: report table per worktree — branch, merged into `main`/`origin/main`, dirty, unpushed
    commits, commits reachable from no branch or remote, last commit date, live process, plan
    referencing it. Rules: report first, owner confirms each item; `git worktree remove` without
    `--force`; `git branch -d` only, never `-D`; `backup/*` excluded; dirty, detached-with-orphans
    or process-holding entries never offered; a timed-out command is not retried (traps).
  - Verify: report-only run on this repo → table for all 12, nothing removed (`git worktree list`
    unchanged).
  - Commit: `docs(skills): add clean-worktrees with report-first, no-force removal`
- [x] **S4: `respond-to-pr-comments` (B1)**
  - Files: new `.claude/skills/respond-to-pr-comments/SKILL.md`
  - Build: REST only (`gh api` for review comments, reviews, issue comments — the cloud routine has
    no GraphQL); triage BLOCKER / QUESTION / SUGGESTION / NITPICK; fixes land on the PR branch in
    its own worktree; replies drafted, posted only on explicit owner authorization; stop on a
    closed/merged PR or a comment touching a Fork. Unattended mode documented as blocked.
  - Verify: read-only run on a real PR with comments → triaged list, nothing posted
    (`gh api` comment count unchanged).
  - Commit: `docs(skills): add respond-to-pr-comments for review feedback on PRs`

## Follow-ups outside this repo or scope (raised, not done)

- `~/.claude` session: incident-first + "not checked" across the global review skills, then
  `bash ~/.claude/scripts/sync-agents-skills.sh`. Check `diagnosing-bugs` already demands
  fail-before/pass-after (its description says "verify the original symptom").
- Backend: add a frozen payload fixture from the last released client (e.g. `v2.11.0`) to
  `backend/src/contract.test.mjs`, so removing a client key cannot 400 older clients.
- Pipeline wave 2: pre-PR `AGENTS.md` check and the unattended comment-fixing mode.

## Verification evidence

- S1: frontmatter of both skills parses (Ruby `YAML.safe_load`); `disallowed-tools` = `Edit Write NotebookEdit`.
  landing-sync writes its env file through Bash, so the guard does not break step 0. Not run: a
  session test that Claude Code actually blocks Edit while the skill is active.
- S2: `codex exec --sandbox read-only` lists `clean-worktrees`, `landing-sync`,
  `respond-to-pr-comments`, `test-deck-app` from this repo.
- S3: report-only run on this repo — 11 worktree rows + 43 branches without a worktree, 19 proposed
  `remove`; `git worktree list | wc -l` and `git branch | wc -l` = `12 62` before and after.
- S4: read-only walk on PR #29 — 8 comments (1 review, 5 inline, 2 issue) before and after; triage
  table produced, nothing posted. Its gaps (bot severity, bot summary reviews, embedded agent
  prompts, wrong worktree command for an existing head branch) were fixed before commit.
- `npx vitest run scripts/ src/styles/` → 22 files, 329 tests passed; `prettier --check` clean.

## Handoff

Commits on local `main`: `08a730d2` (S1), `fe39d470` (S2), `e57e633b` + d6061d4d (S3), `196898b0` (S4). Not
pushed: the primary checkout holds another session's uncommitted styles/DL/CHANGELOG work, and the
pre-push suites read the working tree. Remaining: owner push; run `clean-worktrees` step 2 only on
owner-confirmed rows; follow-ups above. Scout clone deleted; digest at
`/tmp/scout-superset.5SNC/digest.md`.

Review 2026-10-17 (subagent, spot-checked): HIGH + 7 MEDIUM fixed in `94c4b1b4`, `cb53be2b`,
`b6c44eab` (AGENTS "Repo skills" table added in `a1592709`). Open LOWs: inline reply needs the
thread root id; "a PR this session opened" trigger never fires; no `pr-<n>` worktree cleanup;
stashes not reported; `.agents/skills` symlink is a text file on Windows without `core.symlinks`.
Out of scope: the routine cannot run the E2E gate (`test-deck-app` launch path is macOS-only).
