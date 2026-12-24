import type { RefObject } from "preact";
import { useEffect, useLayoutEffect, useRef } from "preact/hooks";
import {
  ArrowSquareOut,
  Bell,
  CaretLeft,
  Check,
  FolderSimple,
  Keyboard,
  MagnifyingGlass,
  Palette,
  TextAa,
  Warning,
  X,
  type Icon,
} from "@phosphor-icons/react";
import { DeckIcon, ROW_ICON } from "../../../ui/controls/deck-icon";
import { PAGE_COMPONENTS } from "./pages";
import { searchRegistry } from "./registry";
import { changedOnPage } from "./rows";
import {
  PAGES,
  activePage,
  activeTheme,
  confirmRequest,
  draft,
  dismissToast,
  focusTarget,
  frameWidth,
  look,
  retrySave,
  saveStatus,
  searchQuery,
  toasts,
  type PageId,
} from "./state";
import { applyTheme } from "./tokens";

/*
 * The frame: header, rail (search over page tabs), one scrolling document,
 * toasts and the confirmation dialog. It owns its theme (applyTheme sets every
 * stored value on the frame element), so the whole chrome re-tints when the
 * theme changes or a token is edited.
 */

const PANEL_ID = "stm-panel";
const FRAME_PX = { wide: 1080, narrow: 640 } as const;
const TARGET_LINGER_MS = 2000;

function HeaderStatus() {
  const s = saveStatus.value;
  return (
    <div class="srd-save" role="status" aria-live="polite">
      {s.kind === "saving" && <span>Saving…</span>}
      {s.kind === "saved" && (
        <span class="srd-save__ok">
          <DeckIcon icon={Check} size={ROW_ICON} />
          Saved
        </span>
      )}
      {s.kind === "failed" && (
        <>
          <span class="srd-save__error">Couldn't save</span>
          <button type="button" class="cfg-btn" onClick={retrySave}>
            Try again
          </button>
        </>
      )}
    </div>
  );
}

function SearchField({ inputRef }: { readonly inputRef: RefObject<HTMLInputElement> }) {
  const query = searchQuery.value;
  return (
    <div class="srd-search-slot">
      <label class={`srd-search ${query === "" ? "" : "has-query"}`} title="Search settings (⌘F)">
        <DeckIcon icon={MagnifyingGlass} size={ROW_ICON} />
        <input
          ref={inputRef}
          type="search"
          value={query}
          placeholder="Search settings"
          aria-label="Search settings"
          autocomplete="off"
          spellcheck={false}
          onInput={(e) => {
            searchQuery.value = e.currentTarget.value;
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && query !== "") {
              e.preventDefault();
              searchQuery.value = "";
            }
          }}
        />
      </label>
    </div>
  );
}

/** SET-2: while a query is active the tabs that match carry a count; the rest recede. */
function PageTabs() {
  const hits = searchRegistry(searchQuery.value);
  const searching = searchQuery.value.trim() !== "";
  const count = (id: PageId): number => hits.filter((h) => h.page === id).length;
  const onKeyDown = (e: KeyboardEvent): void => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const from = Math.max(
      PAGES.findIndex((p) => p.id === activePage.value),
      0,
    );
    activePage.value =
      PAGES[(from + (e.key === "ArrowDown" ? 1 : -1) + PAGES.length) % PAGES.length].id;
  };
  return (
    <div
      class="settings-nav__list"
      role="tablist"
      aria-orientation="vertical"
      onKeyDown={onKeyDown}
    >
      {PAGES.map((page) => {
        const active = page.id === activePage.value;
        const n = count(page.id);
        return (
          <button
            key={page.id}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={PANEL_ID}
            tabIndex={active ? 0 : -1}
            class={`settings-nav__item ${active ? "is-active" : ""} ${searching && n === 0 ? "stm-dim" : ""}`}
            onClick={() => {
              activePage.value = page.id;
            }}
          >
            <span class="settings-nav__label">{page.label}</span>
            {searching && n > 0 && <span class="stm-count">{n}</span>}
            {!searching && changedOnPage(page.id).length > 0 && (
              <span class="srd-dot" role="img" aria-label="has changes" />
            )}
          </button>
        );
      })}
    </div>
  );
}

