import type { Signal } from "@preact/signals";
import {
  failSaves,
  fontInstalled,
  frameWidth,
  jumpTo,
  look,
  notifPermission,
  osMode,
  pickerView,
  type FrameWidth,
  type Look,
  type PageId,
  type PermissionState,
  type PickerView,
} from "./state";

/* Gallery chrome above the frame, not product: fixed gallery palette, holds still while the frame re-themes. */

function Segments<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  readonly label: string;
  readonly value: T;
  readonly options: readonly { value: T; label: string }[];
  readonly onChange: (next: T) => void;
}) {
  return (
    <div class="srd-demo__group">
      <span class="srd-demo__label">{label}</span>
      <div class="srd-demo__segments" role="group" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, state }: { readonly label: string; readonly state: Signal<boolean> }) {
  return (
    <label class="srd-demo__toggle">
      <input
        type="checkbox"
        checked={state.value}
        onChange={(e) => (state.value = e.currentTarget.checked)}
      />
      {label}
    </label>
  );
}

const LINKS: readonly { label: string; id: string; page: PageId }[] = [
  { label: "Notification sound", id: "n.soundId", page: "notifications" },
  { label: "Terminal font", id: "t.family", page: "typography" },
  { label: "Follow system", id: "theme.follow", page: "appearance" },
  { label: "Setup command", id: "pr.setup", page: "projects" },
];

export function SettingsThemeToolbar() {
  return (
    <section class="srd-demo" aria-label="Demo controls">
      <span class="srd-demo__badge">Demo controls</span>
      <div class="srd-demo__row">
        <Segments<Look>
          label="Look"
          value={look.value}
          options={[
            { value: "deck", label: "Deck" },
            { value: "reference", label: "Reference" },
          ]}
          onChange={(v) => (look.value = v)}
        />
        <Segments<"dark" | "light">
          label="OS appearance"
          value={osMode.value}
          options={[
            { value: "dark", label: "Dark" },
            { value: "light", label: "Light" },
          ]}
          onChange={(v) => (osMode.value = v)}
        />
        <Segments<PickerView>
          label="Theme picker"
          value={pickerView.value}
          options={[
            { value: "list", label: "List" },
            { value: "cards", label: "Cards" },
          ]}
          onChange={(v) => (pickerView.value = v)}
        />
        <Segments<FrameWidth>
          label="Frame"
          value={frameWidth.value}
          options={[
            { value: "wide", label: "Wide" },
            { value: "narrow", label: "Narrow" },
          ]}
          onChange={(v) => (frameWidth.value = v)}
        />
        <Segments<PermissionState>
          label="OS notifications"
          value={notifPermission.value}
          options={[
            { value: "granted", label: "Granted" },
            { value: "denied", label: "Denied" },
            { value: "prompt", label: "Not asked" },
          ]}
          onChange={(v) => (notifPermission.value = v)}
        />
      </div>
      <div class="srd-demo__row">
        <Toggle label="Saves fail" state={failSaves} />
        <label class="srd-demo__toggle">
          <input
            type="checkbox"
            checked={!fontInstalled.value}
            onChange={(e) => (fontInstalled.value = !e.currentTarget.checked)}
          />
          Chosen font not installed
        </label>
        <span class="srd-demo__label">Open at:</span>
        {LINKS.map((l) => (
          <button
            key={l.id}
            type="button"
            class="srd-demo__action"
            onClick={() => jumpTo(l.id, l.page)}
          >
            {l.label}
          </button>
        ))}
      </div>
    </section>
  );
}
