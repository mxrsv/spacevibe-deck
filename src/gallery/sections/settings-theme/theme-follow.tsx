import { Choice, PlainRow, Switch } from "../settings-redesign/primitives";
import { Row } from "./rows";
import { activeTheme, osMode, pref, setPref, themes } from "./state";
import type { ThemeType } from "./tokens";

function pairOptions(type: ThemeType) {
  return themes.value.filter((t) => t.type === type).map((t) => ({ value: t.id, label: t.name }));
}

/** THM-6: follow the OS; when on, the pair of themes and a line saying what is in use now. */
export function ThemeFollow() {
  const following = pref("theme.follow") === true;
  const mode = osMode.value;
  return (
    <>
      <Row id="theme.follow">
        <Switch
          label="Follow system"
          checked={following}
          onChange={(on) => setPref("theme.follow", on)}
        />
      </Row>
      {following && (
        <>
          <PlainRow label="Light theme">
            <Choice
              label="Light theme"
              value={String(pref("theme.light"))}
              options={pairOptions("light")}
              onChange={(id) => setPref("theme.light", id)}
            />
          </PlainRow>
          <PlainRow label="Dark theme">
            <Choice
              label="Dark theme"
              value={String(pref("theme.dark"))}
              options={pairOptions("dark")}
              onChange={(id) => setPref("theme.dark", id)}
            />
          </PlainRow>
          <p class="stm-appearance-note" role="status">
            Now using {activeTheme.value.name} because the system is {mode}
          </p>
        </>
      )}
    </>
  );
}