const REF_ICON = 16;
const REF_GROUPS: readonly { label: string; pages: readonly { id: PageId; icon: Icon }[] }[] = [
  {
    label: "Personal",
    pages: [
      { id: "appearance", icon: Palette },
      { id: "notifications", icon: Bell },
    ],
  },
  {
    label: "Editor & Workflow",
    pages: [
      { id: "typography", icon: TextAa },
      { id: "shortcuts", icon: Keyboard },
      { id: "projects", icon: FolderSimple },
    ],
  },
];

/** The reference layout: Back, title, search, grouped icon list, docs link; no separate header bar. */
function RefNav({ inputRef }: { readonly inputRef: RefObject<HTMLInputElement> }) {
  const hits = searchRegistry(searchQuery.value);
  const searching = searchQuery.value.trim() !== "";
  return (
    <nav class="stm-ref-nav" aria-label="Settings">
      <button type="button" class="stm-ref-back" title="Back to Deck (Esc)">
        <DeckIcon icon={CaretLeft} size={REF_ICON} />
        Back
      </button>
      <h1 class="stm-ref-title">Settings</h1>
      <label class="stm-ref-search">
        <DeckIcon icon={MagnifyingGlass} size={REF_ICON} />
        <input
          ref={inputRef}
          type="search"
          value={searchQuery.value}
          placeholder="Search settings…"
          aria-label="Search settings"
          autocomplete="off"
          spellcheck={false}
          onInput={(e) => {
            searchQuery.value = e.currentTarget.value;
          }}
        />
      </label>
      <div class="stm-ref-groups" role="tablist" aria-orientation="vertical">
        {REF_GROUPS.map((group) => (
          <div key={group.label} class="stm-ref-group">
            <h2 class="stm-ref-group__label">{group.label}</h2>
            {group.pages.map(({ id, icon }) => {
              const page = PAGES.find((p) => p.id === id);
              const n = hits.filter((h) => h.page === id).length;
              const active = id === activePage.value;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={PANEL_ID}
                  class={`stm-ref-item ${active ? "is-active" : ""} ${searching && n === 0 ? "stm-dim" : ""}`}
                  onClick={() => {
                    activePage.value = id;
                  }}
                >
                  <DeckIcon icon={icon} size={REF_ICON} />
                  <span>{page?.label}</span>
                  {searching && n > 0 && <span class="stm-count">{n}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <a class="stm-ref-docs" href="#docs" onClick={(e) => e.preventDefault()}>
        <DeckIcon icon={ArrowSquareOut} size={REF_ICON} />
        Documentation
      </a>
    </nav>
  );
}

function ResultsLine() {
  const query = searchQuery.value.trim();
  if (query === "") return null;
  const n = searchRegistry(query).length;
  return (
    <div class="stm-results" role="status">
      <span>
        {n === 0
          ? `No setting matches “${query}”`
          : `${n} result${n === 1 ? "" : "s"} for “${query}”`}
      </span>
      <button
        type="button"
        class="stm-results__clear"
        onClick={() => {
          searchQuery.value = "";
        }}
      >
        Clear
      </button>
    </div>
  );
}

function Toasts() {
  if (toasts.value.length === 0) return null;
  return (
    <div class="stm-toasts" role="region" aria-label="Notifications">
      {toasts.value.map((t) => (
        <div
          key={t.id}
          class={`stm-toast stm-toast--${t.kind}`}
          role={t.kind === "error" ? "alert" : "status"}
        >
          {t.kind === "warning" || t.kind === "error" ? (
            <DeckIcon icon={Warning} size={ROW_ICON} />
          ) : null}
          <div class="stm-toast__text">
            <strong>{t.title}</strong>
            {t.body !== undefined && <span>{t.body}</span>}
          </div>
          <button
            type="button"
            class="stm-toast__x"
            aria-label="Dismiss"
            onClick={() => dismissToast(t.id)}
          >
            <DeckIcon icon={X} size={ROW_ICON} />
          </button>
        </div>
      ))}
    </div>
  );
}

function ConfirmDialog() {
  const req = confirmRequest.value;
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (req !== null) confirmRef.current?.focus();
  }, [req]);
  if (req === null) return null;
  const close = (): void => {
    confirmRequest.value = null;
  };
  return (
    <div class="stm-scrim" onClick={close}>
      <div
        class="stm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-label={req.title}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") close();
        }}
      >
        <h3>{req.title}</h3>
        <p>{req.body}</p>
        {req.lists !== undefined && (
          <ul>
            {req.lists.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        <div class="stm-dialog__actions">
          <button type="button" class="cfg-btn" onClick={close}>
            Cancel
          </button>
          <button
            ref={confirmRef}
            type="button"
            class={`cfg-btn ${req.danger === true ? "cfg-btn--danger" : ""}`}
            onClick={() => {
              req.onConfirm();
              close();
            }}
          >
            {req.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SettingsThemeFrame() {
  const frameRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const page = activePage.value;
  const Page = PAGE_COMPONENTS[page];
  const theme = activeTheme.value;
  const query = searchQuery.value;

  useLayoutEffect(() => {
    if (frameRef.current !== null) applyTheme(frameRef.current.style, theme);
  }, [theme]);

  // SET-2: a query whose matches are all on other pages moves to the first such page.
  useEffect(() => {
    const hits = searchRegistry(query);
    if (hits.length > 0 && !hits.some((h) => h.page === activePage.peek()))
      activePage.value = hits[0].page;
  }, [query]);

  const nonce = focusTarget.value?.nonce;
  useEffect(() => {
    if (nonce === undefined) return;
    const t = setTimeout(() => {
      if (focusTarget.peek()?.nonce === nonce) focusTarget.value = null;
    }, TARGET_LINGER_MS);
    return () => clearTimeout(t);
  }, [nonce]);

  useEffect(() => {
    if (scrollRef.current !== null && focusTarget.peek() === null) scrollRef.current.scrollTop = 0;
  }, [page]);

  return (
    <div
      ref={frameRef}
      class={`srd-frame stm-frame ${draft.value === null ? "" : "stm-frame--editing"} ${look.value === "reference" ? "stm-look-ref" : ""}`}
      style={{ width: `min(100%, ${FRAME_PX[frameWidth.value]}px)` }}
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "f") {
          e.preventDefault();
          searchRef.current?.focus();
          searchRef.current?.select();
        }
      }}
    >
      {look.value === "reference" && (
        <div class="stm-ref-status">
          <HeaderStatus />
        </div>
      )}
      <header class="srd-head">
        <button type="button" class="settings-screen__back" title="Back to Deck (Esc)">
          <DeckIcon icon={CaretLeft} size={ROW_ICON} />
          Back
        </button>
        <div class="srd-remote" />
        <HeaderStatus />
      </header>
      <div class="srd-body">
        {look.value === "reference" ? (
          <RefNav inputRef={searchRef} />
        ) : (
          <nav class="settings-nav srd-rail" aria-label="Settings">
            <SearchField inputRef={searchRef} />
            <PageTabs />
          </nav>
        )}
        <section
          ref={scrollRef}
          id={PANEL_ID}
          class="srd-scroll"
          role="tabpanel"
          aria-label={PAGES.find((p) => p.id === page)?.label}
        >
          <ResultsLine />
          <div class="srd-doc">
            <fieldset class="settings-screen__fields settings-screen__fields--studio srd-fields">
              <Page />
            </fieldset>
          </div>
        </section>
      </div>
      <Toasts />
      <ConfirmDialog />
    </div>
  );
}
