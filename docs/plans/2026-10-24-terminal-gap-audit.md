# Terminal gap audit: where agent CLIs in a terminal fall short, and what Deck can cover

Date: 2026-10-24 (run 2026-10-25). Read-only audit; no code, issue or commit came out of it.
Status: waiting for the owner to pick the next item. Gitignored on purpose.

Scope: moments where running an agent CLI in a terminal pane is worse than an IDE or a GUI agent
app, and Deck could make up the difference. Out of scope: viewing images (its own work item since
2026-10-24: one modal for every image of an agent session) and Mission Control (slated for
removal). Reference apps are never named here.

## 1. Method

### Corpus

| Source | Filter | Messages | Sessions | Window |
| --- | --- | --- | --- | --- |
| `~/.claude/projects/*/*.jsonl` | `type: user`, `origin.kind: human`, `entrypoint: cli`, not sidechain/meta, slash-command wrappers and system reminders dropped, deduplicated by `uuid` | 3,705 | 500 | 2026-09-03 → 2026-10-24 |
| `~/.codex/sessions/**/rollout-*.jsonl[.zst]` | `originator: codex-tui`, first `session_meta` not a subagent, `item_completed` `UserMessage` items, deduplicated by (timestamp, text); `.zst` streamed with `zstd -dc`, never decompressed in place | 2,173 | 388 | 2026-05-21 → 2026-10-24 |
| Total after dropping `/private/tmp` cwds and this audit's own prompt | | 5,866 | 877 | |

Left out of every count: Claude `sdk-cli`/`sdk-ts` runs, teammate and continuation messages
(`origin` absent: 593 messages), Codex `exec`/SDK runs, 629 Codex subagent rollouts, and the
6,436 messages / 767 sessions the owner typed into a GUI agent app (reference app) between
2026-04-27 and 2026-10-07. That last group matters as context: half of the owner's Codex history
happened in a GUI app, and the owner moved that work into the terminal in October.

Claude transcripts older than 2026-09-03 are gone (retention), so Claude counts cover about seven
weeks and Codex counts about five months. Slash commands were counted separately from the raw
Claude files.

### Detectors

