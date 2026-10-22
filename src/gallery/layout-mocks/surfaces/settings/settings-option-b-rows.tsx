import type { ComponentChildren } from "preact";
import { cn } from "cn";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowReloadHorizontalIcon } from "@hugeicons/core-free-icons";
import { Badge } from "../../../../ui/controls/badge";
import { Button } from "../../../../ui/controls/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../../ui/controls/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../../ui/controls/select";
import { Input } from "../../../../ui/controls/input";
import { Switch } from "../../../../ui/controls/switch";
import { ToggleGroup, ToggleGroupItem } from "../../../../ui/controls/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../../ui/controls/tooltip";
import { AGENTS } from "../../layout-fixture";
import { MockTerminal } from "../../mock-terminal";
import { SETTINGS, type MockSetting } from "./settings-data";
import { isChangedNow, resetRows, setValue, showValue, valueOf } from "./settings-option-b-state";

export const GROUP_LABEL = "text-xs font-medium text-muted-foreground";

/** The mark a changed row carries, with its per-row reset beside the control. */
export function RowFrame({
  label,
  planned,
  changed,
  fallback,
  onReset,
  children,
}: {
  readonly label: ComponentChildren;
  readonly planned?: boolean;
  readonly changed: boolean;
  readonly fallback: string;
  readonly onReset: () => void;
  readonly children: ComponentChildren;
}) {
  return (
    <div
      className={cn(
        "relative flex min-h-11 items-center gap-3 border-b py-1.5 pr-2 pl-3",
        changed && "bg-muted/50",
      )}
    >
      {changed ? (
        <span
          aria-hidden="true"
          className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary"
        />
      ) : null}
      <div className="flex min-w-0 flex-1 items-center gap-2 text-xs">
        <span className="truncate">{label}</span>
        {changed ? <span className="sr-only">Changed</span> : null}
        {planned ? <Badge variant="outline">Planned</Badge> : null}
      </div>
      {children}
      <div className="flex w-6 shrink-0 justify-center">
        {changed ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Reset ${typeof label === "string" ? label : "row"} to ${fallback}`}
                  onClick={onReset}
                />
              }
            >
              <HugeiconsIcon icon={ArrowReloadHorizontalIcon} strokeWidth={2} aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>Reset to {fallback}</TooltipContent>
          </Tooltip>
        ) : null}
      </div>
    </div>
  );
}

function ControlFor({ setting }: { readonly setting: MockSetting }) {
  const { control, label } = setting;
  const value = valueOf(setting);
  if (control.kind === "switch")
    return (
      <Switch
        aria-label={label}
        checked={value === true}
        onCheckedChange={(next) => setValue(setting, next)}
      />
    );
  if (control.kind === "choice") {
    const pick = (next: string | null) => {
      if (next !== null) setValue(setting, next);
    };
    if (control.choices.length <= 3)
      return (
        <ToggleGroup
          variant="outline"
          size="sm"
          spacing={0}
          aria-label={label}
          value={[String(value)]}
          onValueChange={(next) => pick(next[0] ?? null)}
        >
          {control.choices.map((choice) => (
            <ToggleGroupItem key={choice.value} value={choice.value}>
              {choice.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      );
    return (
      <Select value={String(value)} onValueChange={pick} items={control.choices as never}>
        <SelectTrigger aria-label={label} className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {control.choices.map((choice) => (
            <SelectItem key={choice.value} value={choice.value}>
              {choice.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }
  if (control.kind === "number") {
    const current = Number(value);
    const step = (direction: number) => {
      const next = Math.round((current + direction * control.step) * 100) / 100;
      setValue(setting, Math.min(control.max, Math.max(control.min, next)));
    };
    return (
      <div role="group" aria-label={label} className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={`Decrease ${label}`}
          disabled={current <= control.min}
          onClick={() => step(-1)}
        >
          −
        </Button>
        <output className="min-w-16 text-center text-xs tabular-nums">
          {showValue(control, current)}
        </output>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={`Increase ${label}`}
          disabled={current >= control.max}
          onClick={() => step(1)}
        >
          +
        </Button>
      </div>
    );
  }
  return (
    <Input
      aria-label={label}
      value={String(value)}
      onInput={(event) => setValue(setting, event.currentTarget.value)}
      className="w-56"
    />
  );
}

export function SettingRow({ setting }: { readonly setting: MockSetting }) {
  return (
    <RowFrame
      label={setting.label}
      planned={setting.planned}
      changed={isChangedNow(setting)}
      fallback={showValue(setting.control, setting.control.fallback)}
      onReset={() => resetRows([setting])}
    >
      <ControlFor setting={setting} />
    </RowFrame>
  );
}

const byKey = (key: string): MockSetting | undefined =>
  SETTINGS.find((setting) => setting.key === key);

const PREVIEW_ROWS = 8;

/** TYP-3: the terminal's own text at the chosen family, size and line height. */
function TypographyPreview() {
  const family = String(valueOf(byKey("fontFamily") as MockSetting));
  const size = Number(valueOf(byKey("fontSize") as MockSetting));
  const leading = Number(valueOf(byKey("lineHeight") as MockSetting));
  return (
    <figure className="m-0 mt-3 overflow-hidden rounded-md border" aria-label="Typography preview">
      <div
        style={{
          fontFamily: `"${family}", ui-monospace, monospace`,
          fontSize: size,
          lineHeight: leading,
        }}
        className="[&_pre]:font-[inherit] [&_pre]:text-[length:inherit] [&_pre]:leading-[inherit]"
      >
        <MockTerminal
          lines={(AGENTS.find((agent) => agent.kind === "codex") ?? AGENTS[0]).terminal.slice(
            0,
            PREVIEW_ROWS,
          )}
        />
      </div>
    </figure>
  );
}

/** Rows grouped by `group`, in the order the data lists them. */
export function RowGroups({
  rows,
  headings = true,
}: {
  readonly rows: readonly MockSetting[];
  readonly headings?: boolean;
}) {
  const groups: { name: string | undefined; rows: MockSetting[] }[] = [];
  for (const row of rows) {
    const last = groups[groups.length - 1];
    if (last && last.name === row.group) last.rows.push(row);
    else groups.push({ name: row.group, rows: [row] });
  }
  return (
    <>
      {groups.map((group) => (
        <section key={group.name ?? "rows"} className="mb-5 last:mb-0">
          {headings && group.name ? (
            <h3 className={cn(GROUP_LABEL, "m-0 border-b pb-1.5")}>{group.name}</h3>
          ) : null}
          {group.rows.map((setting) => (
            <SettingRow key={setting.key} setting={setting} />
          ))}
          {group.rows.some((row) => row.key === "fontSize") &&
          group.rows.some((row) => row.key === "fontFamily") ? (
            <TypographyPreview />
          ) : null}
        </section>
      ))}
    </>
  );
}

/** FBK-3 / FBK-4: a destructive or bulk action names what it changes before it runs. */
export function Confirm({
  open,
  onOpenChange,
  title,
  lines,
  confirmLabel,
  destructive,
  onConfirm,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly lines: readonly string[];
  readonly confirmLabel: string;
  readonly destructive?: boolean;
  readonly onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">{title}</DialogDescription>
        </DialogHeader>
        <ul className="m-0 max-h-60 list-none overflow-y-auto p-0 text-xs">
          {lines.map((line) => (
            <li key={line} className="border-b py-1.5 last:border-b-0">
              {line}
            </li>
          ))}
        </ul>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <Button
            variant={destructive ? "destructive" : "default"}
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
