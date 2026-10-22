import { useEffect } from "preact/hooks";
import type { SurfaceOption } from "../surface-types";
import { SettingsStage } from "./settings-option-b-stage";
import { agentOpen, query, recordingId, settingsOpen } from "./settings-option-b-state";

/** Always mounted: ⌘, toggles Settings, Esc clears the search, then closes. */
function SettingsKeys() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey && event.key === ",") {
        settingsOpen.value = !settingsOpen.value;
      } else if (event.key === "Escape" && settingsOpen.value && !event.defaultPrevented) {
        if (recordingId.value !== null) return;
        if (query.value) query.value = "";
        else if (agentOpen.value) agentOpen.value = null;
        else settingsOpen.value = false;
      } else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}

export const SETTINGS_B: SurfaceOption = {
  id: "b",
  label: "Option B",
  concept:
    "Pages in the stage: Settings is a stage view like Token usage, an area list and one scrolling page, while the rail keeps every agent in view.",
  area: ["chrome-only"],
  frame: "shell",
  dock: "closed",
  slots: {
    stage: () =>
      settingsOpen.value ? (
        <SettingsStage
          onClose={() => {
            settingsOpen.value = false;
          }}
        />
      ) : null,
    overlay: () => <SettingsKeys />,
    settings: {
      open: () => settingsOpen.value,
      toggle: () => {
        settingsOpen.value = !settingsOpen.value;
      },
    },
  },
};
