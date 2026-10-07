import { type Signal, useSignal } from "@preact/signals";
import { useEffect } from "preact/hooks";
import type { ComponentChildren } from "preact";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  Gear,
  Palette,
  Robot,
  SidebarSimple,
  Terminal,
  TextAa,
} from "@phosphor-icons/react";
import { DeckIcon, type DeckIconComponent } from "../../ui/controls/deck-icon";
import { SectionHead } from "../specimen";
import {
  ChromeControls,
  Choice,
  type ControlsProps,
  type Draft,
  FontControls,
  INITIAL,
  Preview,
  Row,
  Switch,
} from "./settings-direction-controls";
import { SettingsCanvas } from "./settings-direction-canvas";
import { SettingsConfig } from "./settings-direction-config";
import { SettingsPalette } from "./settings-direction-palette";
import "./settings-direction.css";
import "./settings-direction-own-frame.css";

// Gallery-only Settings compositions, shared local state, ?variant=A…F.
// A–C share one shell (sidebar + header) and only swap the body; D–F own their whole frame.
const VARIANTS = [
  { id: "A", name: "Native", note: "Quiet, familiar, grouped preferences." },
  { id: "B", name: "Studio", note: "Visual choices with a persistent live preview." },
  { id: "C", name: "Focus", note: "Horizontal navigation and a compact, editorial layout." },
  { id: "D", name: "Config", note: "A key → value file in Deck's own mono; the terminal docked below." },
  { id: "E", name: "Canvas", note: "No form: click the window itself to change it." },
  { id: "F", name: "Palette", note: "Search-first flat list over your live workspace." },
] as const;
const OWN_FRAME = {
  D: SettingsConfig,
  E: SettingsCanvas,
  F: SettingsPalette,
} as const;
type Variant = (typeof VARIANTS)[number]["id"];
type Category = "appearance" | "terminal" | "agents";
const CATEGORIES: readonly { id: Category; label: string; icon: DeckIconComponent }[] = [
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "terminal", label: "Terminal", icon: Terminal },
  { id: "agents", label: "Agents", icon: Robot },
];
function Group({
  title,
  icon,
  children,
}: {
  title: string;
  icon: DeckIconComponent;
  children: ComponentChildren;
}) {
  return (
    <section class="gsp-group">
      <h3>
        <DeckIcon icon={icon} size={16} />
        {title}
      </h3>
      <div class="gsp-group-body">{children}</div>
    </section>
  );
}

function ThemeTiles({ draft, update }: ControlsProps) {
  return (
    <div class="gsp-theme-tiles" role="group" aria-label="Color mode">
      {["light", "dark"].map((mode) => (
        <button
          type="button"
          key={mode}
          aria-pressed={draft.mode === mode}
          onClick={() => update({ mode })}
        >
          <span class={`gsp-theme-mini gsp-theme-mini--${mode}`}>
            <i />
            <b>
              <span />
              <span />
              <span />
            </b>
          </span>
          <span>
            {mode === "dark" ? "Dark" : "Light"}
            {draft.mode === mode && <DeckIcon icon={Check} size={14} />}
          </span>
        </button>
      ))}
    </div>
  );
}

function VariantA(props: ControlsProps) {
  return (
    <div class="gsp-native">
      <Group title="Color mode" icon={Palette}>
        <Row label="Appearance" hint="A light or dark canvas for your work">
          <Choice
            label="Color mode"
            value={props.draft.mode}
            options={["light", "dark"]}
            onChange={(mode) => props.update({ mode })}
          />
        </Row>
        <Preview draft={props.draft} />
      </Group>
      <Group title="Terminal text" icon={TextAa}>
        <FontControls {...props} />
      </Group>
      <Group title="Workspace chrome" icon={SidebarSimple}>
        <ChromeControls {...props} />
      </Group>
    </div>
  );
}

