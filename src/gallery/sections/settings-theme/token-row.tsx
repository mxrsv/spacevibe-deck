import { signal, useSignal, useSignalEffect } from "@preact/signals";
import { useRef } from "preact/hooks";
import { ArrowCounterClockwise } from "@phosphor-icons/react";
import { DeckIcon, ROW_ICON } from "../../../ui/controls/deck-icon";
import { draft } from "./state";
import { draftBase } from "./theme-editor-state";
import { hasAlpha, isHex, opaque, readToken, tokenLabel, withToken, type TokenRef } from "./tokens";

/*
 * One editable token: label, swatch (native colour input overlaid, DL-1.4), hex
 * field that commits on blur or Enter, optional alpha %, changed dot and reset.
 * An invalid hex stays in the field with an inline message; it is never reverted.
 */

const HEX_MESSAGE = "Use #rrggbb or #rrggbbaa";

/** The row the contrast panel asked to reveal; `nonce` re-fires the same id. */
export const revealRequest = signal<{ readonly id: string; readonly nonce: number } | null>(null);

export const tokenDomId = (ref: TokenRef): string => `stm-token-${ref.group}-${ref.key}`;

function setDraftToken(ref: TokenRef, value: string): void {
  if (draft.value !== null) draft.value = withToken(draft.value, ref, value);
}

const toAlphaPct = (hex: string): number => Math.round((parseInt(hex.slice(7, 9), 16) / 255) * 100);
const fromAlphaPct = (pct: number): string =>
  Math.round((Math.min(100, Math.max(0, pct)) / 100) * 255)
    .toString(16)
    .padStart(2, "0");

export function TokenRow({
  tokenRef,
  label,
}: {
  readonly tokenRef: TokenRef;
  readonly label?: string;
}) {
  const theme = draft.value;
  const base = draftBase.value;
  const rowRef = useRef<HTMLDivElement>(null);
  const flash = useSignal(false);
  const typed = useSignal<string | null>(null);
  const value = theme === null ? "#000000" : readToken(theme, tokenRef);
  const baseValue = base === null ? value : readToken(base, tokenRef);
  const changed = value.toLowerCase() !== baseValue.toLowerCase();
  const text = typed.value ?? value;
  const invalid = typed.value !== null && !isHex(typed.value);
  const name = label ?? tokenLabel(tokenRef.key);
  const id = tokenDomId(tokenRef);

  useSignalEffect(() => {
    const target = revealRequest.value;
    if (target === null || target.id !== id) return;
    const reveal = setTimeout(() => {
      rowRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      rowRef.current
        ?.querySelector<HTMLInputElement>("input[type=text]")
        ?.focus({ preventScroll: true });
      flash.value = true;
    }, 80);
    const done = setTimeout(() => {
      flash.value = false;
    }, 1500);
    return () => {
      clearTimeout(reveal);
      clearTimeout(done);
    };
  });

  const commit = (): void => {
    const next = typed.value;
    if (next === null) return;
    const hex = next.trim().startsWith("#") ? next.trim() : `#${next.trim()}`;
    if (!isHex(hex)) {
      typed.value = hex;
      return;
    }
    setDraftToken(tokenRef, hex.toLowerCase());
    typed.value = null;
  };

  return (
    <div
      ref={rowRef}
      id={id}
      class={`stm-editor-row srd-row ${flash.value ? "is-flash" : ""} ${changed ? "is-changed" : ""}`}
    >
      <span class="stm-editor-row__label">
        {name}
        {changed && (
          <span
            class="srd-dot"
            role="img"
            aria-label="changed"
            title="Changed from the saved version"
          />
        )}
      </span>
      <label class="stm-editor-swatch" title={`Pick ${name}`}>
        <span class="stm-editor-swatch__fill" style={{ background: value }} />
        <input
          type="color"
          aria-label={`${name} colour`}
          value={opaque(value)}
          onInput={(e) =>
            setDraftToken(
              tokenRef,
              `${e.currentTarget.value}${hasAlpha(value) ? value.slice(7) : ""}`,
            )
          }
        />
      </label>
      <input
        type="text"
        class={`stm-editor-hex ${invalid ? "is-invalid" : ""}`}
        aria-label={`${name} hex`}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-err` : undefined}
        value={text}
        spellcheck={false}
        autocomplete="off"
        onInput={(e) => {
          typed.value = e.currentTarget.value;
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") typed.value = null;
        }}
      />
      {hasAlpha(value) ? (
        <label class="stm-editor-alpha" title="Opacity">
          <input
            type="number"
            min={0}
            max={100}
            aria-label={`${name} opacity percent`}
            value={toAlphaPct(value)}
            onChange={(e) => {
              const pct = Number(e.currentTarget.value);
              if (Number.isFinite(pct))
                setDraftToken(tokenRef, `${value.slice(0, 7)}${fromAlphaPct(pct)}`);
            }}
          />
          <span aria-hidden="true">%</span>
        </label>
      ) : (
        <span />
      )}
      <button
        type="button"
        class="cfg-clear stm-editor-reset"
        aria-label={`Reset ${name}`}
        title="Reset to saved"
        hidden={!changed}
        onClick={() => {
          typed.value = null;
          setDraftToken(tokenRef, baseValue);
        }}
      >
        <DeckIcon icon={ArrowCounterClockwise} size={ROW_ICON} />
      </button>
      {invalid && (
        <span id={`${id}-err`} class="stm-editor-row__error" role="alert">
          {HEX_MESSAGE}
        </span>
      )}
    </div>
  );
}
