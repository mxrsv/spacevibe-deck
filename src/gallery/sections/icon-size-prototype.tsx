/**
 * PROTOTYPE — compare current / 24px / 26px navigation icons on the existing
 * chrome route (?prototype=icons&variant=current|24|26). Only gallery CSS
 * changes icon geometry; production DeckIcon and its size contract stay intact.
 * Delete or absorb after the owner chooses a size. All actions are simulated.
 */
import { ArrowLeft, ArrowRight, Plus, X } from "@phosphor-icons/react";
import { useEffect, useState } from "preact/hooks";
import { DEFAULT_SETTINGS, SIDEBAR_WIDTH_MIN } from "../../settings/settings-schema";
import { DeckIcon, CHROME_ICON } from "../../ui/controls/deck-icon";
import { DesktopChrome } from "../../ui/desktop-chrome";
import { DockTabs } from "../../ui/dock/dock-tabs";
import { DOCK_TABS, type DockTabId } from "../../ui/dock/dock-tab-registry";
import { SidebarActions } from "../../ui/sidebar-actions";
import { SectionHead, Specimen } from "../specimen";
import "./icon-size-prototype.css";

const VARIANTS = ["current", "24", "26"] as const;
type Variant = (typeof VARIANTS)[number];
const VARIANT_LABELS: Record<Variant, string> = {
  current: "Current · 15–16px",
  "24": "A · 24px",
  "26": "B · 26px",
};
const PREVIEW_FILES = ["src", "electron", "docs", "package.json", "README.md"];
const TERMINAL_COPY =
  "$ claude\n\nReviewing the terminal layout…\n\n  ✓ Read the workspace settings\n  ✓ Keep terminal text at 13px\n  → Compare the navigation controls\n\nNo files changed.\n\n❯ ";

function readVariant(): Variant {
  const value = new URLSearchParams(window.location.search).get("variant");
  return VARIANTS.find((variant) => variant === value) ?? "24";
}

function variantAt(current: Variant, direction: number): Variant {
  return VARIANTS[(VARIANTS.indexOf(current) + direction + VARIANTS.length) % VARIANTS.length];
}

function setVariantUrl(variant: Variant): void {
  const url = new URL(window.location.href);
  url.searchParams.set("variant", variant);
  window.history.replaceState(null, "", url);
}

