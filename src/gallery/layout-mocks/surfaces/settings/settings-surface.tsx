import type { SurfaceSpec } from "../surface-types";
import { SETTINGS_A } from "./settings-option-a";
import { SETTINGS_B } from "./settings-option-b";
import { SETTINGS_C } from "./settings-option-c";
import { SETTINGS_D } from "./settings-option-d";

export const SETTINGS_SURFACE: SurfaceSpec = {
  id: "settings",
  label: "Settings",
  today:
    "A whole-window screen: a 220px rail of ten categories with a search field, one category's rows at a time and a per-page reset; ⌘, opens it, Esc goes back to the terminals.",
  picked: "a",
  options: [SETTINGS_A, SETTINGS_B, SETTINGS_C, SETTINGS_D],
};
