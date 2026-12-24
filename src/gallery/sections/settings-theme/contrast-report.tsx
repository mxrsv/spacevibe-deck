import { Check, Warning } from "@phosphor-icons/react";
import { DeckIcon, ROW_ICON } from "../../../ui/controls/deck-icon";
import { draft } from "./state";
import { contrastWarnings, tokenLabel, type TokenRef } from "./tokens";

/** THM-10: text tones below their floor. Reports only; never auto-fixes. */
export function ContrastReport({ onReveal }: { readonly onReveal: (ref: TokenRef) => void }) {
  const theme = draft.value;
  const warnings = theme === null ? [] : contrastWarnings(theme);
  return (
    <section class="stm-editor-contrast" aria-label="Contrast">
      <h3 class="stm-editor-h">Contrast</h3>
      {warnings.length === 0 ? (
        <p class="stm-editor-contrast__ok">
          <DeckIcon icon={Check} size={ROW_ICON} />
          All text tones meet their floors
        </p>
      ) : (
        <ul class="stm-editor-contrast__list">
          {warnings.map((w) => (
            <li key={w.key}>
              <DeckIcon icon={Warning} size={ROW_ICON} />
              <span>
                {tokenLabel(w.key)} is {w.ratio.toFixed(1)}:1 on {tokenLabel(w.on)}; needs {w.floor}
                :1
              </span>
              <button
                type="button"
                class="cfg-btn"
                onClick={() => onReveal({ group: "ui", key: w.key })}
              >
                Show token
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
