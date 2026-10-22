import { cn } from "cn";
import { Button } from "../../../../ui/controls/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../../../ui/controls/dialog";
import { MockTerminal } from "../../mock-terminal";
import type { TermLine } from "../../layout-fixture";
import type { MockSetting, ShellRegion } from "./settings-data";
import { SettingRow, displayValue } from "./settings-option-d-row";
import {
  changed,
  flag,
  num,
  regionLabel,
  resetMany,
  rowsOf,
  str,
  valueOf,
} from "./settings-option-d-state";

/** Rows split by their `group`, groups in first-seen order. */
export function groupRows(rows: readonly MockSetting[]) {
  const groups: { name: string | undefined; rows: MockSetting[] }[] = [];
  for (const row of rows) {
    const found = groups.find((group) => group.name === row.group);
    if (found) found.rows.push(row);
    else groups.push({ name: row.group, rows: [row] });
  }
  return groups;
}

export function ResetDialog({
  label,
  rows,
}: {
  readonly label: string;
  readonly rows: readonly MockSetting[];
}) {
  const dirty = rows.filter(changed);
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm" disabled={dirty.length === 0}>
            Reset {label}
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reset {label}?</DialogTitle>
          <DialogDescription>These settings go back to their defaults.</DialogDescription>
        </DialogHeader>
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {dirty.map((row) => (
            <li key={row.key} className="flex items-center justify-between gap-3 text-xs">
              <span className="text-foreground">{row.label}</span>
              <span className="tabular-nums text-muted-foreground">
                {displayValue(row)} to {displayValue(row, row.control.fallback)}
              </span>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
          <DialogClose render={<Button onClick={() => resetMany(dirty)} />}>Reset</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const SAMPLE: readonly TermLine[] = [
  [
    ["accent", "$ "],
    ["fg", "npm test -- auth"],
  ],
  [
    ["ok", "PASS "],
    ["dim", "auth/refresh.test.ts"],
    ["fg", " 12 tests"],
  ],
  [
    ["warn", "RUNS "],
    ["dim", "auth/session.test.ts"],
  ],
  [["info", "Il1O0 {}[]() => ~/src"]],
];

const CURSOR_CLASS: Readonly<Record<string, string>> = {
  block: "h-[1.2em] w-[0.6em]",
  bar: "h-[1.2em] w-[2px]",
  underline: "h-[2px] w-[0.6em] self-end",
};

/** The terminal's draft typography on the agent's own output: what the stage would show. */
function TerminalPreview() {
  const style = {
    "--dk-ff": `"${str("fontFamily")}", ui-monospace, monospace`,
    "--dk-fs": `${num("fontSize")}px`,
    "--dk-lh": String(num("lineHeight")),
  } as preact.JSX.CSSProperties;
  return (
    <figure
      aria-label={`Preview: ${str("fontFamily")} ${num("fontSize")}px, line height ${num("lineHeight")}`}
      style={style}
      className="m-0 overflow-hidden rounded-md border"
    >
      <MockTerminal
        lines={SAMPLE}
        className="font-[family-name:var(--dk-ff)] text-[length:var(--dk-fs)] leading-[var(--dk-lh)]"
      />
      <div className="flex items-center gap-1.5 bg-(--term-bg) px-3 pb-2 font-[family-name:var(--dk-ff)] text-[length:var(--dk-fs)] leading-[var(--dk-lh)] text-(--term-dim)">
        <span>$</span>
        <span
          aria-hidden="true"
          className={cn("inline-block bg-(--term-fg)", CURSOR_CLASS[str("cursorStyle")])}
        />
        {flag("cursorBlink") ? <span className="sr-only">Cursor blinks</span> : null}
      </div>
    </figure>
  );
}

export function RegionPage({
  region,
  label = regionLabel(region),
  hits,
}: {
  readonly region: ShellRegion;
  readonly label?: string;
  readonly hits: ReadonlySet<string>;
}) {
  const rows = rowsOf(region);
  const dirty = rows.filter(changed).length;
  // Reading valueOf here subscribes the page to edits.
  void rows.map(valueOf);
  return (
    <div className="flex flex-col gap-3 px-3 pb-3">
      {region === "terminal" ? <TerminalPreview /> : null}
      {groupRows(rows).map((group) => (
        <section key={group.name ?? "rows"} aria-label={group.name ?? regionLabel(region)}>
          {group.name ? (
            <h3 className="m-0 px-2 pb-1 text-[11px] font-medium text-muted-foreground">
              {group.name}
            </h3>
          ) : null}
          <ul className="m-0 flex list-none flex-col p-0">
            {group.rows.map((row) => (
              <SettingRow key={row.key} item={row} hit={hits.has(row.key)} />
            ))}
          </ul>
        </section>
      ))}
      <div className="flex items-center justify-between gap-2 border-t pt-3">
        <span className="text-xs text-muted-foreground tabular-nums">
          {dirty === 0 ? "Nothing changed" : `${dirty} changed`}
        </span>
        <ResetDialog label={label} rows={rows} />
      </div>
    </div>
  );
}
