## Purpose

Which controls in Deck's chrome start an agent, what each of them opens, and
how each states the checkout the agent will run in — so a `+` means one thing
everywhere it appears and never starts a process without naming it first.

## ADDED Requirements

### Requirement: Every checkout carries exactly one create control

Every checkout the rail draws SHALL carry exactly one control that starts an
agent in that checkout. No create control SHALL appear on a project header,
and no create control SHALL appear on the tab strip in either layout.

#### Scenario: A closed card's create control is its strip's trailing `+`

- **WHEN** a checkout's card is closed and has agent panes
- **THEN** the trailing `+` of its segment strip is the checkout's only create
  control
- **AND** no `+` is drawn in the card head or on the project header above it

#### Scenario: An open card's create control is its `New agent` row

- **WHEN** a checkout's card is open
- **THEN** its last row reads `New agent` and is the checkout's only create
  control
- **AND** no `+` is drawn in the card head or on the project header above it

#### Scenario: A checkout with nothing open is itself the control

- **WHEN** a checkout has no open tab and renders as a single row
- **THEN** that row is pressable and is the checkout's only create control

#### Scenario: A folder git does not know still has a create control

- **WHEN** a project is a plain folder, or a repository the host cannot
  scan, and its entries render without a card
- **THEN** a `New agent` row follows its entries and is that folder's only
  create control
- **AND** a remembered folder of that kind with no entries renders the row
  alone

#### Scenario: A remembered project keeps a create control on each checkout

- **WHEN** a project is in Deck's workspace history with nothing open in it
- **THEN** its header prints no `+`
- **AND** each remembered checkout of it renders as a row with nothing open,
  which is that checkout's create control
- **AND** the header still carries only its forget control, not a collapse

#### Scenario: No project header carries a launcher

- **WHEN** the rail draws any project header — live or remembered, folded or
  unfolded, one checkout or several
- **THEN** the header carries no `+`

#### Scenario: The tab strip carries no launcher

- **WHEN** the tab strip renders in sidebar mode or in top-tab mode
- **THEN** no `+` chip follows the tabs

### Requirement: A create control opens the agent list anchored to its checkout

Pressing a checkout's create control SHALL open that checkout's actions menu,
whose first group offers one row per runnable agent, anchored to the checkout
that was pressed. The press itself SHALL start no process. The checkout the
menu will run in SHALL be readable on screen while the menu is open.

#### Scenario: `New agent` opens the list and starts nothing

- **WHEN** the user presses an open card's `New agent` row
- **THEN** the checkout's actions menu opens beside that card
- **AND** no tab, pane or process has been created

#### Scenario: A bare checkout row opens the list and starts nothing

- **WHEN** the user presses the row of a checkout with nothing open
- **THEN** the checkout's actions menu opens beside that row
- **AND** no tab, pane or process has been created

#### Scenario: The strip's `+` opens the same list

- **WHEN** the user presses a closed card's trailing `+`
- **THEN** the same actions menu opens beside that card

#### Scenario: Choosing an agent runs it in the pressed checkout

- **WHEN** the menu is open for checkout `spacevibe-bench · main`
- **AND** the user chooses `Run Codex`
- **THEN** a Codex pane starts with that checkout as its working directory
- **AND** the new tab appears under that checkout's card on the rail

#### Scenario: The destination is stated while the menu is open

- **WHEN** a checkout's menu is open from any of its create controls
- **THEN** the card or row it hangs off is visible and names the checkout
- **AND** the menu's accessible name names the project, the checkout and the
  branch

#### Scenario: A second press closes the list

- **WHEN** the menu is open from a create control
- **AND** the user presses that same control again, presses Escape, or presses
  outside the menu
- **THEN** the menu closes and nothing has started

### Requirement: No create control starts a shell on press

No create control SHALL start a plain shell on press. A shell in a checkout
SHALL remain reachable through a menu row that names what it does.

