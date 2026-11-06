import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import {
  AiBrain01Icon,
  ArrowDown01Icon,
  CornerDownLeftIcon,
  Delete02Icon,
  Folder01Icon,
  FolderGitIcon,
  FolderOpenIcon,
  GitBranchIcon,
  GitForkIcon,
  Layers01Icon,
  MoreHorizontalIcon,
  Search01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import type { AgentOption } from "../../lib/agent-catalog";
import type { BarWorktreeStatus } from "../../launcher/bar-results";
import { CommandBar } from "../../launcher/command-bar";
import { CommandBarProjectLogo } from "../../launcher/command-bar-project-logo";
import { WorktreeStatusMarks } from "../../launcher/command-bar-status-marks";
import { DECK_DARK_ID, getTheme } from "../../settings/themes";
import { MENU_ROW_SIZE } from "../../ui/blocks/recipe-classes";
import { AgentGlyph } from "../../ui/controls/agent-glyph";
import { Button } from "../../ui/controls/button";
import { DeckIcon, GLYPH_ROW, type DeckGlyph } from "../../ui/controls/deck-icon";
import { Kbd } from "../../ui/controls/kbd";
import { applyScopedTheme } from "../scoped-theme";
import { SectionHead, StateLabel } from "../specimen";
import "../../ui/preset-entry.css";
import "../../launcher/command-bar.css";
import "../../launcher/command-bar-removal.css";
import "./launcher-section.css";
import "./launcher-s4-mock-section.css";

/**
 * S4 of the launcher bar UX fixes (spec 2026-11-06-launcher-bar-ux-fixes, LBX-14 to LBX-16), as a
 * mock for the owner's eye pick before any code. Every frame is static and drawn from the bar's own
 * stylesheet, the preset controls and the shipping row parts; only the new arrangement (the split
 * chip, the group labels, the row action) is gallery markup.
 */

const THEME_IDS = ["graphite", DECK_DARK_ID] as const;
const PROJECT = "/work/spacevibe-deck";
const NOOP = (): void => {};
const TODAY_AGENTS: readonly AgentOption[] = [
  ["claude", "Claude Code"],
  ["codex", "Codex"],
  ["gemini", "Gemini CLI"],
  ["opencode", "OpenCode"],
  ["amp", "Amp"],
].map(([id, label]) => ({ id, label, detail: id, missing: false }));
const TODAY_COMMANDS = Object.fromEntries(
  TODAY_AGENTS.map((a) => [a.id, { default: a.id, commands: [a.id] }] as const),
);

interface GlyphPair {
  readonly id: string;
  readonly label: string;
  readonly worktree: DeckGlyph;
  readonly branch: DeckGlyph;
}

const PAIRS: readonly GlyphPair[] = [
  { id: "a", label: "A · today: fork / branch", worktree: GitForkIcon, branch: GitBranchIcon },
  {
    id: "b",
    label:
      "B · folder with git / branch (a worktree is a folder, but it sits beside Projects' folder)",
    worktree: FolderGitIcon,
    branch: GitBranchIcon,
  },
  {
    id: "c",
    label: "C · stacked layers / branch (recommended: unlike both neighbours at 16px)",
    worktree: Layers01Icon,
    branch: GitBranchIcon,
  },
];
/** The pair the other frames draw with: the recommended one. */
const PICK = PAIRS[2];

interface Checkout {
  readonly label: string;
  readonly status: BarWorktreeStatus;
}

const status = (over: Partial<BarWorktreeStatus>): BarWorktreeStatus => ({
  isMain: false,
  dirtyCount: 0,
  merged: false,
  ahead: 0,
  behind: 0,
  ...over,
});
const CHECKOUTS: readonly Checkout[] = [
  { label: "main", status: status({ isMain: true }) },
  { label: "feat/launcher-ux", status: status({ dirtyCount: 3, ahead: 2 }) },
  { label: "fix/rail-gutters", status: status({ merged: true }) },
  { label: "spike/tailwind", status: status({ behind: 4 }) },
];
const PROJECTS = ["spacevibe-deck", "spacevibe-board", "spacevibe-academy", "spacevibe-api"];

function ThemeScope({ themeId, children }: { themeId: string; children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (ref.current !== null) applyScopedTheme(ref.current, getTheme(themeId));
  }, [themeId]);
  return (
    <div ref={ref} id={`s4-${themeId}`} class="gx-lch-scope">
      <span class="gx-lch-scope__name">{themeId}</span>
      {children}
    </div>
  );
}

function Case({ id, label, children }: { id: string; label: string; children: ComponentChildren }) {
  return (
    <div class="gx-lch-case">
      <StateLabel>{label}</StateLabel>
      <div id={id} class="gx-lch-stage gx-s4-stage">
        {children}
      </div>
    </div>
  );
}

const icon = (glyph: DeckGlyph) => <DeckIcon icon={glyph} size={GLYPH_ROW} />;

