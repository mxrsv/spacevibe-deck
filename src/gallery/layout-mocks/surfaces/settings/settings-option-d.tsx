import { BrowserIcon } from "@hugeicons/core-free-icons";
import type { SurfaceOption } from "../surface-types";
import { TreeChanges } from "../changes/changes-tree";
import { Glyph, ToolButton } from "../browser/browser-chrome";
import { DockStacked } from "../dock/dock-stacked";
import { DeckOverlay } from "./settings-option-d-overlay";
import { Inspector } from "./settings-option-d-inspector";
import { settingsOpen } from "./settings-option-d-state";

/**
 * D · In place. The shell is the menu: Settings mode marks the live shell's regions, a pick opens
 * that region's settings in the dock column, and the shell stays visible beside them.
 */
export const SETTINGS_D: SurfaceOption = {
  id: "d",
  label: "In place",
  concept:
    "Settings mode marks the parts of the live shell; pick one and its settings open in the right column while the app stays visible.",
  area: ["chrome-only"],
  frame: "shell",
  dock: "open",
  slots: {
    settings: {
      open: () => settingsOpen.value,
      toggle: () => {
        settingsOpen.value = !settingsOpen.value;
      },
    },
    dock: (agent, focus) =>
      settingsOpen.value ? (
        <Inspector />
      ) : (
        <DockStacked
          agent={agent}
          onFocus={focus}
          changes={<TreeChanges key={agent.id} agent={agent} onOpen={() => undefined} />}
        />
      ),
    footer: () => (
      <ToolButton label="Browser" keys={["⌘", "⇧", "I"]}>
        <Glyph icon={BrowserIcon} />
      </ToolButton>
    ),
    overlay: (agent) => <DeckOverlay agent={agent} />,
  },
};
