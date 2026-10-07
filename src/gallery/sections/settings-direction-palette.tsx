import { useSignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { type ControlsProps, Preview } from "./settings-direction-controls";
import { buildRows, RowValue } from "./settings-direction-rows";
import "./settings-direction-palette.css";

// F / Palette: one flat list of every setting, search first, keyboard first. It floats over
// the live workspace, so every change shows up behind it as you make it.
export function SettingsPalette({ draft, update }: ControlsProps) {
  const query = useSignal("");
  const selected = useSignal(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus({ preventScroll: true }), []);

  const needle = query.value.trim().toLowerCase();
  const visible = buildRows({ draft, update }).filter((row) =>
    `${row.group} ${row.label} ${row.hint}`.toLowerCase().includes(needle),
  );
  const index = Math.min(selected.value, Math.max(visible.length - 1, 0));

  const onKeyDown = (event: KeyboardEvent) => {
    const row = visible[index];
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      selected.value = (index + step + visible.length) % Math.max(visible.length, 1);
    } else if (event.key === "Enter" && row) {
      event.preventDefault();
      row.adjust(1);
    } else if ((event.key === "ArrowRight" || event.key === "ArrowLeft") && !needle && row) {
      event.preventDefault();
      row.adjust(event.key === "ArrowRight" ? 1 : -1);
    }
  };

  return (
    <div class="gsf">
      <div class="gsf-backdrop" aria-hidden="true">
        <Preview draft={draft} large />
      </div>
      <div class="gsf-sheet" role="dialog" aria-label="Settings">
        <label class="gsf-search">
          <span aria-hidden="true">›</span>
          <input
            ref={input}
            value={query.value}
            placeholder="search settings"
            spellcheck={false}
            onInput={(event) => {
              query.value = event.currentTarget.value;
              selected.value = 0;
            }}
            onKeyDown={onKeyDown}
          />
        </label>
        <ul class="gsf-list" role="listbox" aria-label="Settings">
          {visible.map((row, position) => (
            <li
              key={row.id}
              class="gsf-item"
              role="option"
              aria-selected={position === index}
              title={row.hint}
              onMouseMove={() => {
                selected.value = position;
              }}
            >
              <span class="gsf-group">{row.group}</span>
              <span class="gsf-label">{row.label}</span>
              <RowValue row={row} />
            </li>
          ))}
          {visible.length === 0 && <li class="gsf-empty">no match</li>}
        </ul>
        <footer class="gsf-foot">
          <span>↑↓ move</span>
          <span>⏎ change</span>
          <span>esc close</span>
        </footer>
      </div>
    </div>
  );
}
