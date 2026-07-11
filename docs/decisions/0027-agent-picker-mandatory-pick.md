---
id: 0027
title: "Agent picker: remove Skip-all, mandatory per-pane pick"
date: 2026-07-11
kind: product
affects: [PRD, BUSINESS-FLOW, UX-DESIGN, REQUIREMENTS]
supersedes: [0014]
---

# ADR 0027 — Agent picker: remove Skip-all, mandatory per-pane pick

## Context

ADR-0014 introduced the post-materialize/restore agent picker as a bundle of three
parts: (1) options = agent CLIs detected on `$PATH` + "Shell only", spawning
immediately on pick, one-shot per pane; (2) **Skip all** — a global bar that sends
every still-pending pane to Shell at once; (3) agent-state recognition (Busy /
Agent-styled chrome) for panes running a recognized process. After using the picker
in practice, Skip-all was found to be an unwanted shortcut: the user wants every pane
to be resolved explicitly (an agent or Shell), never bypassed in bulk.

## Decision

Parts (1) and (3) of ADR-0014 carry forward unchanged. Part (2) is removed entirely:
there is no Skip-all in any form — no global bar, no `⌘Return`/`⌥S` shortcut. A pane
in the agent-pick-pending state can only leave that state by being resolved through
its own per-pane card (picking a detected agent, or Shell only). There is no
affordance to resolve more than one pane at a time.

## Consequences

- BUSINESS-FLOW: BF-Rule 13 (Skip all → every pending pane becomes Shell) is removed;
  BF-Rule 14 drops the Skip-all clause from the one-shot behaviour it describes.
- UX-DESIGN §4: the "single global bar... offers Skip all" line in the layout, the
  Skip-all row in the Behaviour table, and the `⌘Return`/`⌥S` shortcut in Keyboard are
  all removed.
- REQUIREMENTS: FR-024 ("Skip all") is tombstoned — no longer a requirement. FR-021
  AC-1/AC-2, FR-025 AC-2, and FR-026 AC-2 are amended to drop every Skip-all mention.
- PRD: the Skip-all mentions in journey E1 and the post-layout picker summary are
  rewritten to "every pane resolves individually — no bulk shortcut."
- `affects` is narrowed to exclude ARCHITECTURE, same reasoning as ADR-0014: this is a
  picker interaction/product-level change only, it does not touch PATH-detection or
  the process-registry mechanism.

## Options rejected

- Keep Skip-all, just fix the UI bug where the bar didn't auto-dismiss — rejected
  because the root ask isn't a bug fix, it's an intentional behavior change: force a
  pick per pane.
- Keep Skip-all above some pane-count threshold to reduce repetitive action — no such
  threshold was requested; keep it simple: always require an explicit pick per pane.
