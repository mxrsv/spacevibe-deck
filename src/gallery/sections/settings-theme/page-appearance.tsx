import { Choice, Group, Switch } from "../settings-redesign/primitives";
import { Row, PageIntro } from "./rows";
import { ThemeActions } from "./theme-actions";
import { ThemeEditor } from "./theme-editor";
import { ThemeFollow } from "./theme-follow";
import { ThemePicker } from "./theme-picker";
import { ThemeStage } from "./theme-stage";
import { activeTheme, draft, pref, setPref } from "./state";
import { contrastWarnings, tokenLabel } from "./tokens";
import "./page-appearance.css";

const TAB_OPTIONS = [
  { value: "left", label: "Left" },
  { value: "top", label: "Top" },
];

/** THM-10: names the failing pairs, never alters the theme. */
function ContrastNotice() {
  const warnings = contrastWarnings(activeTheme.value);
  if (warnings.length === 0) return null;
  return (
    <ul
      class="stm-appearance-contrast"
      role="status"
      title="Shown for your information; the theme is left as authored"
    >
      {warnings.map((w) => (
        <li key={w.key}>
          {tokenLabel(w.key)} is {w.ratio.toFixed(1)}:1 on {tokenLabel(w.on)} (needs {w.floor}:1)
        </li>
      ))}
    </ul>
  );
}

export function AppearancePage() {
  if (draft.value !== null) return <ThemeEditor />;
  return (
    <>
      <PageIntro page="appearance" />
      <div class="srd-appearance-layout stm-appearance-layout">
        <div class="srd-appearance-controls">
          <Group title="Theme">
            <Row id="theme">
              <span class="stm-appearance-current">{activeTheme.value.name}</span>
            </Row>
            <ThemePicker>
              <ContrastNotice />
            </ThemePicker>
            <ThemeFollow />
          </Group>

          <ThemeActions />

          <Group title="Layout">
            <Row id="tabBar">
              <Choice
                label="Tabs"
                value={String(pref("tabBar"))}
                options={TAB_OPTIONS}
                onChange={(v) => setPref("tabBar", v)}
              />
            </Row>
            <Row id="paneBar">
              <Switch
                label="Pane bar"
                checked={pref("paneBar") === true}
                onChange={(on) => setPref("paneBar", on)}
              />
            </Row>
            <Row id="statusBar">
              <Switch
                label="Status bar"
                checked={pref("statusBar") === true}
                onChange={(on) => setPref("statusBar", on)}
              />
            </Row>
          </Group>
        </div>
        <div class="srd-appearance-aside">
          <ThemeStage />
        </div>
      </div>
    </>
  );
}
