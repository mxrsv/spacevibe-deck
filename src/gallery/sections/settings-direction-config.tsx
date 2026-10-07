import { type ControlsProps, Preview } from "./settings-direction-controls";
import { buildRows, RowValue } from "./settings-direction-rows";
import "./settings-direction-config.css";

// D / Config: Settings as the config file DL-0 describes — numbered key → value lines
// joined by a dotted leader, the live terminal docked under the list. Hints are tooltips.
export function SettingsConfig({ draft, update }: ControlsProps) {
  const rows = buildRows({ draft, update });
  const groups = [...new Set(rows.map((row) => row.group))];
  return (
    <div class="gsd">
      <header class="gso-head">
        <span>settings</span>
        <kbd>esc</kbd>
      </header>
      <div class="gsd-body">
        {groups.map((group) => (
          <section class="gsd-group" key={group}>
            <h3>[{group}]</h3>
            {rows
              .filter((row) => row.group === group)
              .map((row) => (
                <div class="gsd-row" key={row.id} title={row.hint}>
                  <span class="gsd-line">{String(rows.indexOf(row) + 1).padStart(2, "0")}</span>
                  <span class="gsd-key">{row.label}</span>
                  <span class="gsd-leader" aria-hidden="true" />
                  <RowValue row={row} />
                </div>
              ))}
          </section>
        ))}
      </div>
      <div class="gsd-dock">
        <Preview draft={draft} />
      </div>
    </div>
  );
}
