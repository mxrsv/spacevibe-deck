import { CaretDown } from "@phosphor-icons/react";
import { useState } from "preact/hooks";
import { CommitInput } from "../../ui/controls/commit-input";
import { ConfigGroup, ConfigRow, ToggleRow } from "../../ui/controls/config-row";
import { DeckIcon, ROW_ICON } from "../../ui/controls/deck-icon";
import { SectionHead, Specimen } from "../specimen";
import "./shadcn-look-section.css";

type Density = "default" | "compact";

/** The numbers each shadcn column is drawn with, printed under its title. */
const SHAPES: Record<Density, string> = {
  default: "button 36 · input 36 · switch 32x18 · text 14 · radius 8 · row gap 16",
  compact: "button 28 · input 28 · switch 28x16 · text 12.5 · radius 6 · row gap 12",
};

function Switch({ checked, label }: { checked: boolean; label: string }) {
  const [on, setOn] = useState(checked);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      data-state={on ? "checked" : "unchecked"}
      class="sc-switch"
      onClick={() => setOn(!on)}
    >
      <span class="sc-switch__thumb" />
    </button>
  );
}

function SelectTrigger({ value }: { value: string }) {
  return (
    <button type="button" class="sc-select">
      <span>{value}</span>
      <DeckIcon icon={CaretDown} size={ROW_ICON} />
    </button>
  );
}

function SettingRow({
  label,
  desc,
  children,
}: {
  label: string;
  desc?: string;
  children: preact.ComponentChildren;
}) {
  return (
    <div class="sc-row">
      <div class="sc-row__key">
        <span class="sc-row__label">{label}</span>
        {desc !== undefined && <span class="sc-row__desc">{desc}</span>}
      </div>
      <div class="sc-row__value">{children}</div>
    </div>
  );
}

function ShadcnColumn({ density }: { density: Density }) {
  return (
    <div class={`sc sc--${density}`}>
      <div class="sc__buttons">
        <button type="button" class="sc-btn sc-btn--default">
          Default
        </button>
        <button type="button" class="sc-btn sc-btn--outline">
          Outline
        </button>
        <button type="button" class="sc-btn sc-btn--ghost">
          Ghost
        </button>
        <button type="button" class="sc-btn sc-btn--destructive">
          Delete
        </button>
        <button type="button" class="sc-btn sc-btn--outline" disabled>
          Disabled
        </button>
      </div>
      <div class="sc__fields">
        <input class="sc-input" value="~/Documents/Development" aria-label="Path" />
        <SelectTrigger value="SF Mono" />
      </div>
      <div class="sc__marks">
        <Switch checked label="Pane bar" />
        <Switch checked={false} label="Status bar" />
        <span class="sc-badge">Beta</span>
        <kbd class="sc-kbd">⌘,</kbd>
      </div>
      <div class="sc-group">Appearance</div>
      <SettingRow label="Font" desc="Terminal typeface">
        <SelectTrigger value="SF Mono" />
      </SettingRow>
      <SettingRow label="Show pane bar" desc="The header above each pane">
        <Switch checked label="Show pane bar" />
      </SettingRow>
      <SettingRow label="Tab bar position">
        <SelectTrigger value="Top" />
      </SettingRow>
      <SettingRow label="Home address" desc="Where a new browser tab opens">
        <input class="sc-input sc-input--value" value="localhost:3000" aria-label="Home address" />
      </SettingRow>
    </div>
  );
}

function CurrentColumn() {
  return (
    <div class="sc-current">
      <div class="sc__buttons">
        <button type="button" class="cfg-btn">
          Default
        </button>
        <button type="button" class="cfg-btn cfg-btn--danger">
          Delete
        </button>
        <button type="button" class="cfg-btn" disabled>
          Disabled
        </button>
        <button type="button" class="sbtn">
          Ghost
        </button>
      </div>
      <div class="sc__fields">
        <input class="text-input" value="~/Documents/Development" aria-label="Path" />
        <button type="button" class="cfg-btn">
          SF Mono
        </button>
      </div>
      <div class="settings-screen__section">
        <ConfigGroup label="Appearance" />
        <ConfigRow label="Font" desc="Terminal typeface">
          <button type="button" class="cfg-btn">
            SF Mono
          </button>
        </ConfigRow>
        <ToggleRow
          label="Show pane bar"
          desc="The header above each pane"
          checked
          onToggle={() => {}}
        />
        <ConfigRow label="Tab bar position">
          <button type="button" class="cfg-btn">
            Top
          </button>
        </ConfigRow>
        <ConfigRow label="Home address" desc="Where a new browser tab opens">
          <CommitInput
            value="localhost:3000"
            placeholder="an address"
            ariaLabel="Home address"
            onCommit={() => {}}
          />
        </ConfigRow>
      </div>
    </div>
  );
}

/**
 * The same controls and one Settings group drawn three ways: what ships, the
 * shadcn proportions as published, and those proportions at Deck's density.
 * Colours come from Deck's tokens in all three, so the columns differ in
 * shape and spacing only. shadcn's `shadow-xs` is left out: it is a blurred
 * shadow (DL-1.3).
 */
export function ShadcnLookSection() {
  return (
    <>
      <SectionHead
        title="shadcn look"
        blurb="Shape and spacing compared: Deck today, shadcn as published, shadcn at Deck density."
      />
      <Specimen
        name="controls · one Settings group"
        note="hover, focus and the switches are live; switch theme to check both"
        surface="chrome-2"
      >
        <div class="sc-compare">
          <section>
            <h2 class="sc-compare__title">Deck today</h2>
            <p class="sc-compare__shape">
              pill 21 · input 29 · toggle is a text pill · radius 6/10 · row 48 · gap 10
            </p>
            <CurrentColumn />
          </section>
          {(["default", "compact"] as const).map((density) => (
            <section key={density}>
              <h2 class="sc-compare__title">
                {density === "default" ? "shadcn default" : "shadcn at Deck density"}
              </h2>
              <p class="sc-compare__shape">{SHAPES[density]}</p>
              <ShadcnColumn density={density} />
            </section>
          ))}
        </div>
      </Specimen>
    </>
  );
}
