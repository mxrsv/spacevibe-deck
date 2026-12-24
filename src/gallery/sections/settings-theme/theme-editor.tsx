import { useSignal } from "@preact/signals";
import { useRef } from "preact/hooks";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { DeckIcon, ROW_ICON } from "../../../ui/controls/deck-icon";
import { ContrastReport } from "./contrast-report";
import { draft } from "./state";
import { AnsiGrid, EditorHeader } from "./theme-editor-parts";
import { ThemeStage } from "./theme-stage";
import { TokenRow, revealRequest, tokenDomId } from "./token-row";
import {
  EDITOR_KEYS,
  SYNTAX_KEYS,
  TERMINAL_KEYS,
  UI_GROUPS,
  tokenLabel,
  type AnsiName,
  type TokenGroup,
  type TokenRef,
} from "./tokens";
import "./theme-editor.css";

type Tab = "chrome" | "terminal" | "editor";
const TABS: readonly { readonly id: Tab; readonly label: string }[] = [
  { id: "chrome", label: "Chrome" },
  { id: "terminal", label: "Terminal" },
  { id: "editor", label: "Editor" },
];

const tabPanelId = (t: Tab): string => `stm-editor-panel-${t}`;

function Section({
  title,
  group,
  keys,
  query,
}: {
  readonly title: string;
  readonly group: TokenGroup;
  readonly keys: readonly string[];
  readonly query: string;
}) {
  const q = query.trim().toLowerCase();
  const shown = keys.filter(
    (k) => q === "" || tokenLabel(k).toLowerCase().includes(q) || k.toLowerCase().includes(q),
  );
  if (shown.length === 0) return null;
  return (
    <section class="stm-editor-group" aria-label={title}>
      <h3 class="stm-editor-h">{title}</h3>
      {shown.map((key) => (
        <TokenRow key={key} tokenRef={{ group, key }} />
      ))}
    </section>
  );
}

function TabPanel({ tab, query }: { readonly tab: Tab; readonly query: string }) {
  const ansi = useSignal<AnsiName>("red");
  if (tab === "chrome") {
    return (
      <>
        {UI_GROUPS.map((g) => (
          <Section key={g.label} title={g.label} group="ui" keys={g.keys} query={query} />
        ))}
      </>
    );
  }
  if (tab === "terminal") {
    return (
      <>
        <Section title="Terminal" group="terminal" keys={TERMINAL_KEYS} query={query} />
        <section class="stm-editor-group" aria-label="ANSI colours">
          <h3 class="stm-editor-h">ANSI colours</h3>
          <AnsiGrid selected={ansi.value} onSelect={(n) => (ansi.value = n)} query={query} />
          <TokenRow tokenRef={{ group: "ansi", key: ansi.value }} />
        </section>
      </>
    );
  }
  return (
    <>
      <Section title="Editor" group="editor" keys={EDITOR_KEYS} query={query} />
      <Section title="Syntax" group="syntax" keys={SYNTAX_KEYS} query={query} />
    </>
  );
}

/** Which tab a token lives on, so "Show token" can switch to it. */
const tabOf = (ref: TokenRef): Tab =>
  ref.group === "ui"
    ? "chrome"
    : ref.group === "editor" || ref.group === "syntax"
      ? "editor"
      : "terminal";

export function ThemeEditor() {
  const tab = useSignal<Tab>("chrome");
  const query = useSignal("");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  if (draft.value === null) return null;

  const reveal = (ref: TokenRef): void => {
    tab.value = tabOf(ref);
    query.value = "";
    revealRequest.value = { id: tokenDomId(ref), nonce: Date.now() };
  };
  const onTabKey = (e: KeyboardEvent, i: number): void => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (step === 0) return;
    e.preventDefault();
    const next = (i + step + TABS.length) % TABS.length;
    tab.value = TABS[next].id;
    tabRefs.current[next]?.focus();
  };

  return (
    <div class="stm-editor">
      <EditorHeader />
      <p class="stm-editor-note">
        Built-in themes are read-only. This is a copy you can change freely.
      </p>
      <div class="stm-editor-body">
        <div class="stm-editor-main">
          <div class="stm-editor-bar">
            <div class="stm-editor-tabs" role="tablist" aria-label="Token groups">
              {TABS.map((t, i) => (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`stm-editor-tab-${t.id}`}
                  aria-selected={tab.value === t.id}
                  aria-controls={tabPanelId(t.id)}
                  tabIndex={tab.value === t.id ? 0 : -1}
                  class={`stm-editor-tab ${tab.value === t.id ? "is-active" : ""}`}
                  onClick={() => (tab.value = t.id)}
                  onKeyDown={(e) => onTabKey(e, i)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <label class="stm-editor-search" title="Filter tokens in this tab">
              <DeckIcon icon={MagnifyingGlass} size={ROW_ICON} />
              <input
                type="search"
                value={query.value}
                placeholder="Filter tokens"
                aria-label="Filter tokens"
                autocomplete="off"
                spellcheck={false}
                onInput={(e) => (query.value = e.currentTarget.value)}
              />
            </label>
          </div>
          <div
            role="tabpanel"
            id={tabPanelId(tab.value)}
            aria-labelledby={`stm-editor-tab-${tab.value}`}
            class="stm-editor-panel"
          >
            <TabPanel tab={tab.value} query={query.value} />
          </div>
        </div>
        <aside class="stm-editor-side" aria-label="Preview and contrast">
          <ThemeStage focus={tab.value === "chrome" ? "all" : tab.value} />
          <ContrastReport onReveal={reveal} />
        </aside>
      </div>
    </div>
  );
}