#### Scenario: Nothing in the rail spawns a shell on press

- **WHEN** the user presses any `+`, `New agent` row or bare checkout row in
  the rail
- **THEN** no shell tab or shell pane is created by that press

#### Scenario: A shell is one named row away

- **WHEN** the user chooses `New split here` in a checkout's menu
- **AND** the checkout has no open tab
- **THEN** one tab with one shell pane opens in that checkout

#### Scenario: A split joins the checkout's existing tab

- **WHEN** the user chooses `New split here` in a checkout's menu
- **AND** the checkout has an open tab
- **THEN** that tab is selected and gains a shell pane beside its active pane

### Requirement: `⌘T` opens the agent list for the active checkout and states where

The `new-tab` action SHALL open the same agent list for the checkout of the
active tab, free-standing on the stage, with a heading that states the
destination and one extra row that raises the Open board. The action SHALL
keep its id and its chords, and its menu label SHALL say what it does.

#### Scenario: The list states its destination when no card is beside it

- **WHEN** the active tab runs in `spacevibe-bench` on branch `main`
- **AND** the user presses `⌘T`
- **THEN** a menu opens on the stage whose first line reads
  `spacevibe-bench · main`
- **AND** the rows below it are the runnable agents, `New split here`, and
  `Open another project…`

#### Scenario: The list opens the same way with the sidebar hidden

- **WHEN** the sidebar is hidden (width 0)
- **AND** the user presses `⌘T`
- **THEN** the same menu opens on the stage with its destination heading

#### Scenario: The list opens the same way in top-tab mode

- **WHEN** the tab bar position is `top`, so no sidebar exists
- **AND** the user presses `⌘T`
- **THEN** the same menu opens on the stage with its destination heading
- **AND** `Open another project…` raises the Open board

#### Scenario: A folder git does not know states only its name

- **WHEN** the active tab's workspace is a plain folder or the host cannot
  scan it
- **AND** the user presses `⌘T`
- **THEN** the heading names the folder alone
- **AND** the rows are the runnable agents, `New split here` and
  `Open another project…`, with no branch action

#### Scenario: An active tab with no workspace raises the board

- **WHEN** the active tab carries no workspace path
- **AND** the user presses `⌘T`
- **THEN** the Open board opens and no menu is drawn

#### Scenario: Choosing an agent from the keyboard-raised list

- **WHEN** the free-standing menu is open for `spacevibe-bench · main`
- **AND** the user chooses `Run Claude`
- **THEN** a Claude pane starts in that checkout and the menu closes

#### Scenario: The keyboard-raised list stands above the browser

- **WHEN** the browser tab is on the stage
- **AND** the user presses `⌘T`
- **THEN** the menu is visible in full and not covered by the browser view

#### Scenario: The keyboard-raised list closes without starting anything

- **WHEN** the free-standing menu is open
- **AND** the user presses Escape or presses outside it
- **THEN** it closes and no tab, pane or process has been created

#### Scenario: The chord, the id and the label

- **WHEN** the user presses `⌘T` on macOS or `Ctrl+Shift+T` on Windows
- **THEN** the `new-tab` action runs
- **AND** the application menu shows that action labelled `New Agent…` with
  that chord

#### Scenario: A user rebinding survives

- **WHEN** the user's keymap overrides bind another chord to `new-tab`
- **THEN** that chord opens the list exactly as the default chord does

### Requirement: The sidebar's `+ New` keeps both of its verbs

The sidebar frame's `+ New` control SHALL continue to open the Open board on
click and to dock an agent pane on drag. It is not a checkout's create control
and is not counted by the one-control rule.

#### Scenario: Click opens the board

- **WHEN** the user clicks `+ New` in the sidebar frame
- **THEN** the Open board opens

#### Scenario: Drag docks an agent pane

- **WHEN** the user drags `+ New` onto a visible pane and releases on an edge
- **THEN** an agent pane docks at that edge exactly as before this change
