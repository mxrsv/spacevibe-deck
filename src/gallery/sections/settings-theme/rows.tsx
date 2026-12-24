import type { ComponentChildren } from "preact";
import { useSignal, useSignalEffect } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { ArrowCounterClockwise } from "@phosphor-icons/react";
import { DeckIcon, ROW_ICON } from "../../../ui/controls/deck-icon";
import { entriesOnPage, entry, searchRegistry } from "./registry";
import {
  PAGES,
  focusTarget,
  isChanged,
  resetPrefs,
  searchQuery,
  type PageId,
  type PrefId,
} from "./state";

/*
 * The mock's row grammar. Built on the shipping `cfg-row` classes and the
 * redesign prototype's value controls (Switch, Choice, Step, TextValue, Action,
 * Group are imported from ../settings-redesign/primitives by pages); this file
 * adds the registry-driven parts: search highlight, changed mark, reset,
 * deep-link flash (SET-1..4).
 */

const terms = (): readonly string[] =>
  searchQuery.value
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 0);

/** Wraps the matching part of `text` in <mark> while a search is active. */
export function Highlight({ text }: { readonly text: string }) {
  const active = terms();
  if (active.length === 0) return <>{text}</>;
  const escaped = active.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(${escaped.join("|")})`, "ig"));
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} class="stm-mark">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

function matchedIds(): ReadonlySet<string> | null {
  if (searchQuery.value.trim() === "") return null;
  return new Set(searchRegistry(searchQuery.value).map((e) => e.id));
}

interface RowProps {
  /** Registry id: label, changed mark, reset and deep link come from it. */
  readonly id: string;
  readonly label?: string;
  readonly desc?: string;
  /** A quiet tag after the label, e.g. "new sessions". */
  readonly tag?: string;
  /** For rows with no stored pref (per-project overrides): the page decides. */
  readonly changed?: boolean;
  readonly children: ComponentChildren;
}

export function Row({ id, label, desc, tag, changed: changedProp, children }: RowProps) {
  const e = entry(id);
  const flash = useSignal(false);
  const ref = useRef<HTMLDivElement>(null);
  const changedPrefs = (e?.prefs ?? []).filter((p) => isChanged(p));
  const changed = changedProp ?? changedPrefs.length > 0;
  const matches = matchedIds();
  const dimmed = matches !== null && !matches.has(id);
  const shown = label ?? e?.label ?? id;

  useSignalEffect(() => {
    const target = focusTarget.value;
    if (target === null || target.id !== id) return;
    const reveal = setTimeout(() => {
      ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      ref.current
        ?.querySelector<HTMLElement>("button, input, select, [tabindex]")
        ?.focus({ preventScroll: true });
      flash.value = true;
    }, 60);
    const done = setTimeout(() => {
      flash.value = false;
    }, 1460);
    return () => {
      clearTimeout(reveal);
      clearTimeout(done);
    };
  });

  return (
    <div
      ref={ref}
      id={`stm-${id}`}
      class={`cfg-row srd-row ${changed ? "is-modified" : ""} ${flash.value ? "is-flash" : ""} ${dimmed ? "stm-dim" : ""}`}
    >
      <div class="cfg-row__key">
        <span class="cfg-row__label">
          <Highlight text={shown} />
          {changed && <span class="srd-dot" title="Changed from default" aria-label="changed" />}
        </span>
        {desc !== undefined && <span class="cfg-row__desc">{desc}</span>}
        {tag !== undefined && <span class="srd-tag">{tag}</span>}
      </div>
      <div class="cfg-row__value">
        {children}
        {changed && (
          <button
            type="button"
            class="cfg-clear srd-reset"
            aria-label={`Reset ${shown} to default`}
            title="Reset to default"
            onClick={() => resetPrefs(changedPrefs as readonly PrefId[])}
          >
            <DeckIcon icon={ArrowCounterClockwise} size={ROW_ICON} />
          </button>
        )}
      </div>
    </div>
  );
}

/** Pref ids on a page that differ from default. */
export function changedOnPage(page: PageId): readonly PrefId[] {
  const seen = new Set<PrefId>();
  for (const e of entriesOnPage(page)) for (const p of e.prefs ?? []) if (isChanged(p)) seen.add(p);
  return [...seen];
}

/** Title, lede, and "N changed · Reset page" (confirm in place, FBK-3: names the scope). */
export function PageIntro({ page }: { readonly page: PageId }) {
  const info = PAGES.find((p) => p.id === page) ?? PAGES[0];
  const changed = changedOnPage(page);
  const armed = useSignal(false);
  useEffect(() => {
    if (!armed.value) return;
    const t = setTimeout(() => {
      armed.value = false;
    }, 4000);
    return () => clearTimeout(t);
  }, [armed.value]);
  return (
    <header class="settings-screen__intro srd-intro">
      <div>
        <h2 class="settings-screen__title">{info.label}</h2>
        <p class="settings-screen__lede">{info.lede}</p>
      </div>
      {changed.length > 0 && (
        <div class="srd-intro__changed">
          <span class="srd-dot" aria-hidden="true" />
          <span>{changed.length} changed</span>
          <button
            type="button"
            class={`cfg-btn ${armed.value ? "cfg-btn--danger" : ""}`}
            title={`Resets only this page's ${changed.length} settings`}
            onClick={() => {
              if (armed.value) {
                resetPrefs(changed);
                armed.value = false;
                return;
              }
              armed.value = true;
            }}
          >
            {armed.value ? `Reset ${changed.length}?` : "Reset page"}
          </button>
        </div>
      )}
    </header>
  );
}