/** The four scope toggles with a chosen Worktrees/Branches pair; Worktrees drawn on. */
function Scopes({ pair }: { pair: GlyphPair }) {
  const scopes: readonly [string, DeckGlyph][] = [
    ["Agents", AiBrain01Icon],
    ["Projects", Folder01Icon],
    ["Worktrees", pair.worktree],
    ["Branches", pair.branch],
  ];
  return (
    <div class="command-bar__scopes">
      {scopes.map(([name, glyph]) => (
        <Button
          key={name}
          size="icon"
          variant="ghost"
          className="command-bar__scope"
          data-on={name === "Worktrees" ? "" : undefined}
          aria-label={name}
          title={name}
        >
          {icon(glyph)}
        </Button>
      ))}
    </div>
  );
}

/** The split chip (LBX-16): the project zone and the `⎇ branch` zone, `open` marks the pressed one. */
function SplitChip({ open }: { open?: "project" | "branch" }) {
  return (
    <div class="gx-s4-split">
      <Button
        size="xl"
        variant="secondary"
        className="command-bar__project gx-s4-split__zone"
        aria-expanded={open === "project"}
      >
        <CommandBarProjectLogo path={PROJECT} />
        <span class="command-bar__project-name">spacevibe-deck</span>
        <DeckIcon icon={ArrowDown01Icon} size={GLYPH_ROW} class="command-bar__caret-mark" />
      </Button>
      <Button
        size="xl"
        variant="secondary"
        className="gx-s4-split__zone gx-s4-split__branch"
        aria-expanded={open === "branch"}
      >
        <span class="command-bar__branch command-bar__meta">
          {icon(GitBranchIcon)}
          <span class="command-bar__branch-name">main</span>
        </span>
        <DeckIcon icon={ArrowDown01Icon} size={GLYPH_ROW} class="command-bar__caret-mark" />
      </Button>
    </div>
  );
}

function Bar({
  pair = PICK,
  query = "",
  open,
  children,
}: {
  pair?: GlyphPair;
  query?: string;
  open?: "project" | "branch";
  children?: ComponentChildren;
}) {
  return (
    <section class="command-bar ui-preset gx-s4-bar">
      <div class="command-bar__bar">
        <SplitChip open={open} />
        <span class="gx-s4-field">
          {query === "" ? (
            <span class="gx-s4-field__placeholder">Search agents, projects, branches</span>
          ) : (
            query
          )}
        </span>
        <Scopes pair={pair} />
        <Button className="command-bar__run" aria-label="Run">
          {icon(CornerDownLeftIcon)}
        </Button>
        {children}
      </div>
    </section>
  );
}

/** A floating-list row at `MENU_ROW_SIZE` (DL-20.9), as the menus and the result list draw them. */
function Row({
  lead,
  label,
  end,
  hover = false,
  current = false,
}: {
  lead: ComponentChildren;
  label: ComponentChildren;
  end?: ComponentChildren;
  hover?: boolean;
  current?: boolean;
}) {
  return (
    <div
      class={`gx-s4-row ${MENU_ROW_SIZE}`}
      data-hover={hover ? "" : undefined}
      aria-current={current ? "true" : undefined}
    >
      {lead}
      <span class="gx-s4-row__name">{label}</span>
      {end === undefined ? null : <span class="gx-s4-row__end">{end}</span>}
    </div>
  );
}

function Menu({ at, children }: { at: "project" | "branch"; children: ComponentChildren }) {
  return <div class={`gx-s4-menu gx-s4-menu--${at}`}>{children}</div>;
}

const Rule = () => <div class="gx-s4-rule" role="separator" />;

/** The DL-21.11 row action: one `⋯` in the 20 box with a 12 glyph. */
const More = () => (
  <Button size="icon-xs" variant="ghost" aria-label="Worktree actions" className="gx-s4-more">
    <DeckIcon icon={MoreHorizontalIcon} size={12} />
  </Button>
);

function ProjectMenu() {
  return (
    <Menu at="project">
      <div class="gx-s4-search">
        {icon(Search01Icon)}
        <span>Find in 23 projects</span>
      </div>
      {PROJECTS.map((name, at) => (
        <Row
          key={name}
          lead={<CommandBarProjectLogo path={`/work/${name}`} />}
          label={name}
          hover={at === 1}
          end={at === 0 ? icon(Tick02Icon) : <span class="command-bar__meta">2d</span>}
        />
      ))}
      <Rule />
      <Row
        lead={icon(FolderOpenIcon)}
        label="Open folder…"
        end={
          <span class="gx-s4-keys">
            <Kbd>⌘</Kbd>
            <Kbd>O</Kbd>
          </span>
        }
      />
    </Menu>
  );
}

