import { useLayoutEffect, useRef } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { SetupFailedMark } from "../../repo-config/setup-failed-mark";
import { SetupTrustContent } from "../../repo-config/setup-trust-dialog";
import type { SetupTrustRequest } from "../../repo-config/setup-trust-request";
import { setRepoConfig } from "../../repo-config/repo-config-store";
import { recordSetupOutcome } from "../../repo-config/setup-outcomes-store";
import type { RepoConfigSnapshot } from "../../host/repo-config-host";
import { DECK_LIGHT_ID, getTheme } from "../../settings/themes";
import { Dialog } from "../../ui/controls/dialog";
import { ProjectRailCheckout } from "../../ui/project-rail/project-rail-checkout";
import type { RailWorktreeGroup } from "../../ui/agent-rail-model";
import type { CardActions } from "../../ui/worktree-card-menus";
import { ProjectsPage } from "../../ui/settings/sections/projects-section";
import { applyScopedTheme } from "../scoped-theme";
import { SectionHead, StateLabel } from "../specimen";
import "../../ui/preset-entry.css";
import "./repo-config-section.css";

/**
 * Repo config (`repoConfig` switch): the trust prompt, the Projects page and the rail's failed
 * mark, drawn from the shipping components in the owner's dev theme (graphite) and the light one.
 */

const THEME_IDS = ["graphite", DECK_LIGHT_ID] as const;

const CLEAN = "/w/deck";
const OVERRIDDEN = "/w/api";
const BROKEN = "/w/site";
const WORKTREE = "/w/deck-worktrees/feat-login";

const snapshot = (
  over: Partial<RepoConfigSnapshot> & { effective: RepoConfigSnapshot["effective"] },
): RepoConfigSnapshot => ({ shared: {}, local: null, origin: {}, errors: [], ...over });

function seed(): void {
  setRepoConfig(
    CLEAN,
    snapshot({
      effective: {
        setup: ["npm ci", "cp .env.example .env"],
        sharedFiles: [".env*"],
        branchPrefix: "kt/",
      },
      origin: { setup: "shared", sharedFiles: "shared", branchPrefix: "shared" },
    }),
  );
  setRepoConfig(
    OVERRIDDEN,
    snapshot({
      effective: { setup: ["pnpm install"], sharedFiles: [".env"], branchPrefix: "me/" },
      origin: { setup: "shared", sharedFiles: "shared", branchPrefix: "local" },
    }),
  );
  setRepoConfig(
    BROKEN,
    snapshot({
      effective: null,
      errors: [
        { source: "shared", message: "config.json: Unexpected token } in JSON at position 41" },
      ],
    }),
  );
  recordSetupOutcome(WORKTREE, { state: "failed", exitCode: 1, at: 0 });
}

const REQUESTS: readonly { label: string; request: SetupTrustRequest }[] = [
  {
    label: "from .deck/config.json",
    request: {
      runId: "a",
      root: CLEAN,
      commands: ["npm ci", "cp .env.example .env", "npm run build"],
      source: "shared",
    },
  },
  {
    label: "from .deck/config.local.json",
    request: { runId: "b", root: OVERRIDDEN, commands: ["pnpm install"], source: "local" },
  },
  {
    label: "imported",
    request: {
      runId: "c",
      root: BROKEN,
      commands: ["bundle install", "bin/rails db:setup"],
      source: "imported",
    },
  },
];

const GROUP: RailWorktreeGroup = {
  key: WORKTREE,
  branch: "feat-login",
  name: "feat-login",
  path: WORKTREE,
  repositoryPath: CLEAN,
  primary: false,
  labelled: true,
  entries: [],
  panes: [],
  live: false,
  age: "",
  active: false,
  rows: [],
};
const CARD_ACTIONS = {
  agents: [],
  agentsResolved: true,
  onRunAgent: () => {},
  onSplitHere: () => {},
} as unknown as CardActions;

function ThemeScope({ themeId, children }: { themeId: string; children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (ref.current !== null) applyScopedTheme(ref.current, getTheme(themeId));
  }, [themeId]);
  return (
    <div ref={ref} id={`rcfg-${themeId}`} class="gx-rcfg-scope">
      <span class="gx-rcfg-scope__name">{themeId}</span>
      {children}
    </div>
  );
}

function Case({ id, label, children }: { id: string; label: string; children: ComponentChildren }) {
  return (
    <div class="gx-rcfg-case" id={id}>
      <StateLabel>{label}</StateLabel>
      {children}
    </div>
  );
}

function Scene({ themeId }: { themeId: string }) {
  const key = (state: string): string => `rcfg-${themeId}-${state}`;
  return (
    <ThemeScope themeId={themeId}>
      {REQUESTS.map(({ label, request }) => (
        <Case
          key={request.runId}
          id={key(`trust-${request.runId}`)}
          label={`trust prompt · ${label}`}
        >
          {/* The Base UI parts need a Dialog root for their context; the root draws nothing. */}
          <Dialog open modal={false}>
            <div class="gx-rcfg-dialog">
              <SetupTrustContent request={request} onAnswer={() => {}} />
            </div>
          </Dialog>
        </Case>
      ))}
      <Case id={key("page-clean")} label="Projects page · values from the shared file">
        <div class="gx-rcfg-page">
          <ProjectsPage repo={CLEAN} />
        </div>
      </Case>
      <Case id={key("page-local")} label="Projects page · prefix overridden on this machine">
        <div class="gx-rcfg-page">
          <ProjectsPage repo={OVERRIDDEN} />
        </div>
      </Case>
      <Case id={key("page-broken")} label="Projects page · malformed file, nothing editable">
        <div class="gx-rcfg-page">
          <ProjectsPage repo={BROKEN} />
        </div>
      </Case>
      <Case id={key("rail")} label="rail · checkout line after a failed setup, and the mark alone">
        <div class="gx-rcfg-rail">
          <ProjectRailCheckout
            project="deck"
            checkout={GROUP}
            active
            actions={CARD_ACTIONS}
            onFocusPane={() => {}}
            onSelectTab={() => {}}
          />
          <SetupFailedMark path={WORKTREE} />
        </div>
      </Case>
    </ThemeScope>
  );
}

// Once, at import: signals written during a render would re-render their readers forever.
seed();

export function RepoConfigSection() {
  return (
    <>
      <SectionHead
        title="Repo config"
        blurb="The setup trust prompt, the Projects page and the failed-setup mark, in the dev theme and the light one."
      />
      {THEME_IDS.map((themeId) => (
        <Scene key={themeId} themeId={themeId} />
      ))}
    </>
  );
}