- **Structural** (high precision): pastes whose continuation lines are hard-wrapped with a
  two-space indent (text copied off a TUI's screen), paths split mid-segment by that wrap, TUI
  glyphs (`⏺ ⎿ • └`) inside a paste, a framework's dev error overlay pasted verbatim.
- **Keyword** (Vietnamese and English, typos included): requests for a hand-off prompt, opening
  something in a browser, git or worktree state, context size, links, "what did you just do".
  Each category was read by hand (20–60 hits each) and the counts below are after that reading;
  where a category stayed noisy the count says "about".
- **Exposure** (no complaint attached): how often agent replies contain something a narrow pane
  renders badly.

### Scoring

`score = F × P ÷ C`, so the owner can re-weight:

- **F (frequency)** from distinct sessions: ≥80 → 5, 40–79 → 4, 20–39 → 3, 10–19 → 2, <10 or
  hypothesis-only → 1.
- **P (pain)**: 1 annoyance; 2 repeated manual work or leaving Deck; 3 silent corruption, lost
  work or a blocked step.
- **C (cost)**: S = 1, M = 2, L = 4.

## 2. Ranking

| # | Gap | F (sessions) | P | C | Score | Fork? | Transcript format? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Copy off a TUI arrives hard-wrapped, indented, with paths broken | 5 (87) | 2 | S | 10 | No | No |
| 2 | Hand-off between agents goes through the clipboard | 5 (109) | 3 | M | 7.5 | No | Yes, already parsed |
| 3 | Agent-made pages (HTML files, local servers) open outside Deck | 3 (28) | 2 | M | 3 | No (security decision) | No |
| 4 | No at-a-glance git state per checkout (dirty, unpushed, worktrees) | 3 (about 26) | 2 | M | 3 | No (design rule) | No |
| 5 | No context-window meter per pane | 2 (17) | 2 | M | 2 | No | Yes |
| 6 | Browser errors and picked elements reach the agent by hand | 1 (5) | 2 | S | 2 | No (live switch) | No |
| 7 | No native selection while an agent captures the mouse (macOS) | 1 (0; mechanism verified) | 2 | S | 2 | No | No |
| 8 | A loopback URL ⌘+clicked in a pane leaves Deck (Hypothesis) | 1 (inferred) | 2 | S | 2 | No | No |
| 9 | Long replies and tables are read in a narrow TUI (Hypothesis) | 1 (exposure only) | 2 | S with #2 | 2 | No | Yes |
| 10 | Which agent changed what in a shared checkout | 2 (about 15) | 3 | L | 1.5 | No | Optional |

Ties break on more sessions, then on a verified mechanism over a hypothesis. #1 and #2 overlap:
45 of #1's 87 sessions are hand-off sessions, so the wrapped paste is largely how #2 hurts, and
#1's lead (10 against 7.5) rests on F sitting just above the 80-session line. Section 3 gives each
row's detail; section 4 lists the rest.

## 3. Top 10

### 1. Copy off a TUI arrives hard-wrapped, indented, with paths broken

- **Moment.** The owner selects an agent's text in a pane and pastes it into another agent:
  2026-10-03 a plan path arrived as `…/spacevibe-bench/doc⏎  s/plans/2026-10-03-…`; 2026-10-21 a
  plan path from a 40-column pane arrived as `…/Deve⏎  lopment/spacevibe-workspace/sp⏎  ace…`;
  2026-08-05 the agent itself said "paste this short block instead of the whole one above" (tr.)
  because its own path had wrapped. This audit's prompt arrived wrapped at about 76 columns too.
- **Evidence.** 97 messages in 87 sessions carry the wrap shape after dropping pasted dev-error
  overlays and benchmark templates (the detector's only false hits in a hand-read sample of 25;
  the other 20 were genuine TUI copies). The rate is flat, not rising: 19%, 9%, 8% and 11% of
  sessions from July to October. 30 messages in 28 sessions have a path split mid-segment, about
  25 confirmed by reading. 77 of 104 measurable pastes came from a screen 40–99 columns wide:
  split panes.
- **CLI today.** Claude Code and Codex wrap text themselves and indent it, so xterm.js sees a
  hard newline at every visual row and joins only its own soft wraps on copy. Clean copies exist
  inside each CLI (Claude `/copy N` with a block picker, Codex `/copy`, Ctrl+O and `/raw`,
  opencode `<leader>y`, Gemini `/copy` for the last reply), but the owner typed `/copy` zero
  times in 500 Claude sessions: screen selection is the habit. The owner also pins both CLIs to
  their inline renderers (`CLAUDE_CODE_NO_FLICKER=0` and `"tui": "default"` in
  `~/.claude/settings.json`, `fullscreen_transcript = false` in `~/.codex/config.toml`), which is
  where screen copy produces this shape. [CLI section](#5-cli-limits).
- **Deck today.** Copy is xterm's raw selection
  ([`terminal-clipboard.ts:34`](../../src/terminal/terminal-clipboard.ts)); nothing unwraps.
- **Fix.** A "Copy as text" action (and an optional default) that joins a line to the previous
  one when it carries the block's continuation indent and the previous line ran to the wrap width,
  then strips the TUI gutter and glyphs. The exact version comes free with #2's reader.
- **Cost** S. **Forks** none (a menu-registry action and a pure text transform).
  **Transcript format** no; heuristic over the screen, so a code block can be joined wrongly,
  which is why plain Copy stays.

### 2. Hand-off between agents goes through the clipboard

- **Moment.** The owner asks one agent for a prompt, copies it, opens another pane, pastes it,
  then later carries the result back: 2026-10-20 "give me a prompt to continue in a new session,
  this one is too long" (tr.); 2026-10-03 "whatever the API side needs, give me a prompt and I'll
  run it there" (tr.), forced by one-session-one-repo; 2026-10-22 "those 3 sessions finished, but
  they reported a lot back to me" (tr.) followed by their pasted reports; 2026-10-09 "extract the
  prompt I first gave you so I can hand it to another agent" (tr.).
- **Evidence.** 109 of 877 sessions (12%), and 51 of the 293 sessions since 2026-10-10 (17%):
  40 sessions asked for a hand-off prompt, 44 pasted an agent-written prompt (about 16 of 18
  sampled were genuine), 21 pasted an agent's report back, 15 asked one CLI to consult the other.
- **CLI today.** Each CLI can copy or export its own conversation to the clipboard or a file
  (Claude `/copy`, `/export`; Codex `/copy`, `/export` as Markdown; opencode `/export`); none
  addresses another session.
- **Reference apps.** A terminal-hosting reference app offers "continue with another agent",
  seeded with the pane's recent context and reading the agent's own saved conversation for Claude
  Code and Codex; a GUI agent app hands a chat between a local checkout and a worktree.
- **Deck today.** The rail already reads each pane's session log, but clips it to one 160-character
  sentence ([`session-tail.ts:60`](../../electron/resume/session-tail.ts)). The launch page opens
  an agent on any checkout ([`tab-manager.ts:1497`](../../src/terminal/tab-manager.ts)); the Prompt
  Board pastes into a pane behind a submit gate
  ([`inject.ts:50`](../../src/prompts/inject.ts)); the unmerged diff-comments branch adds
  `injectIntoPane` bound to an agent process (`f00b0447` on `worktree-diff-line-comments`).
- **Fix.** "Hand off" on a pane: read the last assistant message whole from its log, let the owner
  trim it, then open it as the first prompt of a new pane (agent and checkout picked on the launch
  page) or paste it into an existing pane through the inject gate. "Send back" is the same action
  pointed at the pane that asked.
- **Cost** M. **Forks** none if it calls the existing launch and inject paths without changing
  materialization; a change to `MaterializeIntent` would be one. **Transcript format** yes, for
  Claude Code, Codex and opencode, which the tail scanners already parse; Gemini and custom
  agents fall back to #1.

### 3. Agent-made pages (HTML files, local servers) open outside Deck

- **Moment.** The owner asks the agent to open what it just made, and the agent runs `open`:
  2026-09-22 "open the html file with the browser" (tr.); 2026-09-23 "when the HTML file is done,
  open it in the browser" (tr.); 2026-10-09 "commit push now, then open the landing page with the
  browser" (tr.); 2026-10-12 "open the mock in the browser" (tr.).
- **Evidence.** 28 sessions asked an agent to open something in a browser; 61 sessions mention an
  `.html` artifact. Whether the owner wants these inside Deck is not settled: 2026-10-20 "open it
  in my machine's browser" (tr.) points the other way, so ask before building.
- **CLI today.** The agent runs `open file.html` or `open http://localhost:…`, which goes to the
  OS browser. Codex 0.164 writes
  its inline visualizations as HTML under `.codex-viewers` and opens them as a file link, outside
  the terminal by design.
- **Reference apps.** Four surveyed reference apps give agent-made pages and documents a surface
  of their own: an artifacts panel beside the chat, published pages, canvases.
- **Deck today.** The browser tab loads only `http:` and `https:`; `file:` is refused because the
  panel injects a script into whatever it loads
  ([`url.ts:10`](../../electron/browser/url.ts)). A ⌘+clicked `.html` path opens as source in the
  editor ([`editor-host.ts:63`](../../src/files/editor-host.ts)).
- **Fix.** The evidence is the agent's `open`, which Deck cannot see, so the fix has two halves:
  (a) a "Preview" for workspace `.html` files, served by a loopback static server scoped to the
  workspace root (random port, unguessable path prefix, read-only, path guard reused) and shown in
  the browser tab, offered on ⌘+click of the `.html` path the agent printed; (b) a `deck open
  <path|url>` command on the pane's `PATH` that an `AGENTS.md` line can tell agents to use
  instead of `open`.
- **Cost** M for (a), M for (b). **Forks** none listed, but (a) reopens a security decision
  (serving workspace bytes on loopback; Deck's own scanner probes loopback ports) and (b) adds a
  command to the shell bootstrap's bin directory. **Transcript format** no.

### 4. No at-a-glance git state per checkout

- **Moment.** 2026-10-21 "the diff is dirty, I rarely clean up, and it's hard to keep control of
  every worktree because I rarely open git or an IDE to check" (tr.); 2026-10-04 "so the problem
  is we hadn't pushed to the remote before the release build" (tr.); 2026-10-20 "read the worktrees
  and tell me whether any is dirty" (tr.).
- **Evidence.** About 26 sessions asked an agent to report dirty files, unpushed work, leftover
  worktrees or progress from git (after removing "go ahead" false hits); 87 sessions delegated
  "commit push" outright. About 15 of the 26 fall after the Changes list shipped (2.9.0,
  2026-10-10), so Changes did not remove the question.
- **CLI today.** Only what the agent runs and prints.
- **Reference apps.** Terminal-hosting reference apps show running agents and ports on each
  workspace row, and gather git state, CI and open todos in a checks view before merge.
- **Deck today.** The rail never runs `git status`, by design
  ([`worktrees.ts:228`](../../electron/worktrees.ts)); Changes reads one root against `HEAD`
  with no upstream comparison ([`changes.ts:346`](../../electron/git/changes.ts)).
- **Fix.** On each checkout line of the rail: dirty count and commits not on the upstream, read
  with the Changes runner's bounds and scheduler, only for checkouts with an open tab, refreshed on
  focus and turn end.
- **Cost** M. **Forks** none listed; it overturns the rail's "no git status" rule, so the owner
  decides. **Transcript format** no.

### 5. No context-window meter per pane

- **Moment.** 2026-10-19 "what is the auto-compact threshold now?" (tr.); 2026-10-16 the owner
  pasted Claude's `/context` panel into another session; 2026-10-23 "this session is old, the
  context is big, I need a prompt to continue in a new one" (tr.).
- **Evidence.** 17 sessions; context size is also the stated reason in at least 6 hand-off
  requests (#2).
- **CLI today.** Claude shows context through `/context`, a one-shot grid; Codex only as an opt-in
  status-line item (the owner's line has `used-tokens`, not the percentage); opencode already has
  a "% used" line in its sidebar; Gemini hides its percentage by default.
- **Reference apps.** Four surveyed reference apps keep a live context gauge, token count or
  context card beside the composer.
- **Deck today.** The Claude status-line collector keeps only the `five_hour` and `seven_day`
  quota fields ([`claude-statusline.ts:31`](../../electron/agent-limits/claude-statusline.ts)),
  although the same stdin JSON carries `context_window.used_percentage` and `session_id`.
  A Codex rollout's `token_count` event carries `model_context_window` and `last_token_usage`
  (checked in a 2026-10-24 rollout); Deck reads neither.
- **Fix.** A context percentage on the pane's rail row and header: Claude's from the collector,
  joined to the pane by its contract session id; Codex's from the rollout's last `token_count`.
- **Cost** M. **Forks** none. **Transcript format** yes (Codex rollout; Claude status-line JSON).

### 6. Browser errors and picked elements reach the agent by hand

- **Moment.** 2026-09-07, 2026-09-10, 2026-10-04 and 2026-10-21: the owner pasted a framework's
  dev error overlay (`## Error Type … ## Error Message …`) from the browser into an agent.
- **Evidence.** 6 messages in 5 sessions. Small, but each one is a round trip out of Deck.
- **CLI today.** No view of the page.
- **Reference apps.** One terminal-hosting reference app sends a clicked element's HTML, CSS and a
  cropped screenshot straight into the agent's prompt; another sends every listed problem to the
  agent in one click.
- **Deck today.** Inspect copies a grabbed element, and `GRAB_PASTE_DISABLED` stops it at the
  clipboard ([`browser-store.ts:96`](../../src/browser/browser-store.ts)); console errors of the
  browser view are not captured.
- **Fix.** Flip the switch to paste-never-submit into the pane that owns the checkout, and add
  "Send page errors" from the view's console messages.
- **Cost** S for the switch, M with console capture. **Forks** none; the switch is the owner's.
  **Transcript format** no.

### 7. No native selection while an agent captures the mouse (macOS)

- **Moment.** A new Deck user on default settings drags over Claude's or Codex's text, gets the
  CLI's own selection, and Claude's hint says to hold Shift, which does nothing in Deck on macOS.
  The owner never meets it: both CLIs are pinned to inline rendering here.
- **Evidence.** Mechanism verified in code and docs, not in the corpus. Claude's fullscreen
  renderer is the default for anyone who first used Claude Code on or after 2026-05-06, and its
  docs give Shift as the key for "most other terminals"
  ([fullscreen](https://code.claude.com/docs/en/fullscreen)); Codex 0.164 defaults
  `tui.fullscreen_transcript` to `true` and then captures the mouse
  ([config.schema.json](https://github.com/openai/codex/blob/rust-v0.164.0/codex-rs/core/config.schema.json#L4878)).
- **CLI today.** Both offer in-app selection and copy instead, so copying still works; the
  terminal's own selection, search and ⌘+click on that text do not.
- **Deck today.** xterm.js on macOS forces a native selection only with Option, and only when
  `macOptionClickForcesSelection` is on
  ([`SelectionService.ts:437`](../../node_modules/@xterm/xterm/src/browser/services/SelectionService.ts));
  Deck sets neither it nor any select mode ([`pane.ts:215`](../../src/terminal/pane.ts)).
- **Fix.** Turn the option on (Option+drag column selection is lost) or add a select-mode toggle;
  xterm.js 6.1's `mouseEventsRequireAlt` is the later, cleaner switch.
- **Cost** S. **Forks** none. **Transcript format** no.

### 8. A loopback URL ⌘+clicked in a pane leaves Deck (Hypothesis — unverified)

- **Moment.** None observed: the browser opens in #3 came from the agent's `open`, not from the
  owner's ⌘+click.
- **Evidence.** Inferred from code only. 29 sessions put a `localhost` URL in a message, mostly the
  owner pointing an agent at a page already open elsewhere, which supports #6 more than this.
- **CLI today.** Claude Code defers to the host's link handler in xterm.js terminals; Codex shows
  the full destination to a terminal it does not know, which is Deck (`TERM_PROGRAM=SpaceVibeDeck`).
- **Deck today.** The link provider and the OSC 8 handler hand every URL to the OS default browser
  ([`link-client.ts:14`](../../src/terminal/link-client.ts),
  [`link-provider.ts:48`](../../src/terminal/link-provider.ts)), although the dev-servers popover
  already opens loopback pages in Deck's browser tab through `openBrowserAt`.
- **Fix.** ⌘+click on a loopback URL opens Deck's browser tab via `openBrowserAt`; a modifier keeps
  the outside browser.
- **Check.** Ask the owner where a ⌘+clicked `localhost` link should land.
- **Cost** S. **Forks** none. **Transcript format** no.

### 9. Long replies and tables are read in a narrow TUI (Hypothesis — unverified)

- **Moment.** None stated outright. 37 sessions asked an agent to "summarize again" or "as
  bullets", which may be habit rather than pain.
- **Evidence (exposure).** Since 2026-10-01, 261 of 4,752 Claude reply blocks hold a Markdown table,
  in 129 of 389 sessions (33%); 36% of those table rows are wider than 100 characters, wider than
  the 40–90-column panes the copy widths point to. 604 reply blocks (13%) exceed 2,500 characters.
- **CLI today.** When a table no longer fits, Claude Code and Codex fall back to a vertical
  key/value layout; Claude cuts tables over 200 rows; opencode and Gemini shrink and wrap columns.
  So tables degrade rather than break, which lowers the likely pain.
- **Reference apps.** Six surveyed reference apps render reply content richly (Markdown tables,
  typeset math, artifacts, widgets), and Claude Code's own docs pitch its artifacts for "when
  terminal text is the wrong medium". Three copy a single response as Markdown from a menu.
- **Deck today.** Markdown renders only for files, through
  [`renderMarkdown`](../../src/files/markdown-render.ts) (`markdown-render.ts:233`, policy in
  [file surface](../internals/file-surface.md#markdown)); a reply exists only as TUI cells.
- **Fix.** A "Reply" view in the dock rendering the pane's latest assistant message from its log
  with the existing Markdown renderer: real tables, clickable paths, copy buttons per code block.
- **Check.** Ask the owner whether wrapped tables slow them down, or log how often the reader is
  opened once #2 ships.
- **Cost** S on top of #2's full-message reader, M alone. **Forks** none. **Transcript format** yes.

### 10. Which agent changed what in a shared checkout

- **Moment.** 2026-09-01 "why does git diff show only 3 files when 6 were changed?" (tr.);
  2026-10-22 "what did the last wave change?" (tr.); 2026-10-03 a relayed prompt warned "AGENTS.md
  holds another session's hunks, so do not commit it by path" (tr.).
- **Evidence.** About 10 sessions asked what an agent just did; about 5 relayed prompts work
  around other sessions' hunks in one tree.
- **CLI today.** Claude's `/diff` has per-turn views (T1, T2) built from Claude's own edits,
  shown as a dialog in the inline renderer; Codex's `/diff` is the whole tree's `git diff` in a
  pager; opencode `/undo` reverts a turn through git; Gemini has no diff command.
- **Reference apps.** A GUI agent app offers a "Last turn" diff scope; a terminal-hosting reference
  app captures the branch state in a private git ref before each agent turn.
- **Deck today.** Changes is the whole checkout against `HEAD`; a turn end only refreshes it
  ([`turn-end.ts:19`](../../src/files/changes/turn-end.ts)).
- **Fix.** Cheap: "files this session edited" from the edit tool calls in its log. Exact: snapshot
  the tree into a temporary index when a contract turn starts and diff it at turn end, shown as a
  "This turn" filter in Changes.
- **Cost** L for the exact version (M for the log-based list). **Forks** none listed; it hangs off
  the hook signals. **Transcript format** optional (yes for the cheap version).

## 4. The rest

- **Files and links an agent mentioned are gone once they scroll** (11th, score 1). About 12
  sessions: 2026-10-20 "give me the link" (tr.); 2026-10-03 "where does the spec live now?" (tr.).
  No CLI emits `path:line` as a hyperlink; Codex prints local file references as plain text on
  purpose ("no trusted navigation"); opencode and Gemini linkify only `http(s)`. Deck's ⌘+click
  works on what is on screen or found by search
  ([`link-provider.ts:47`](../../src/terminal/link-provider.ts)). Fix: a per-pane "Files and
  links" list from the link detector's candidates or the log's read/edit tool calls. F 2, P 1,
  C M; transcript format optional.
- **Consulting another CLI is invisible.** 15 sessions asked one agent to "call over" to the
  other (`codex exec`, `claude -p`); the consult runs inside a tool call nobody can watch. Fix: a
  Deck command an agent can call to open a visible sibling pane. F 2, P 2, C L; a fork
  (materialization from an outside trigger).
- **One prompt to several panes.** 9 sessions pasted the same benchmark prompt into several
  agents; 2026-09-22 "I use one identical prompt for the different models" (tr.). Fix: send to N
  selected panes through the inject gate. F 1, P 2, C M.
- **Which model each pane runs.** `/model` was typed 141 times in 139 sessions and `/effort` 81
  times; 4 messages asked which model a session ran. The rail's model tooltip is withheld in
  production because pairing was heuristic
  ([`worktree-card-row.tsx:179`](../../src/ui/worktree-card-row.tsx)); contract session ids now
  make it a fact for three agents. F 1, P 1, C S.
- **Subagent and teammate progress.** One explicit question (2026-10-23 "what is the subagent
  doing?", tr.), but 593 teammate or continuation messages in 109 sessions show heavy use; the
  hook layer drops subagent events on purpose. Hypothesis — unverified; check by asking the owner.
- **Merging and reviewing PRs means the browser.** About 8 sessions reviewed or merged the night
  shift's PRs through an agent; 2026-10-21 "every PR I have to open its link and click merge"
  (tr.). Seven surveyed reference apps carry a PR round trip (CI status, review threads, lines
  sent to an agent). F 1, P 2, C L.
- **Turn jumps in a long agent scrollback.** Claude Code emits OSC 133 marks at turn boundaries
  (documented under screen-reader mode; whether the inline renderer emits them too is unverified:
  capture a pane's raw bytes and grep for `ESC]133;A`). Deck parses only `133;B` and `9;9` in main
  and registers no markers, so "previous/next turn" in a pane is possible cheaply if the marks are
  there. No complaint in the corpus beyond a Deck scroll stutter fixed on 2026-09-19. Hypothesis.
- **External editor hand-off.** All four CLIs open `$VISUAL`/`$EDITOR` inside the pane for a long
  prompt or a plan (Ctrl+G or `/editor`); a blocking Deck editor command could route that to
  Deck's own editor. No use seen in the corpus. Hypothesis.
- **Status sequences Deck drops.** Codex emits OSC 7501 (working / blocked with `kind=permission`
  / done) whenever stdout is a TTY; Claude emits it after the host answers an `OSC 7501 ; ?` probe.
  Deck derives the same states from hooks, so the value is a second source where hooks are absent
  (Windows, shells without the bootstrap). F 1, P 1, C S.
- **Codex inline history loses rows in Deck's scrollback.** Codex's inline TUI (the owner's mode)
  pushes some transcript rows with `CSI n S` inside a scroll region anchored at row 1, and xterm.js
  deletes those rows instead of moving them to scrollback (source has a `FIXME` for exactly this,
  [`InputHandler.ts:1427`](../../node_modules/@xterm/xterm/src/common/InputHandler.ts); upstream
  [codex#27644](https://github.com/openai/codex/issues/27644) is open). The loss per turn is
  small by a third-party measurement and no complaint shows in the corpus. Fix: a
  `registerCsiHandler` rewrite of `S` on the normal buffer when the region's top is row 1, proved
  first by replaying a captured Codex session headless. F 1, P 2, C M. The older `ESC[3J` wipe
  from Ink was fixed upstream, so it is not listed.

## 5. CLI limits

Pinned to the versions installed here: Claude Code 2.1.310, Codex 0.164.0, opencode 2.0.32,
Gemini CLI 0.63.0. Source outranks docs for the three open-source CLIs.

| Limit | Claude Code | Codex | opencode | Gemini CLI | Host can cover? |
| --- | --- | --- | --- | --- | --- |
| Tool output collapsed | `… +N more lines`, Ctrl+O transcript | 3-row previews, transcript hint ([tool_output.rs](https://github.com/openai/codex/blob/rust-v0.164.0/codex-rs/tui/src/tool_output.rs#L1)) | shell output cut to 10 lines, click to expand ([index.tsx](https://github.com/sst/opencode/blob/v2.0.32/packages/tui/src/routes/session/index.tsx#L2925)) | Ctrl+O "show more lines" | Partly: the hidden lines never reach the PTY; only the session log has them |
| Paste placeholder | `[Pasted text #N +M lines]` over 800 chars or 3 lines ([terminal-config](https://code.claude.com/docs/en/terminal-config)) | `[Pasted Content N chars]` over 1,000 chars | `[Pasted ~N lines]` from 3 lines or 150 chars | `[Pasted Text: N lines]` | No |
| Whole-turn diff | `/diff` panel with per-turn views from Claude's edits ([interactive-mode](https://code.claude.com/docs/en/interactive-mode)) | `/diff` = whole-tree `git diff` pager ([slash_command.rs](https://github.com/openai/codex/blob/rust-v0.164.0/codex-rs/tui/src/slash_command.rs#L115)) | diff viewer with no default key; `/undo` via git | none | Yes, from git, independent of the CLI |
| Alternate screen and mouse | fullscreen for new users; native search and selection lose the conversation ([fullscreen](https://code.claude.com/docs/en/fullscreen)) | owned transcript by default, mouse captured ([config.schema.json](https://github.com/openai/codex/blob/rust-v0.164.0/codex-rs/core/config.schema.json#L4878)) | alternate screen by default, mouse captured | inline by default | Partly (selection modifier, per-CLI opt-outs) |
| Clean copy built in | `/copy N`, `/export` ([commands](https://code.claude.com/docs/en/commands)) | `/copy`, Ctrl+O, `/raw`, `/export` ([slash_command.rs](https://github.com/openai/codex/blob/rust-v0.164.0/codex-rs/tui/src/slash_command.rs#L111)) | `<leader>y` copy message, `/export` | `/copy` last reply only | Yes (the log is cleaner than the screen) |
| Narrow tables | bordered grid, vertical key/value fallback, 200-row cap ([changelog](https://code.claude.com/docs/en/changelog)) | key/value fallback ([table_key_value.rs](https://github.com/openai/codex/blob/rust-v0.164.0/codex-rs/tui/src/markdown_render/table_key_value.rs#L1)) | shrink and wrap | scale and wrap | Partly (render the reply elsewhere) |
| `path:line` hyperlinks | not found | plain text on purpose ([local_links.rs](https://github.com/openai/codex/blob/rust-v0.164.0/codex-rs/tui/src/markdown_render/local_links.rs#L3)) | `http(s)` only | `text (url)`, no OSC 8 | Yes (Deck's link provider already does) |
| Context meter | `/context` grid; status-line JSON has `context_window.used_percentage` ([statusline](https://code.claude.com/docs/en/statusline)) | opt-in status-line item | sidebar "% used" | hidden by default | Yes, from the status line and the rollout |
| Gated on terminal identity | notifications only in three named terminals; OSC 9;4 only for three named terminals ([terminal-config](https://code.claude.com/docs/en/terminal-config)) | OSC 9 only for five named terminals, else BEL ([notifications/mod.rs](https://github.com/openai/codex/blob/rust-v0.164.0/codex-rs/tui/src/notifications/mod.rs#L60)) | notification protocol by name, overridable with `OPENTUI_NOTIFICATION_PROTOCOL` | off by default; `auto` sends OSC 777 | Yes; Deck already fakes `ConEmuANSI` for Claude |
| Opens another app | Ctrl+G editor, `/ide`, browser login | Ctrl+G editor, `/ide`, `/app`, HTML visualizations ([viewer.rs](https://github.com/openai/codex/blob/rust-v0.164.0/codex-rs/tui/src/inline_visualization/viewer.rs#L10)) | `/editor`, `/export` in `$EDITOR` | Ctrl+G editor, IDE companion | Partly |
| On-disk logs | `~/.claude/projects/<project>/<id>.jsonl`, "internal, changes between versions" ([sessions](https://code.claude.com/docs/en/sessions)) | rollouts, migration to paginated history in progress | SQLite `opencode.db` | `~/.gemini/tmp/<hash>/chats/` | Any log-based fix carries this drift risk |

Correction to an earlier belief: "Codex PageUp scrolls only inside the Ctrl+T overlay" holds only
with `tui.fullscreen_transcript = false`, which the owner's config sets; the 0.164 default
(`true`) handles PageUp and the wheel in the chat view itself
([transcript_view/input.rs](https://github.com/openai/codex/blob/rust-v0.164.0/codex-rs/tui/src/transcript_view/input.rs#L433)).

## 6. Reference apps

Fifteen families of GUI agent apps and agentic development environments were surveyed from their
own docs (names withheld here; the sourced list with URLs and quotes is in the scratch file
`/tmp/deck-gap-audit/gui-apps.md`, outside the repo). Features offered by the most of them that a terminal-only setup lacks, with
the count of apps:

1. Per-turn checkpoint and restore next to the transcript: 8 (one terminal-hosting app does it
   with a private git ref per turn). Relates to #10.
2. Remote monitor and steer from a phone: 7, four of them terminal-hosting. Out of this audit's
   scope; the owner already uses the CLI vendor's remote control.
3. PR round trip (CI status, review threads, PR lines sent to an agent): 7. See section 4.
4. Approve or deny with the request visible, away from the pane: 7. Deck's rail already marks
   `asked`; the approve action itself stays in the TUI.
5. Composer context (fuzzy `@` files, editor or terminal selection, problems, earlier threads): 7.
   Relates to #6.
6. Fork, edit-and-resend, side chat: 6. One terminal-hosting app also continues a session in a
   different agent, which is #2.
7. Rendered replies and artifacts: 6. Relates to #3 and #9.
8. Plan as a reviewable document with inline comments: 5.
9. Live todo or plan pane: 5.
10. Queued and steering messages as an editable list: 5 (Codex CLI already has Enter to steer, Tab
    to queue).

Better versions of what Deck already has: per-hunk keep or revert in six apps, a "last turn" diff
scope and "mark as viewed", element grabs that carry HTML, CSS and a screenshot, a notification
mailbox with unread tabs.

## 7. Terminal and xterm.js limits

Deck runs `@xterm/xterm` 6.0.0 with the fit, search, serialize, unicode-graphemes and WebGL
addons.

- **Copy joins only soft wraps.** `isWrapped` rows join; rows a TUI wrapped itself stay separate
  lines, and painted padding and border glyphs survive
  ([`SelectionService.ts:236`](../../node_modules/@xterm/xterm/src/browser/services/SelectionService.ts)).
  The single place to post-process is
  [`terminal-clipboard.ts:34`](../../src/terminal/terminal-clipboard.ts). Basis of #1.
- **OSC 8 is handled.** Deck sets `linkHandler` and its own link provider
  ([`pane.ts:242`](../../src/terminal/pane.ts), [`pane.ts:305`](../../src/terminal/pane.ts));
  every URL goes to the OS browser (#8).
- **Semantic marks are unused.** xterm.js registers no OSC 133 or 633 handler; Deck has no
  `registerMarker` or `registerDecoration` call. Shell panes could get jump-to-prompt and
  copy-last-output this way; agent panes only if the agent emits marks (section 4).
- **Selection under mouse reporting on macOS** needs Option plus `macOptionClickForcesSelection`
  (#7). xterm.js 6.1 beta adds `mouseEventsRequireAlt`.
- **Alternate screen has no scrollback,** and search sees only the active buffer, so a fullscreen
  agent's history is invisible to Deck's find bar
  ([SearchEngine.ts](../../node_modules/@xterm/addon-search/src/SearchEngine.ts)).
- **A region scroll (`CSI n S`) with its top at row 1 deletes rows** rather than scrolling them
  into history, which costs Codex's inline TUI part of its transcript (section 4). ED3 also
  deletes scrollback ([xterm.js#5745](https://github.com/xtermjs/xterm.js/issues/5745)); Ink's
  overflow wipe that sent it was fixed upstream.
- **Synchronized output (mode 2026) is supported** in 6.0.0, so flicker-free frames work.
- **OSC 52 needs an addon** and a locked-down provider: a read query would type the clipboard into
  the PTY. Only matters for an agent run over SSH inside a pane.
- **No `CSI u` keyboard protocol in 6.0.0;** Deck's own Shift+Enter → `ESC CR` covers Claude,
  opencode and Gemini. The 6.1 beta has it behind a flag, with an open IME bug that would hit
  Vietnamese input.

## 8. Excluded and caveats

- **Images.** 540 messages in 297 sessions carry an image, by far the largest raw signal; it is
  the separate modal work item.
- **Mission Control.** Not audited.
- **Agent alerts outside the window** are in `## Unreleased` already.
- **Diff line comments** are approved and on `worktree-diff-line-comments`, not on `main`
  (2026-10-25); nothing above assumes they shipped.
- Counts are lower bounds for Claude (seven weeks of history) and mix two tools with different
  histories. Keyword categories were read by hand but not double-coded.
- Quotes marked "(tr.)" are the owner's words translated to English.
- Research notes with every URL and verbatim quote (CLI limits, reference apps, xterm.js) are in
  `/tmp/deck-gap-audit/{cli-limits,gui-apps,xterm-limits}.md`; the subagents machine-checked
  their quotes, and two to three claims per report were re-checked by hand for this file.
- **Out of scope, found on the way (Hypothesis — code path traced, not run):** on macOS ⌘V goes
  through the native `{ role: "paste" }` ([`menu.ts:334`](../../electron/menu.ts)) to xterm.js's
  own DOM `paste` handler, which brackets the text without `sanitizeTerminalPaste`; the macOS
  keymap binds no `paste` action, so the 2.13.0 "safer terminal paste" guard may cover only the
  Windows chords and Deck's own paste calls. Check: a jsdom test dispatching a `ClipboardEvent`
  with `a\x1b[201~b` on the pane's textarea and asserting what reaches `onData`.

## 9. Next

The owner picks one or more rows. Each picked row gets its own spec under `docs/specs/` (or stays
in chat if it is a one-commit fix such as #7 or #8), checks its Forks column against `AGENTS.md`, and
cites this file for its evidence.

/goal Write the spec for the gap the owner picked from docs/plans/2026-10-24-terminal-gap-audit.md: requirements from its Fix line, acceptance criteria from its Moment lines, forks and transcript-format risks carried over, no code.
