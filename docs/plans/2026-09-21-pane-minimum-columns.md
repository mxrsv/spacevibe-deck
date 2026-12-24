# Keep every pane's terminal at or above a column floor

Started 2026-09-21. Status: A approved and implemented, uncommitted; real-app check not run.

## Problem

`opencode` 1.18.31 stops rendering permanently once its pty is resized to about 20 columns or
fewer. It never paints again: a later resize produces no output, and a keystroke that reaches
the pty produces no output. The process stays alive. The owner saw it as "OpenCode's TUI breaks
after I drag its pane".

Evidence, 2026-09-21:

- Fresh sessions: 21–25 columns repaint (+8/+9 output chunks per resize), while 20, 19 and 18
  columns emit one chunk and then nothing.
- Real Deck app: squeezing the OpenCode pane to 161px (18x35) and then dragging it into a large
  slot (101x16) left a scrambled frame. The PTY size trace (`TIOCGWINSZ` polled every 8ms) was
  `101x16 → 49x35 → 33x35 → 18x35 → 101x16`, and every value matched the pane box. Deck's
  `resize_pty` path is correct.
- The same death happens under tmux 3.5a, and the owner reproduced it in another terminal. It is
  an opencode bug. Deck is simply the easiest place to hit it, because its panes reach fewer than
  20 columns easily and xterm.js shows the dead frame instead of the cells it retained.

## Fork — layout, R4

The owner accepted "fix it in Deck, in the layout" on 2026-09-21. Tracing the entry points
changed the recommendation, so the approach needs a fresh approval:

- **A. Column floor at `fit()` (recommended).** Clamp the dimensions `fit()` applies to at least
  `MIN_TERMINAL_COLS = 24` (and `MIN_TERMINAL_ROWS = 6`). xterm and the pty stay equal, so
  nothing wraps. A pane narrower than the floor clips its right edge through the existing
  `.pane { overflow: hidden }`. This is the one chokepoint every path passes through: dock drag,
  ⌘D split, `dockNewPaneAt`, divider drag, Focus Expand, window resize, session restore and
  adoption.
- **B. Layout floor only.** This is what was accepted in chat: refuse docks and splits under a
  minimum pixel width and clamp the divider by pixels. It does not cover window resize, Focus
  Expand ratios, restored layouts or adoption, so an agent can still die. A CSS `min-width` on
  `.pane-slot` would cover more, but it overflows the stage, and `#root` is `overflow: clip`
  (a traps.md item).
- **C. A + B.** A for safety, plus refusing a dock or divider move that would drop a pane under
  the floor, so the clipping in A is rarely visible. More surface in `layout-engine.ts` and
  `terminal-manager.ts`.

## Implementation (A)

- `src/terminal/pane.ts` `fit()`: replace `fitAddon.fit()` with
  `proposeDimensions()`, then clamp to the floor, then `term.resize(cols, rows)` only when the
  size changed. `FitAddon.fit()` also calls the private `_renderService.clear()` first; that
  call is skipped here, because `term.resize` already triggers a full refresh. Confirm there are
  no artefacts in the real-app check.
- The constants stay beside `fit()`, with a comment that cites the opencode measurement.
- `docs/internals/traps.md`: one entry covering the agent death under 21 columns and why the
  floor exists.

Hosts: renderer-only, so both Electron and Tauri get it.

Shared checkout: `src/terminal/pane.ts` and `src/terminal/terminal-manager.ts` carry another
session's uncommitted edits. Option A touches only `fit()` in `pane.ts`, and the commit goes out
by path with that hunk alone.

## Verification

- A unit test: a pane measured below the floor calls `resize` with the floor, never lower.
- Re-run the harness (`/private/tmp/deck-drag-repro`) with real opencode: squeeze the pane to
  ~160px, then drag it large. Expect the agent to keep repainting, with ink present and output
  chunks greater than 0 after the grow.
- The real Deck app (dev build, scratch profile) runs the same gesture, with before/after
  screenshots.

## Handoff

- 2026-09-21: root cause proven. The plan is written. Nothing is implemented. Waiting on A/B/C.
- Report upstream to opencode separately. The tmux repro is 18 columns → 101 columns → a
  keystroke that never echoes.
- 2026-09-21: owner approved the plan as written (option A). `fit()` in `src/terminal/pane.ts`
  now clamps `proposeDimensions()` to 24x6; unit test "Pane column floor" in `pane.test.ts`;
  traps.md entry under Layout and CSS. `npx vitest run src/terminal/pane.test.ts` 7/7 and
  `tsc --noEmit` clean. Not run: the harness (it builds its own panes, so it cannot exercise
  Deck's `fit()`) and the real-app squeeze-then-grow check. Not committed: `pane.ts` also
  carries a peer session's `smoothScrollDuration` hunk, and a path commit would take both.
