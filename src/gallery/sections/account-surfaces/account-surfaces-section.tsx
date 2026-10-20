import type { ComponentChildren } from "preact";
import type { AccountState } from "../../../host/account-host";
import { AccountPanel } from "../../../open-board/open-board-account-panel";
import { RailAccountControl } from "../../../ui/rail-account";
import { DockToggle } from "../../../ui/dock/dock-toggle";
import {
  agentRailNavigationSpecimen,
  deckToolbarSpecimen,
  NOOP,
  sidebarFrameActionsSpecimen,
} from "../../chrome-fixtures";
import { SectionHead, Specimen } from "../../specimen";
import { DesktopChrome } from "../../../ui/desktop-chrome";
import { LiveBoardComposer } from "../board-section";
import "./account-surfaces.css";

/**
 * Account surfaces (spec 2026-10-20, A2 and A2b), as chosen by the owner: the
 * Open board's right column, and the rail-foot label that also stands alone at
 * cold start. Both are the shipping components (`AccountPanel`,
 * `RailAccountControl`) around the real board, driven by props rather than the
 * store.
 *
 * Cold start has no live work and so no sidebar column (DL-18.9): those frames
 * zero `--sidebar-w`, which is what the app paints. The narrow frame keeps the
 * rail, which is when the board is narrow enough to fold the column.
 */

const COLD = 1280;
const WITH_RAIL = 900;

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

function Frame({
  shot,
  width,
  coldStart,
  account,
  corner,
  children,
}: {
  readonly shot: string;
  readonly width: number;
  readonly coldStart: boolean;
  /** The one state the rail label and the column both show. */
  readonly account: AccountState;
  /** Pinned to the window's corner, outside the stage, as the app's `fixed` label is. */
  readonly corner?: ComponentChildren;
  readonly children: ComponentChildren;
}) {
  return (
    <div
      class={`gx-acct-frame ${coldStart ? "gx-acct-frame--cold" : ""}`}
      data-shot={shot}
      style={{ width: `${width}px`, height: "560px" }}
    >
      <div class="gx-chatgpt-direction gx-new-task-direction gx-open-board-direction">
        <DesktopChrome
          sidebar
          sidebarToggle={coldStart ? null : sidebarFrameActionsSpecimen()}
          toolbar={null}
          sidebarNavigation={
            coldStart ? null : agentRailNavigationSpecimen({ account, collapsed: false })
          }
          topTabs={null}
          stage={children}
          status={null}
          onMacTitlebarDoubleClick={NOOP}
        />
      </div>
      {corner}
    </div>
  );
}

function Stage({ children }: { readonly children: ComponentChildren }) {
  return (
    <main class="stage stage--strip nt-stage">
      <div class="stage__strip" data-tauri-drag-region>
        <div class="stage__strip-actions">{deckToolbarSpecimen()}</div>
        <DockToggle open={false} onToggle={NOOP} />
      </div>
      {children}
    </main>
  );
}

function BoardFrame({
  entry,
  width,
  coldStart,
  prefix,
}: {
  readonly entry: NamedState;
  readonly width: number;
  readonly coldStart: boolean;
  readonly prefix: string;
}) {
  return (
    <div class="gx-acct-cell">
      <span class="gx-statelabel">
        {entry.label} · {width}px window{coldStart ? " · cold start" : " · rail open"}
      </span>
      <Frame
        shot={`${prefix}-${entry.key}`}
        width={width}
        coldStart={coldStart}
        account={entry.state}
        corner={
          coldStart ? (
            <div class="rail-account-cold">
              <RailAccountControl state={entry.state} collapsed={false} onOpen={NOOP} />
            </div>
          ) : null
        }
      >
        <Stage>
          <LiveBoardComposer className="gx-acct-open">
            <AccountPanel
              state={entry.state}
              busy={false}
              folded={!coldStart}
              onSignIn={NOOP}
              onCancel={NOOP}
              onSignOut={NOOP}
            />
          </LiveBoardComposer>
        </Stage>
      </Frame>
    </div>
  );
}

export function AccountSurfacesSection() {
  return (
    <>
      <SectionHead
        title="Account surfaces"
        blurb="The owner's picks (2026-10-20): a column on the Open board's right, and the rail-foot label, which also stands alone at the window's bottom-left when there is no sidebar."
      />

      <Specimen
        name="Cold start · Open board column + bottom-left label"
        note="DL-32.9 · DL-28.7 · no live work, so no sidebar column: the label stands alone in the corner"
        surface="none"
      >
        <div class="gx-acct-grid">
          {[OUT, REASON, BUSY, FREE].map((entry) => (
            <BoardFrame key={entry.key} entry={entry} width={COLD} coldStart prefix="cold" />
          ))}
        </div>
      </Specimen>

      <Specimen
        name="Open board column · 900px window with the rail open"
        note="DL-32.9 · the board is 624px, under the 760px fold, so the column becomes a top row"
        surface="none"
      >
        <div class="gx-acct-grid">
          {[OUT, FREE].map((entry) => (
            <BoardFrame
              key={entry.key}
              entry={entry}
              width={WITH_RAIL}
              coldStart={false}
              prefix="narrow"
            />
          ))}
        </div>
      </Specimen>
    </>
  );
}