/** Local state only: the real controls keep their tooltips and focus treatment. */
export function IconSizePrototype() {
  const [variant, setVariant] = useState<Variant>(readVariant);
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SETTINGS.sidebarWidth);
  const [active, setActive] = useState<DockTabId>("explorer");
  const [notice, setNotice] = useState("File explorer preview");

  useEffect(() => {
    setVariantUrl(variant);
  }, [variant]);

  useEffect(() => {
    const onPopState = (): void => setVariant(readVariant());
    const onKey = (event: KeyboardEvent): void => {
      // Do not take arrows from a focused control, menu or editable surface.
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        document.activeElement !== document.body ||
        (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
      ) {
        return;
      }
      event.preventDefault();
      setVariant((current) => variantAt(current, event.key === "ArrowRight" ? 1 : -1));
    };
    window.addEventListener("popstate", onPopState);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const selectPanel = (id: DockTabId): void => {
    setActive(id);
    setNotice(`${DOCK_TABS.find((item) => item.id === id)?.label ?? id} preview`);
  };
  const actionPreview = (label: string): void => setNotice(`${label} selected · preview only`);

  return (
    <div class="gx-icon-size" id="icon-size-prototype" data-variant={variant}>
      <SectionHead
        title="Navigation icon size · prototype"
        blurb="Same controls, colors and text. Compare current icons with 24px and 26px navigation icons in 36px targets. Small actions stay secondary. Nothing is saved to the app."
      />
      <div class="gx-icon-size__controls">
        <div role="group" aria-label="Icon size variant">
          {VARIANTS.map((choice) => (
            <button
              key={choice}
              type="button"
              aria-pressed={variant === choice}
              onClick={() => setVariant(choice)}
            >
              {VARIANT_LABELS[choice]}
            </button>
          ))}
        </div>
        <label>
          Sidebar width
          <select
            value={sidebarWidth}
            onChange={(event) => setSidebarWidth(Number(event.currentTarget.value))}
          >
            <option value={DEFAULT_SETTINGS.sidebarWidth}>
              {DEFAULT_SETTINGS.sidebarWidth}px · default
            </option>
            <option value={SIDEBAR_WIDTH_MIN}>{SIDEBAR_WIDTH_MIN}px · compact</option>
          </select>
        </label>
      </div>
      <p class="gx-icon-size__readout" aria-live="polite">
        {VARIANT_LABELS[variant]} ·{" "}
        {variant === "current"
          ? "original targets"
          : "36px navigation targets · 16px actions in 28px targets"}{" "}
        · terminal 13px
      </p>
      <Specimen
        name="Workspace context"
        note="Real SidebarActions and DockTabs. Workspace content and actions are simulated. Hover or Tab to inspect tooltips and focus."
        surface="none"
      >
        <div class="gx-icon-size__scroll">
          <div class="gx-icon-size__shell" style={{ "--sidebar-w": `${sidebarWidth}px` }}>
            <DesktopChrome
              sidebar
              sidebarToggle={<span class="gx-icon-size__brand">Deck</span>}
              toolbar={null}
              topTabs={null}
              status={null}
              onMacTitlebarDoubleClick={() => {}}
              sidebarNavigation={
                <aside class="gx-icon-size__sidebar">
                  <div class="gx-icon-size__projects">
                    <h2>spacevibe-deck</h2>
                    <p>main</p>
                    <div class="gx-icon-size__session is-active">
                      Review terminal layout <span>Working</span>
                    </div>
                    <div class="gx-icon-size__session">
                      Polish navigation <span>Ready</span>
                    </div>
                    <h2>spacevibe-bench</h2>
                    <p>feat/model-catalog</p>
                    <div class="gx-icon-size__session">
                      Update model catalog <span>Needs you</span>
                    </div>
                  </div>
                  <SidebarActions
                    sessionsAvailable
                    promptsOpen={false}
                    promptsUnavailable={null}
                    onOpenExplorer={() => selectPanel("explorer")}
                    onOpenUsage={() => selectPanel("usage")}
                    onOpenSessions={() => selectPanel("sessions")}
                    onOpenSettings={() => actionPreview("Settings")}
                    onOpenBrowser={() => actionPreview("Browser")}
                    onOpenPrompts={() => actionPreview("Prompts")}
                  />
                </aside>
              }
              stage={
                <main class="gx-icon-size__stage">
                  <header class="gx-icon-size__strip">
                    <span>Review terminal layout</span>
                    <div class="gx-icon-size__secondary">
                      <button
                        type="button"
                        class="iconbtn"
                        aria-label="New terminal preview"
                        title="New terminal"
                        onClick={() => actionPreview("New terminal")}
                      >
                        <DeckIcon icon={Plus} size={CHROME_ICON} />
                      </button>
                      <button
                        type="button"
                        class="iconbtn"
                        aria-label="Close terminal preview"
                        title="Close terminal"
                        onClick={() => actionPreview("Close terminal")}
                      >
                        <DeckIcon icon={X} size={CHROME_ICON} />
                      </button>
                    </div>
                  </header>
                  <div class="gx-icon-size__body">
                    <pre class="gx-icon-size__terminal">{TERMINAL_COPY}</pre>
                    <aside class="gx-icon-size__panel">
                      <header>
                        <DockTabs items={DOCK_TABS} active={active} onSelect={selectPanel} />
                      </header>
                      <div class="gx-icon-size__panel-content">
                        <h2>{DOCK_TABS.find((item) => item.id === active)?.label}</h2>
                        {active === "explorer" && (
                          <ul>
                            {PREVIEW_FILES.map((name) => (
                              <li key={name}>{name}</li>
                            ))}
                          </ul>
                        )}
                        {active === "usage" && (
                          <>
                            <p>Claude · this session</p>
                            <strong>124,820 tokens</strong>
                            <p>Input 98,420 · Output 26,400</p>
                          </>
                        )}
                        {active === "sessions" && (
                          <>
                            <p>Review terminal layout</p>
                            <p>Today · Claude</p>
                            <hr />
                            <p>Polish navigation</p>
                            <p>Today · Codex</p>
                          </>
                        )}
                      </div>
                    </aside>
                  </div>
                </main>
              }
            />
          </div>
        </div>
      </Specimen>
      <p class="gx-icon-size__readout" role="status">
        {notice}
      </p>
      <p class="gx-icon-size__readout">
        At compact width, larger tools wrap instead of shrinking their targets. The extra row is
        part of the trade-off to review.
      </p>
      <nav class="gx-icon-size__switcher" aria-label="Prototype variants">
        <button
          type="button"
          aria-label="Previous icon variant"
          onClick={() => setVariant((current) => variantAt(current, -1))}
        >
          <DeckIcon icon={ArrowLeft} />
        </button>
        <span>{VARIANT_LABELS[variant]}</span>
        <button
          type="button"
          aria-label="Next icon variant"
          onClick={() => setVariant((current) => variantAt(current, 1))}
        >
          <DeckIcon icon={ArrowRight} />
        </button>
      </nav>
    </div>
  );
}
