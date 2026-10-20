import type { ComponentChildren } from "preact";
import type { AccountState } from "../../../host/account-host";
import { DockToggle } from "../../../ui/dock/dock-toggle";
import { deckToolbarSpecimen, NOOP, repositoryScopedTabStripSpecimen } from "../../chrome-fixtures";
import { SectionHead, Specimen } from "../../specimen";
import { DeckShell, LiveBoardComposer } from "../board-section";
import { AccountIndicator, type IndicatorVariant } from "./account-indicators";
import { AccountPanel, type PanelVariant } from "./account-panels";
import "./account-surfaces.css";

/**
 * Account surfaces, round two (spec 2026-10-20, A2 and A2b): where the account
 * shows itself when there is no rail. Candidates only: nothing here is wired
 * into the app, and the owner picks before it is.
 *
 * Every frame is the real shell around the real board, at a stated window
 * width (`data-shot` names it for the screenshot run). The stage is a size
 * container, so a panel gives way to the width of the BOARD, which is what the
 * app would see once the sidebar column has taken its share of the window.
 */

const WIDE = 1280;
const NARROW = 900;

const SIGNED_IN: Extract<AccountState, { status: "signed-in" }> = {
  status: "signed-in",
  email: "ada@example.com",
  name: "Ada Lovelace",
  plan: "free",
};

interface NamedState {
  readonly key: string;
  readonly label: string;
  readonly state: AccountState;
}

const OUT: NamedState = {
  key: "signed-out",
  label: "signed out",
  state: { status: "signed-out", reason: null },
};
const REASON: NamedState = {
  key: "reason",
  label: "signed out · reason",
  state: { status: "signed-out", reason: "Sign-in was cancelled in the browser." },
};
const BUSY: NamedState = {
  key: "signing-in",
  label: "signing in",
  state: { status: "signing-in" },
};
const FREE: NamedState = { key: "free", label: "signed in · Free", state: SIGNED_IN };

const PANEL_STATES = [OUT, REASON, BUSY, FREE];
const INDICATOR_STATES = [OUT, BUSY, FREE];

const PANELS: readonly {
  readonly id: PanelVariant;
  readonly name: string;
  readonly note: string;
}[] = [
  {
    id: "column",
    name: "A · Side column",
    note: "full-height column on the board's right, one hairline seam · below 760px it folds into a top row",
  },
  {
    id: "card",
    name: "B · Corner card",
    note: "one floating card at the top right, the board keeps its full width · below 760px it shrinks to a single row",
  },
  {
    id: "strip",
    name: "C · Slim strip",
    note: "one quiet row across the top of the board, right-aligned · the same at every width",
  },
];

const INDICATORS: readonly {
  readonly id: IndicatorVariant;
  readonly name: string;
  readonly note: string;
}[] = [
  {
    id: "label",
    name: "A · Labelled chip",
    note: "mark and word before the feature toolbar · says its state without a hover",
  },
  {
    id: "avatar",
    name: "B · Corner avatar",
    note: "the mark alone, last in the strip · the tooltip carries the state",
  },
];

/** The real shell at a stated window width, around whatever the stage holds. */
function Frame({
  shot,
  width,
  height,
  children,
}: {
  readonly shot: string;
  readonly width: number;
  readonly height: number;
  readonly children: ComponentChildren;
}) {
  return (
    <div
      class="gx-acct-frame"
      data-shot={shot}
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <DeckShell board>{children}</DeckShell>
    </div>
  );
}

function BoardFrame({
  variant,
  entry,
  width,
}: {
  readonly variant: PanelVariant;
  readonly entry: NamedState;
  readonly width: number;
}) {
  const narrow = width === NARROW;
  return (
    <div class="gx-acct-cell">
      <span class="gx-statelabel">
        {entry.label}
        {narrow ? ` · ${NARROW}px window` : ""}
      </span>
      <Frame
        shot={`board-${variant}-${narrow ? "narrow-" : ""}${entry.key}`}
        width={width}
        height={560}
      >
        <main class="stage stage--strip nt-stage gx-acct-stage">
          <div class="stage__strip" data-tauri-drag-region>
            <div class="stage__strip-actions">{deckToolbarSpecimen()}</div>
            <DockToggle open={false} onToggle={NOOP} />
          </div>
          <LiveBoardComposer className={`gx-acct-open gx-acct-open--${variant}`}>
            <AccountPanel state={entry.state} variant={variant} />
          </LiveBoardComposer>
        </main>
      </Frame>
    </div>
  );
}

function StripFrame({
  variant,
  entry,
  width,
  tabs,
}: {
  readonly variant: IndicatorVariant;
  readonly entry: NamedState;
  readonly width: number;
  readonly tabs: boolean;
}) {
  const indicator = <AccountIndicator state={entry.state} variant={variant} />;
  const narrow = width === NARROW;
  return (
    <div class="gx-acct-cell">
      <span class="gx-statelabel">
        {entry.label}
        {narrow ? ` · ${NARROW}px window, tabs open` : ""}
      </span>
      <Frame
        shot={`indicator-${variant}-${narrow ? "narrow-" : ""}${entry.key}`}
        width={width}
        height={84}
      >
        <main class="stage stage--strip nt-stage gx-acct-stage">
          <div
            class={`stage__strip gx-acct-strip gx-acct-strip--${variant}`}
            data-tauri-drag-region
          >
            {tabs ? repositoryScopedTabStripSpecimen() : null}
            {variant === "label" ? indicator : null}
            <div class="stage__strip-actions">{deckToolbarSpecimen()}</div>
            <DockToggle open={false} onToggle={NOOP} />
            {variant === "avatar" ? indicator : null}
          </div>
        </main>
      </Frame>
    </div>
  );
}

export function AccountSurfacesSection() {
  return (
    <>
      <SectionHead
        title="Account surfaces"
        blurb="Round two: a panel on the Open board's right, and an indicator that stays visible with no rail. Candidates only, nothing is wired into the app."
      />

      {PANELS.map((panel) => (
        <Specimen
          key={panel.id}
          name={`Open board panel · ${panel.name}`}
          note={panel.note}
          surface="none"
        >
          <div class="gx-acct-grid">
            {PANEL_STATES.map((entry) => (
              <BoardFrame key={entry.key} variant={panel.id} entry={entry} width={WIDE} />
            ))}
            <BoardFrame variant={panel.id} entry={OUT} width={NARROW} />
          </div>
        </Specimen>
      ))}

      {INDICATORS.map((indicator) => (
        <Specimen
          key={indicator.id}
          name={`Always-visible indicator · ${indicator.name}`}
          note={indicator.note}
          surface="none"
        >
          <div class="gx-acct-grid">
            {INDICATOR_STATES.map((entry) => (
              <StripFrame
                key={entry.key}
                variant={indicator.id}
                entry={entry}
                width={WIDE}
                tabs={false}
              />
            ))}
            <StripFrame variant={indicator.id} entry={FREE} width={NARROW} tabs />
          </div>
        </Specimen>
      ))}
    </>
  );
}
