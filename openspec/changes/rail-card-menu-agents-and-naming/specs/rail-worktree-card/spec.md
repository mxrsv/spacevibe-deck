## Purpose

The Electron agent rail draws one disclosure card per git checkout of a
project. This capability governs how that card identifies its checkout and
what its actions menu offers, so a card never repeats a word the tier above it
already printed and its menu never hides the one group it exists to carry.

## ADDED Requirements

### Requirement: A checkout head states only what the project header does not

A worktree card's head SHALL identify its checkout without repeating the
project name printed directly above it. The primary checkout of a repository
SHALL be identified by its branch; every other checkout SHALL be identified by
its own folder name. No slot of the head SHALL restate a word another slot of
the same head already prints.

This applies to the card head and to the headless row a checkout with nothing
open renders in its place.

#### Scenario: The primary checkout does not repeat the project name

- **WHEN** a repository named `spacevibe-board` has its primary checkout on
  branch `main` and that checkout appears on the rail
- **THEN** the head names the checkout `main`
- **AND** the string `spacevibe-board` appears exactly once in the rendered
  cluster — on the project header

#### Scenario: A secondary worktree keeps its folder name

- **WHEN** a secondary worktree of the same repository sits at a folder named
  `rail-worktree-card` on branch `feat/rail-card`
- **THEN** the head names the checkout `rail-worktree-card`
- **AND** the head still states `feat/rail-card`, which no other tier prints

#### Scenario: The head's trailing badge never repeats the head's own name

- **WHEN** the primary checkout's head is named by its branch
- **THEN** the trailing badge does not state that branch again
- **AND** the badge states which kind of checkout this is instead

#### Scenario: A worktree whose folder is named after its branch

- **WHEN** a secondary worktree sits at a folder named `fix-login` and is
  checked out on a branch named `fix-login` — the shape
  `git worktree add ../fix-login fix-login` produces
- **THEN** the head states `fix-login` exactly once
- **AND** the trailing badge states which kind of checkout this is instead of
  restating the branch

#### Scenario: A checkout with nothing open follows the same rule

- **WHEN** the primary checkout has no open tab and renders as a headless row
- **THEN** that row is named by its branch on exactly the rule above

#### Scenario: The composed location never says one word twice

- **WHEN** any accessible name, tooltip or menu label composes project,
  checkout and branch for the primary checkout
- **THEN** the composed string states the project once and the branch once
- **AND** it contains no segment equal to a segment already in it

### Requirement: The actions menu always answers what it can run

A checkout's actions menu SHALL present every runnable agent as its first
group. When agent discovery has not answered yet, or has answered and found
nothing runnable, the menu SHALL state that in a row rather than omit the
group. An empty agent group SHALL never be silently dropped.

#### Scenario: Runnable agents are offered

- **WHEN** agent discovery has found `claude` and `codex` and neither is
  disabled
- **AND** the user opens a checkout's actions menu
- **THEN** the menu's first group holds one row per runnable agent
- **AND** pressing a row starts that agent in this checkout

#### Scenario: Discovery has not answered yet

- **WHEN** agent discovery has not settled
- **AND** the user opens a checkout's actions menu
- **THEN** the first group holds one row stating that agents are still being
  discovered
- **AND** that row starts nothing

#### Scenario: Discovery answered and found nothing

- **WHEN** agent discovery has settled and no agent is installed and enabled
- **AND** the user opens a checkout's actions menu
- **THEN** the first group holds one row stating no agent is available
- **AND** pressing that row opens the agent settings rather than spawning a
  command that does not exist

#### Scenario: Discovery lands while the menu is open

- **WHEN** the menu is open showing the pending row
- **AND** discovery settles with runnable agents
- **THEN** the menu replaces the pending row with the agent rows without being
  reopened

### Requirement: The actions menu states its subject once

The actions menu SHALL NOT print a heading that restates the checkout name or
the branch, because the card it is anchored to states both 6px away. It SHALL
keep one statement of its scope, and it SHALL keep an accessible name that
identifies the checkout for a reader who cannot see that card.

#### Scenario: No heading block

- **WHEN** the actions menu opens for any checkout
- **THEN** no `Actions for <checkout>` line is rendered
- **AND** no `Runs in <branch>` line is rendered
- **AND** the first thing in the menu is an action row

#### Scenario: The scope survives the removal

- **WHEN** the actions menu opens
- **THEN** it still states once, in words, that every action runs in this
  checkout

#### Scenario: A screen reader still knows the subject

- **WHEN** the actions menu opens
- **THEN** its accessible name names the project, the checkout and the branch

### Requirement: An action row's glyph is unique in the rail column

No action row SHALL take a glyph that another control drawn in the same rail
column already uses for a different meaning. A glyph SHALL depict the action's
outcome, not a surface that happens to be involved.

#### Scenario: The branch action does not wear the branch badge's picture

- **WHEN** the actions menu is open beside a card whose head badge draws a
  branch glyph
- **THEN** the `Create branch from here` row draws a different glyph

#### Scenario: The split action does not read as a new tab

- **WHEN** the actions menu is open
- **THEN** the `New split here` row draws a glyph that depicts a pane being
  added beside an existing one, distinct from every glyph the tab strip and
  the card draw
