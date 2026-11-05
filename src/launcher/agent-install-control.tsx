import { useEffect } from "preact/hooks";
import { settingsOpen } from "../chrome/events";
import { openUrl } from "../host/shell-host";
import type { InstallOffer } from "../lib/agent-install";
import {
  agentInstallErrors,
  agentInstallOpening,
  installOfferFor,
  noteAgentListShown,
  setAgentInstallError,
  startAgentInstall,
} from "./agent-install-store";

const LINK_FAILED = "Couldn't open the link";

/** What a surface needs to offer one agent's way forward and to answer its press. */
export interface AgentInstallPress {
  readonly offer: InstallOffer;
  /** True while an Install press is still opening its pane. */
  readonly busy: boolean;
  /** Why the last press failed, when it did: the host's message or the link's. */
  readonly message: string | undefined;
  /** Install in a terminal, or open the page; nothing when the offer is `none`. */
  press(): void;
}

/**
 * The press behind every missing-agent control: `Install` when Deck has a verified command, `Get`
 * when it has none, nothing otherwise (`installOfferFor` decides). Shared by the row control below
 * and by the launcher's tile, so what a press does and what its failure says live here once.
 */
export function useAgentInstallPress(agentId: string): AgentInstallPress {
  const offer = installOfferFor(agentId);
  const press = (): void => {
    if (offer.kind === "install") {
      void startAgentInstall(agentId);
    } else if (offer.kind === "get") {
      setAgentInstallError(agentId, null);
      openUrl(offer.url).catch((cause: unknown) => {
        console.error("Could not open the agent's page:", cause);
        setAgentInstallError(agentId, LINK_FAILED);
      });
    }
  };
  return {
    offer,
    busy: agentInstallOpening.value.has(agentId),
    message: offer.kind === "none" ? undefined : agentInstallErrors.value.get(agentId),
    press,
  };
}

/**
 * A missing built-in agent's way forward on a row: `Install` when Deck has a verified command (the
 * tooltip is that command, as plain text — DL-4.1), `Get` when it has none (the tooltip is the
 * page), nothing otherwise. Every agent list renders this one control, so the rules for when it
 * shows live in `installOfferFor` and nowhere else. Keep it outside any `<label>`: pressing it
 * must never toggle the checkbox beside it.
 */
export function AgentInstallControl({ agentId, label }: { agentId: string; label: string }) {
  const { offer, busy, message, press } = useAgentInstallPress(agentId);
  if (offer.kind === "none") {
    return null;
  }
  return (
    <span class="agent-install" data-agent-install={agentId} data-agent-install-kind={offer.kind}>
      {offer.kind === "install" ? (
        <button
          type="button"
          class="cfg-btn"
          title={offer.command}
          aria-label={`Install ${label}`}
          disabled={busy}
          onClick={press}
        >
          Install
        </button>
      ) : (
        <a
          class="cfg-btn agent-install__get"
          href={offer.url}
          title={offer.url}
          aria-label={`Get ${label}`}
          onClick={(event) => {
            event.preventDefault();
            press();
          }}
        >
          Get
        </a>
      )}
      {message !== undefined && (
        <span class="agent-install__error" role="alert">
          {message}
        </span>
      )}
    </span>
  );
}

/**
 * Settings stays mounted while closed, so its agent lists are "shown" when
 * Settings opens over them (or when they mount while it is open), not on mount
 * alone. Forces a fresh probe while an install is pending. Call it once per
 * Settings page, not once per list: every call forces its own probe.
 */
export function useNoteAgentListWhileSettingsOpen(): void {
  const open = settingsOpen.value;
  useEffect(() => {
    if (open) {
      noteAgentListShown();
    }
  }, [open]);
}
