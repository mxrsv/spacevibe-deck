import { fontInstalled, pref, resetPrefs, setPref, type PrefId } from "./state";
import { Choice, Group, Step, TextValue, Switch } from "../settings-redesign/primitives";
import { PageIntro, Row, changedOnPage } from "./rows";
import { Notice } from "./notice";
import { EditorPreview, TerminalPreview } from "./type-preview";

const FONTS = [
  "SF Mono",
  "JetBrains Mono",
  "Menlo",
  "Fira Code",
  "IBM Plex Mono",
  "Berkeley Mono",
].map((f) => ({ value: f, label: f }));
const WEIGHTS = ["300", "400", "500", "600"].map((w) => ({ value: w, label: w }));
const SCROLLBACKS = [1000, 5000, 10000, 50000, 100000].map((n) => ({
  value: String(n),
  label: n.toLocaleString("en-US"),
}));
const CURSORS = ["bar", "block", "underline"].map((c) => ({ value: c, label: c }));
const TABS = ["2", "4", "8"].map((t) => ({ value: t, label: t }));

const SPACING_MIN = -1;
const SPACING_MAX = 4;
const SPACING_ERROR = "Allowed: −1 to 4 px";

/** TYP-6: a bad draft is refused with the allowed range and stays in the field. */
function validateSpacing(draft: string): string | null {
  const text = draft.trim().replace("−", "-");
  if (!/^-?\d+(\.\d+)?$/.test(text)) return SPACING_ERROR;
  const n = Number(text);
  return n < SPACING_MIN || n > SPACING_MAX ? SPACING_ERROR : null;
}

const surfaceIds = (prefix: "t." | "e."): readonly PrefId[] =>
  changedOnPage("typography").filter((id) => id.startsWith(prefix));

function ResetSurface({ prefix, label }: { readonly prefix: "t." | "e."; readonly label: string }) {
  const changed = surfaceIds(prefix);
  if (changed.length === 0) return null;
  return (
    <button
      type="button"
      class="stm-type-reset"
      title={`Resets ${changed.length} ${label.toLowerCase()} setting${changed.length === 1 ? "" : "s"} to default`}
      onClick={() => resetPrefs(changed)}
    >
      Reset {label.toLowerCase()}
    </button>
  );
}

/** TYP-4: shown under the preview, never while typing. */
function MissingFont({ family }: { readonly family: string }) {
  if (fontInstalled.value && family !== "Berkeley Mono") return null;
  return (
    <div class="stm-type-pad">
      <Notice tone="warning">
        {family} isn&apos;t installed on this system. Deck is using Menlo.
      </Notice>
    </div>
  );
}

export function TypographyPage() {
  const installed = fontInstalled.value;
  const tFamily = pref<string>("t.family");
  const eFamily = pref<string>("e.family");
  return (
    <>
      <PageIntro page="typography" />
      <Group
        title="Terminal"
        description="Changes apply to open terminals now."
        aside={<ResetSurface prefix="t." label="Terminal" />}
      >
        <TerminalPreview installed={installed} />
        <MissingFont family={tFamily} />
        <Row id="t.family">
          <Choice
            label="Terminal font"
            value={tFamily}
            options={FONTS}
            onChange={(v) => setPref("t.family", v)}
          />
        </Row>
        <Row id="t.size">
          <Step
            label="Terminal font size"
            value={pref<number>("t.size")}
            min={10}
            max={24}
            format={(n) => `${n} px`}
            onChange={(v) => setPref("t.size", v)}
          />
        </Row>
        <Row id="t.lineHeight">
          <Step
            label="Terminal line height"
            value={pref<number>("t.lineHeight")}
            min={1}
            max={1.6}
            step={0.05}
            format={(n) => n.toFixed(2)}
            onChange={(v) => setPref("t.lineHeight", v)}
          />
        </Row>
        <Row id="t.letterSpacing" desc="px">
          <TextValue
            label="Terminal letter spacing"
            value={String(pref<number>("t.letterSpacing"))}
            validate={validateSpacing}
            onCommit={(v) => setPref("t.letterSpacing", Number(v.replace("−", "-")))}
          />
        </Row>
        <Row id="t.weight">
          <Choice
            label="Terminal font weight"
            value={String(pref<number>("t.weight"))}
            options={WEIGHTS}
            onChange={(v) => setPref("t.weight", Number(v))}
          />
        </Row>
        <Row id="t.cursorStyle">
          <Choice
            label="Cursor style"
            value={pref<string>("t.cursorStyle")}
            options={CURSORS}
            onChange={(v) => setPref("t.cursorStyle", v)}
          />
        </Row>
        <Row id="t.cursorBlink">
          <Switch
            label="Cursor blink"
            checked={pref<boolean>("t.cursorBlink")}
            onChange={(v) => setPref("t.cursorBlink", v)}
          />
        </Row>
        <Row id="t.scrollback" tag="new sessions">
          <Choice
            label="Scrollback"
            value={String(pref<number>("t.scrollback"))}
            options={SCROLLBACKS}
            onChange={(v) => setPref("t.scrollback", Number(v))}
          />
        </Row>
      </Group>
      <Group title="Editor" aside={<ResetSurface prefix="e." label="Editor" />}>
        <EditorPreview installed={installed} />
        <MissingFont family={eFamily} />
        <Row id="e.family">
          <Choice
            label="Editor font"
            value={eFamily}
            options={FONTS}
            onChange={(v) => setPref("e.family", v)}
          />
        </Row>
        <Row id="e.size">
          <Step
            label="Editor font size"
            value={pref<number>("e.size")}
            min={10}
            max={24}
            format={(n) => `${n} px`}
            onChange={(v) => setPref("e.size", v)}
          />
        </Row>
        <Row id="e.lineHeight">
          <Step
            label="Editor line height"
            value={pref<number>("e.lineHeight")}
            min={1}
            max={2}
            step={0.05}
            format={(n) => n.toFixed(2)}
            onChange={(v) => setPref("e.lineHeight", v)}
          />
        </Row>
        <Row id="e.tabSize">
          <Choice
            label="Tab size"
            value={String(pref<number>("e.tabSize"))}
            options={TABS}
            onChange={(v) => setPref("e.tabSize", Number(v))}
          />
        </Row>
        <Row id="e.wrap">
          <Switch
            label="Word wrap"
            checked={pref<boolean>("e.wrap")}
            onChange={(v) => setPref("e.wrap", v)}
          />
        </Row>
      </Group>
    </>
  );
}