function VariantB(props: ControlsProps) {
  return (
    <div class="gsp-studio">
      <div class="gsp-studio-controls">
        <Group title="Choose your canvas" icon={Palette}>
          <ThemeTiles {...props} />
        </Group>
        <Group title="Make it readable" icon={TextAa}>
          <FontControls {...props} />
        </Group>
        <Group title="Arrange your workspace" icon={SidebarSimple}>
          <ChromeControls {...props} />
        </Group>
      </div>
      <aside class="gsp-studio-preview">
        <div class="gsp-preview-label">
          <span>YOUR WORKSPACE</span>
          <span class="gsp-live">Live preview</span>
        </div>
        <Preview draft={props.draft} large />
        <p>Small changes. A workspace that feels like yours.</p>
        <div class="gsp-preview-spec">
          <span>{props.draft.font}</span>
          <span>{props.draft.size}px</span>
          <span>{props.draft.mode}</span>
        </div>
      </aside>
    </div>
  );
}

function VariantC(props: ControlsProps) {
  return (
    <div class="gsp-focus">
      <div class="gsp-focus-overview">
        <div>
          <span class="gsp-eyebrow">A CANVAS FOR YOUR WORK</span>
          <h3>
            Make room
            <br /> for your thoughts.
          </h3>
          <p>
            Comfortable text. Less clutter.
            <br /> Every detail, in its place.
          </p>
        </div>
        <Preview draft={props.draft} />
      </div>
      <section class="gsp-focus-section">
        <div>
          <span>01</span>
          <h3>Appearance</h3>
          <p>Set the tone.</p>
        </div>
        <div>
          <Row label="Color mode">
            <Choice
              label="Color mode"
              value={props.draft.mode}
              options={["light", "dark"]}
              onChange={(mode) => props.update({ mode })}
            />
          </Row>
          <FontControls {...props} />
        </div>
      </section>
      <section class="gsp-focus-section">
        <div>
          <span>02</span>
          <h3>Workspace</h3>
          <p>Keep the essentials.</p>
        </div>
        <div>
          <ChromeControls {...props} />
        </div>
      </section>
    </div>
  );
}

