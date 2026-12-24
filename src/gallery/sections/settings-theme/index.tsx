import { SectionHead } from "../../specimen";
import { SettingsThemeToolbar } from "./demo-toolbar";
import { SettingsThemeFrame } from "./frame";
import "../settings-redesign/settings-redesign.css";
import "../settings-redesign/settings-redesign-demo.css";
import "../settings-redesign/settings-redesign-rail.css";
import "./settings-theme.css";
import "./settings-theme-ref.css";

/**
 * Mock for docs/specs/2026-10-17-settings-theme-overhaul.md: the explicit-token
 * theme system, search with deep links, typography, notifications, feedback
 * states and per-project overrides, on in-memory data. Nothing here is saved.
 */
export function SettingsThemeSection() {
  return (
    <div class="srd-stage">
      <SectionHead
        title="Settings · themes & options"
        blurb="Spec mock on in-memory data. Every colour inside the frame is a stored theme value, so picking a theme or editing a token re-tints the whole window. The demo controls only force states the real screen reaches."
      />
      <SettingsThemeToolbar />
      <SettingsThemeFrame />
    </div>
  );
}