function CheckoutMenu({ action }: { action: "more" | "trash" }) {
  return (
    <Menu at="branch">
      {CHECKOUTS.map((checkout, at) => {
        const hover = at === 2;
        return (
          <Row
            key={checkout.label}
            current={at === 0}
            hover={hover}
            lead={icon(PICK.worktree)}
            label={checkout.label}
            end={
              <>
                <WorktreeStatusMarks status={checkout.status} defaultBranch="main" />
                {checkout.status.isMain ? (
                  icon(Tick02Icon)
                ) : hover ? (
                  action === "more" ? (
                    <More />
                  ) : (
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      aria-label="Remove worktree"
                      className="gx-s4-more"
                    >
                      <DeckIcon icon={Delete02Icon} size={12} />
                    </Button>
                  )
                ) : null}
              </>
            }
          />
        );
      })}
      <Rule />
      <Row lead={icon(PICK.worktree)} label="New worktree…" />
      {action === "more" ? (
        <div class="gx-s4-submenu">
          <Row lead={icon(Delete02Icon)} label="Remove worktree…" end={<Kbd>⌫</Kbd>} />
        </div>
      ) : null}
    </Menu>
  );
}

function Group({ name, children }: { name: string; children: ComponentChildren }) {
  return (
    <>
      <div class="gx-s4-group">{name}</div>
      {children}
    </>
  );
}

function MergedResults() {
  return (
    <div class="gx-s4-hits">
      <Group name="Agents">
        <Row
          hover
          lead={<AgentGlyph agent="claude" className="command-bar__hit-glyph" />}
          label="Claude Code"
        />
        <Row lead={<AgentGlyph agent="amp" className="command-bar__hit-glyph" />} label="Amp" />
      </Group>
      <Group name="Projects">
        <Row lead={<CommandBarProjectLogo path="/work/spacevibe-academy" />} label="academy" />
      </Group>
      <Group name="Worktrees">
        <Row
          lead={icon(PICK.worktree)}
          label="feat/launcher-ux"
          end={<WorktreeStatusMarks status={CHECKOUTS[1].status} defaultBranch="main" />}
        />
      </Group>
      <Group name="Branches">
        <Row lead={icon(PICK.branch)} label="feat/agent-board" />
        <Row lead={icon(PICK.worktree)} label={`New worktree "a" from main`} />
      </Group>
    </div>
  );
}

function Scene({ themeId }: { themeId: string }) {
  const key = (state: string): string => `s4-${themeId}-${state}`;
  return (
    <ThemeScope themeId={themeId}>
      <Case id={key("today")} label="0 · today: the shipping CommandBar, for comparison">
        <CommandBar
          projects={[{ path: PROJECT, name: "spacevibe-deck", branch: "main", age: null }]}
          currentPath={PROJECT}
          agents={TODAY_AGENTS}
          commands={TODAY_COMMANDS}
          defaultPick={["claude"]}
          active={false}
          onRun={NOOP}
          onPickProject={NOOP}
          onOpenFolder={NOOP}
          onClone={NOOP}
          onRetry={NOOP}
        />
      </Case>
      <Case id={key("glyphs")} label="1 · Worktrees / Branches glyph pairs (pick one)">
        <div class="gx-s4-pairs">
          {PAIRS.map((pair) => (
            <div key={pair.id} class="gx-s4-pair">
              <span class="gx-s4-pair__name">{pair.label}</span>
              <Bar pair={pair} />
              <div class="gx-s4-pair__rows">
                <Row lead={icon(pair.worktree)} label="feat/launcher-ux" />
                <Row lead={icon(pair.branch)} label="feat/agent-board" />
              </div>
            </div>
          ))}
        </div>
      </Case>
      <Case id={key("project")} label="2 · split chip: the project zone opens projects only">
        <Bar open="project">
          <ProjectMenu />
        </Bar>
      </Case>
      <Case
        id={key("checkout-more")}
        label="3a · branch zone opens checkouts; a hovered row shows one ⋯ (DL-21.11), its menu holds Remove (recommended)"
      >
        <Bar open="branch">
          <CheckoutMenu action="more" />
        </Bar>
      </Case>
      <Case
        id={key("checkout-trash")}
        label="3b · alternative: a remove icon on hover, as LUX-7 worded it (breaks DL-21.11, needs an exception)"
      >
        <Bar open="branch">
          <CheckoutMenu action="trash" />
        </Bar>
      </Case>
      <Case id={key("groups")} label="4 · merged results with group labels (typed “a”, no icon on)">
        <Bar query="a">
          <MergedResults />
        </Bar>
      </Case>
    </ThemeScope>
  );
}

export function LauncherS4MockSection() {
  return (
    <>
      <SectionHead
        title="launcher S4 mock"
        blurb="Pick a glyph pair (1) and a row action (3a or 3b); 2 and 4 show the split chip and the group labels. Static frames from the bar's own stylesheet and controls."
      />
      {THEME_IDS.map((themeId) => (
        <Scene key={themeId} themeId={themeId} />
      ))}
    </>
  );
}