function OtherSection({ category, draft, update }: ControlsProps & { category: Category }) {
  if (category === "terminal")
    return (
      <div class="gsp-other">
        <Group title="History" icon={Terminal}>
          <Row label="Scrollback" hint="Lines of history kept in each pane">
            <select
              aria-label="Scrollback"
              value={draft.scrollback}
              onChange={(event) => update({ scrollback: event.currentTarget.value })}
            >
              {["5,000 lines", "10,000 lines", "50,000 lines"].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </Row>
        </Group>
        <Group title="Reading comfort" icon={TextAa}>
          <FontControls draft={draft} update={update} />
        </Group>
        <Preview draft={draft} />
      </div>
    );
  return (
    <div class="gsp-other">
      <Group title="Your tools" icon={Robot}>
        {["Claude Code", "Codex", "Gemini CLI"].map((name) => (
          <Row key={name} label={name} hint="Example configuration">
            <span class="gsp-agent-ready">
              <DeckIcon icon={Check} size={14} />
              Available
            </span>
          </Row>
        ))}
      </Group>
      <Group title="Attention" icon={Bell}>
        <Row label="Agent notifications" hint="Know when an agent needs you">
          <Switch
            label="Agent notifications"
            checked={draft.notifications}
            onToggle={() => update({ notifications: !draft.notifications })}
          />
        </Row>
      </Group>
      <p class="gsp-example-note">Sample tools for style comparison.</p>
    </div>
  );
}

function Navigation({
  category,
  select,
}: {
  category: Category;
  select: (category: Category) => void;
}) {
  return (
    <nav class="gsp-nav" aria-label="Preview settings sections">
      {CATEGORIES.map((item) => (
        <button
          type="button"
          key={item.id}
          aria-current={category === item.id ? "page" : undefined}
          onClick={() => select(item.id)}
        >
          <DeckIcon icon={item.icon} size={16} />
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

function initialVariant(): Variant {
  const requested = new URLSearchParams(window.location.search).get("variant");
  return VARIANTS.find((variant) => variant.id === requested)?.id ?? "A";
}

function useVariant() {
  const variant = useSignal<Variant>(initialVariant());
  const select = (next: Variant) => {
    variant.value = next;
    const url = new URL(window.location.href);
    url.searchParams.set("variant", next);
    window.history.replaceState(null, "", url);
  };
  const cycle = (step: number) => {
    const index = VARIANTS.findIndex((item) => item.id === variant.value);
    select(VARIANTS[(index + step + VARIANTS.length) % VARIANTS.length].id);
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      const target = event.target;
      if (
        !(target instanceof Element) ||
        !target.closest(".gsp-study") ||
        target.closest("input, textarea, select, button, [contenteditable]")
      )
        return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      cycle(event.key === "ArrowLeft" ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    const onPop = () => {
      variant.value = initialVariant();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onPop);
    };
  }, []);
  return { variant, select, cycle };
}

function SharedShell({
  variant,
  category,
  draft,
  update,
}: ControlsProps & { variant: Variant; category: Signal<Category> }) {
  const active = CATEGORIES.find((item) => item.id === category.value) ?? CATEGORIES[0];
  const props = { draft, update };
  return (
    <>
      <header class="gsp-window-head">
        <span class="gsp-window-brand">
          <DeckIcon icon={Gear} size={16} />
          Deck <span>/ Settings</span>
        </span>
        <span>Style preview</span>
      </header>
      <div class="gsp-layout">
        <aside class="gsp-sidebar">
          <h2>Settings</h2>
          <p>Your workspace, your way.</p>
          <Navigation
            category={category.value}
            select={(next) => {
              category.value = next;
            }}
          />
          <span class="gsp-sidebar-foot">SPACEVIBE DECK</span>
        </aside>
        <main class="gsp-content">
          <header class="gsp-content-head">
            <div>
              <span class="gsp-eyebrow">PERSONALIZE YOUR WORKSPACE</span>
              <h2>{active.label}</h2>
              <p>
                {category.value === "appearance"
                  ? "A few thoughtful details. A better place to work."
                  : category.value === "terminal"
                    ? "A terminal that keeps up with your thinking."
                    : "The tools you work with, all in one place."}
              </p>
            </div>
            <span class="gsp-saved">
              <DeckIcon icon={Check} size={13} />
              Preview only
            </span>
          </header>
          {category.value !== "appearance" ? (
            <OtherSection category={category.value} {...props} />
          ) : variant === "A" ? (
            <VariantA {...props} />
          ) : variant === "B" ? (
            <VariantB {...props} />
          ) : (
            <VariantC {...props} />
          )}
        </main>
      </div>
    </>
  );
}

export function SettingsDirectionSection() {
  const { variant, select, cycle } = useVariant();
  const draft = useSignal<Draft>({ ...INITIAL });
  const category = useSignal<Category>("appearance");
  const update = (patch: Partial<Draft>) => {
    draft.value = { ...draft.value, ...patch };
  };
  const choice = VARIANTS.find((item) => item.id === variant.value) ?? VARIANTS[0];
  const Own = variant.value in OWN_FRAME ? OWN_FRAME[variant.value as keyof typeof OWN_FRAME] : null;
  const props = { draft: draft.value, update };
  return (
    <div class="gsp-study" tabIndex={-1}>
      <SectionHead
        title="Settings · style directions"
        blurb="Same preferences, six compositions. A–C share one shell; D–F each own the whole window."
      />
      <div class="gsp-direction-note">
        <span>
          {choice.id} / {choice.name}
        </span>
        <p>{choice.note}</p>
        <span>Style study · sample data</span>
      </div>
      <div
        class={`gsp-frame gsp-frame--${variant.value.toLowerCase()}`}
        data-mode={draft.value.mode}
      >
        {Own ? (
          <Own {...props} />
        ) : (
          <SharedShell variant={variant.value} category={category} {...props} />
        )}
      </div>
      <div class="gsp-switcher" aria-label="Compare Settings styles">
        <button type="button" aria-label="Previous style" onClick={() => cycle(-1)}>
          <DeckIcon icon={ArrowLeft} size={16} />
        </button>
        {VARIANTS.map((item) => (
          <button
            type="button"
            key={item.id}
            aria-pressed={variant.value === item.id}
            onClick={() => select(item.id)}
          >
            <span>{item.id}</span>
            {item.name}
          </button>
        ))}
        <button type="button" aria-label="Next style" onClick={() => cycle(1)}>
          <DeckIcon icon={ArrowRight} size={16} />
        </button>
      </div>
    </div>
  );
}
