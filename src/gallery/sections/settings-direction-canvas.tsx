import type { ComponentChildren } from "preact";
import { Moon, Sun } from "@phosphor-icons/react";
import { DeckIcon } from "../../ui/controls/deck-icon";
import { type ControlsProps, SAMPLE_LINES } from "./settings-direction-controls";
import { buildRows, RowValue, type SettingRow } from "./settings-direction-rows";
import "./settings-direction-canvas.css";

// E / Canvas: no form. The window is the control — every part that a setting changes is a
// hotspot (hover names it and its value, click cycles it).
function Hot({
  row,
  class: cls,
  children,
}: {
  row: SettingRow;
  class: string;
  children: ComponentChildren;
}) {
  return (
    <button
      type="button"
      class={`gse-hot ${cls}`}
      data-tip={`${row.label} · ${row.display}`}
      aria-label={`${row.label}: ${row.display}`}
      onClick={() => row.adjust(1)}
    >
      {children}
    </button>
  );
}

export function SettingsCanvas({ draft, update }: ControlsProps) {
  const rows = Object.fromEntries(buildRows({ draft, update }).map((row) => [row.id, row]));
  const position = draft.position.toLowerCase();
  return (
    <div class="gse">
      <header class="gso-head">
        <span>settings</span>
        <kbd>esc</kbd>
      </header>
      <div class="gse-stage">
        <div class="gse-window">
          <div class="gse-title">
            <span class="gsp-traffic">
              <i />
              <i />
              <i />
            </span>
            <span>spacevibe-deck</span>
            <Hot row={rows.mode} class="gse-mode">
              <DeckIcon icon={draft.mode === "dark" ? Moon : Sun} size={14} />
            </Hot>
          </div>
          <div class={`gse-work gse-work--${position}`}>
            <Hot row={rows.position} class="gse-rail">
              <span data-active>settings polish</span>
              <span>docs sweep</span>
              <span>release</span>
            </Hot>
            <div class="gse-pane">
              <Hot row={rows.pane} class={draft.pane ? "gse-pane-head" : "gse-ghost"}>
                {draft.pane ? (
                  <>
                    codex<span>01</span>
                  </>
                ) : (
                  "+ pane header"
                )}
              </Hot>
              <div
                class="gse-terminal"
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
              <div class="gse-type">
                <RowValue row={rows.font} />
                <RowValue row={rows.size} />
              </div>
            </div>
          </div>
          <Hot row={rows.status} class={draft.status ? "gse-status" : "gse-ghost"}>
            {draft.status ? (
              <>
                main<span>~/spacevibe-deck</span>
                <span>utf-8</span>
              </>
            ) : (
              "+ status bar"
            )}
          </Hot>
        </div>
        <p class="gse-hint">click part of the window to change it</p>
      </div>
    </div>
  );
}
