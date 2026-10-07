import type { ComponentChildren } from "preact";
import { Code, Minus, Plus, SidebarSimple, Terminal } from "@phosphor-icons/react";
import { DeckIcon } from "../../ui/controls/deck-icon";
import { clampFontSize, FONT_SIZE_MAX, FONT_SIZE_MIN } from "../../settings/settings-schema";

// Pieces shared by every Settings study variant (settings-direction.tsx and the
// variants that own their whole frame).
export const FONTS = ["JetBrains Mono", "SF Mono", "Menlo"];
export const SAMPLE_LINES = [
  { text: "~/spacevibe-deck  main", kind: "path" },
  { text: "$ codex", kind: "command" },
  { text: "› Refine the settings experience", kind: "prompt" },
  { text: "Reading the workspace…", kind: "dim" },
  { text: "✓ Found the appearance controls", kind: "success" },
  { text: "Ready for your next instruction.", kind: "normal" },
];
export const INITIAL = {
  mode: "dark",
  font: FONTS[0],
  size: 14,
  position: "Left",
  pane: true,
  status: false,
  scrollback: "10,000 lines",
  notifications: true,
};
export type Draft = typeof INITIAL;
export interface ControlsProps {
  draft: Draft;
  update: (patch: Partial<Draft>) => void;
}

export function Row({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ComponentChildren;
}) {
  return (
    <div class="gsp-row">
      <div>
        <strong>{label}</strong>
        {hint && <small>{hint}</small>}
      </div>
      <div class="gsp-value">{children}</div>
    </div>
  );
}

export function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <div class="gsp-choice" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          type="button"
          key={option}
          aria-pressed={value === option}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export function Switch({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      class="gsp-switch"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={onToggle}
    >
      <span />
    </button>
  );
}

export function FontControls({ draft, update }: ControlsProps) {
  return (
    <>
      <Row label="Typeface" hint="The font used in your terminals">
        <select
          aria-label="Terminal typeface"
          value={draft.font}
          onChange={(event) => update({ font: event.currentTarget.value })}
        >
          {FONTS.map((font) => (
            <option key={font}>{font}</option>
          ))}
        </select>
      </Row>
      <Row label="Text size" hint="Find a comfortable reading size">
        <div class="gsp-step" role="group" aria-label="Text size">
          <button
            type="button"
            aria-label="Decrease text size"
            disabled={draft.size <= FONT_SIZE_MIN}
            onClick={() => update({ size: clampFontSize(draft.size - 1) })}
          >
            <DeckIcon icon={Minus} size={14} />
          </button>
          <output aria-live="polite">
            {draft.size}
            <span>px</span>
          </output>
          <button
            type="button"
            aria-label="Increase text size"
            disabled={draft.size >= FONT_SIZE_MAX}
            onClick={() => update({ size: clampFontSize(draft.size + 1) })}
          >
            <DeckIcon icon={Plus} size={14} />
          </button>
        </div>
      </Row>
    </>
  );
}

export function ChromeControls({ draft, update }: ControlsProps) {
  return (
    <>
      <Row label="Tab position" hint="Keep your spaces where you need them">
        <Choice
          label="Tab position"
          value={draft.position}
          options={["Left", "Top"]}
          onChange={(position) => update({ position })}
        />
      </Row>
      <Row label="Pane headers" hint="Show a name above each terminal">
        <Switch
          label="Pane headers"
          checked={draft.pane}
          onToggle={() => update({ pane: !draft.pane })}
        />
      </Row>
      <Row label="Status bar" hint="Branch and working directory at a glance">
        <Switch
          label="Status bar"
          checked={draft.status}
          onToggle={() => update({ status: !draft.status })}
        />
      </Row>
    </>
  );
}

export function Preview({ draft, large = false }: { draft: Draft; large?: boolean }) {
  return (
    <div
      class={`gsp-preview ${large ? "gsp-preview--large" : ""}`}
      aria-label="Live terminal preview"
    >
      <div class="gsp-preview-head">
        <span class="gsp-traffic">
          <i />
          <i />
          <i />
        </span>
        <span>spacevibe-deck</span>
        <DeckIcon icon={SidebarSimple} size={14} />
      </div>
      <div class={`gsp-preview-work gsp-preview-work--${draft.position.toLowerCase()}`}>
        <div class="gsp-preview-rail">
          <DeckIcon icon={Code} size={15} />
          <span>Settings polish</span>
        </div>
        <div class="gsp-preview-pane">
          {draft.pane && (
            <div class="gsp-pane-name">
              <DeckIcon icon={Terminal} size={13} />
              Codex<span>01</span>
            </div>
          )}
          <div
            class="gsp-terminal"
            style={{
              fontFamily: `'${draft.font}', ui-monospace, monospace`,
              fontSize: `${draft.size}px`,
            }}
          >
            {SAMPLE_LINES.map((line) => (
              <div key={line.text} class={`gsp-line--${line.kind}`}>
                {line.text}
              </div>
            ))}
            <div class="gsp-cursor-line">
              › <span class="gsp-cursor" />
            </div>
          </div>
        </div>
      </div>
      {draft.status && (
        <div class="gsp-preview-status">
          main<span>~/spacevibe-deck</span>
          <span>UTF-8</span>
        </div>
      )}
    </div>
  );
}
