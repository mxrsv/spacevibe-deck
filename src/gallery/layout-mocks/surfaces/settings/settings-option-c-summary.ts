import { SETTINGS, type AreaId } from "./settings-data";
import {
  agentStatus,
  agents,
  conflictOf,
  formatValue,
  notificationPermission,
  shortcuts,
  updateState,
  valueOf,
} from "./settings-option-c-state";
import { ABOUT } from "./settings-setup-data";

const text = (key: string) => {
  const setting = SETTINGS.find((item) => item.key === key)!;
  return formatValue(setting, valueOf(setting));
};

/** The one-line state each area shows beside its name on the overview. */
export function areaSummary(area: AreaId): string {
  switch (area) {
    case "appearance":
      return `${text("themeId")}, ${text("fontFamily")} ${text("fontSize")}`;
    case "terminal":
      return `${text("cursorStyle")} cursor, ${text("scrollback")} lines`;
    case "agents": {
      const list = agents.value;
      const missing = list.filter((agent) => agentStatus(agent) === "missing").length;
      return `${list.length} configured${missing > 0 ? `, ${missing} missing` : ""}`;
    }
    case "shortcuts": {
      // A conflict is one chord claimed by two actions, so count chords, not rows.
      const clashes = new Set(
        shortcuts.value
          .filter((shortcut) => conflictOf(shortcut))
          .map((shortcut) => shortcut.keys.join("")),
      ).size;
      return clashes > 0
        ? `${clashes} conflict${clashes > 1 ? "s" : ""}`
        : `${shortcuts.value.length} bound`;
    }
    case "notifications":
      return notificationPermission.value === "denied"
        ? "Blocked by macOS"
        : valueOf(SETTINGS.find((item) => item.key === "agentNotifications")!)
          ? "On"
          : "Off";
    case "browser":
      return text("browserHomeUrl");
    case "links-editor":
      return text("externalAppId");
    case "about":
      return updateState.value === "done"
        ? `Deck ${ABOUT.update.version}`
        : `Deck ${ABOUT.version}, update ready`;
    case "privacy":
      return "Always-on analytics";
    case "reset":
      return "";
  }
}
