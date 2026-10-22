import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon,
  AlertCircleIcon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
  RotateLeft01Icon,
} from "@hugeicons/core-free-icons";
import { cn } from "cn";
import { useEffect, useRef } from "preact/hooks";
import { Button } from "../../../../ui/controls/button";
import { Input } from "../../../../ui/controls/input";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../../ui/controls/select";
import { Switch } from "../../../../ui/controls/switch";
import { ToggleGroup, ToggleGroupItem } from "../../../../ui/controls/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../../ui/controls/tooltip";
import { AGENTS } from "../../layout-fixture";
import { MockTerminal } from "../../mock-terminal";
import { SETTINGS, type MockSetting } from "./settings-data";
import {
  formatValue,
  isChangedNow,
  resetItems,
  resetSetting,
  route,
  save,
  setValue,
  valueOf,
  type ChangedItem,
  type Value,
} from "./settings-option-c-state";

type IconData = Parameters<typeof HugeiconsIcon>[0]["icon"];

export function Icon({ icon, size = 14 }: { readonly icon: IconData; readonly size?: number }) {
  return <HugeiconsIcon icon={icon} size={size} strokeWidth={1.8} aria-hidden="true" />;
}

export const ICONS = {
  back: ArrowLeft01Icon,
  next: ArrowRight01Icon,
  reset: RotateLeft01Icon,
  ok: CheckmarkCircle02Icon,
  error: AlertCircleIcon,
  warning: Alert02Icon,
  info: InformationCircleIcon,
} as const;

/** The "changed" mark: a dot, with the word for assistive tech. */
export function ChangedDot({ className }: { readonly className?: string }) {
  return (
    <span
      role="img"
      aria-label="Changed"
      className={cn("inline-block size-1.5 shrink-0 rounded-full bg-primary", className)}
    />
  );
}

export function SaveStatus() {
  const state = save.value;
  if (state.status === "failed") {
    return (
      <span className="flex items-center gap-2 text-xs text-foreground" role="status">
        <span className="text-destructive">Couldn't save</span>
        <Button size="xs" variant="outline" onClick={state.retry}>
          Retry
        </Button>
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
      {state.status === "saved" ? <Icon icon={ICONS.ok} size={13} /> : null}
      {state.status === "saved" ? "Saved" : "Saving…"}
    </span>
  );
}

const FONT_STACK: Readonly<Record<string, string>> = {
  "SF Mono": "ui-monospace, 'SF Mono', Menlo, monospace",
  "JetBrains Mono": "'JetBrains Mono', ui-monospace, monospace",
  "Berkeley Mono": "'Berkeley Mono', ui-monospace, monospace",
  Menlo: "Menlo, ui-monospace, monospace",
};

function numberValue(key: string): number {
  const setting = SETTINGS.find((item) => item.key === key);
  return setting ? Number(valueOf(setting)) : 0;
}

/** TYP-3: the terminal's real text, set in the chosen font, size and line height. */
export function TerminalPreview({
  rows = 5,
  className,
}: {
  readonly rows?: number;
  readonly className?: string;
}) {
  const family = String(valueOf(SETTINGS.find((item) => item.key === "fontFamily")!));
  const size = numberValue("fontSize");
  const lineHeight = numberValue("lineHeight") || 1.25;
  return (
    <div
      role="img"
      aria-label={`Terminal preview, ${family} ${size}px`}
      style={{
        "--pv-font": FONT_STACK[family] ?? FONT_STACK.Menlo,
        "--pv-size": `${size}px`,
        "--pv-lh": String(lineHeight + 0.25),
      }}
      className={cn(
        "overflow-hidden rounded-md border [&>pre]:font-(family-name:--pv-font) [&>pre]:text-(length:--pv-size) [&>pre]:leading-(--pv-lh)",
        className,
      )}
    >
      <MockTerminal lines={AGENTS[0].terminal.slice(0, rows)} />
    </div>
  );
}

/** One editable value. Few-choice rows use a segmented control, longer lists a Select. */
export function SettingControl({ setting }: { readonly setting: MockSetting }) {
  const control = setting.control;
  const value = valueOf(setting);
  const label = setting.label;
  if (control.kind === "switch") {
    return (
      <Switch
        aria-label={label}
        checked={Boolean(value)}
        onCheckedChange={(next) => setValue(setting, next)}
      />
    );
  }
  if (control.kind === "choice") {
    if (control.choices.length <= 3) {
      return (
        <ToggleGroup
          aria-label={label}
          variant="outline"
          size="sm"
          spacing={0}
          value={[String(value)]}
          onValueChange={(next) => next[0] && setValue(setting, next[0])}
        >
          {control.choices.map((choice) => (
            <ToggleGroupItem key={choice.value} value={choice.value}>
              {choice.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      );
    }
    return (
      <Select
        value={String(value)}
        items={control.choices.map((choice) => ({ value: choice.value, label: choice.label }))}
        onValueChange={(next) => next && setValue(setting, next)}
      >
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
    const step = (direction: 1 | -1) => {
      const next = Math.round((current + direction * control.step) * 1000) / 1000;
      setValue(setting, Math.min(control.max, Math.max(control.min, next)));
    };
    return (
      <div role="group" aria-label={label} className="flex items-center">
        <Button
          size="icon-sm"
          variant="outline"
          aria-label={`Decrease ${label}`}
          disabled={current <= control.min}
          onClick={() => step(-1)}
        >
          −
        </Button>
        <output className="w-16 text-center text-xs tabular-nums">
          {formatValue(setting, current)}
        </output>
        <Button
          size="icon-sm"
          variant="outline"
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
      className="h-7 w-60 text-xs"
      value={String(value)}
      onInput={(event) => setValue(setting, (event.currentTarget as HTMLInputElement).value)}
    />
  );
}

/** Reset button with a tooltip that names the default it returns to. */
export function ResetButton({ setting }: { readonly setting: MockSetting }) {
  const changed = isChangedNow(setting);
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`Reset ${setting.label}`}
            className={changed ? "" : "invisible"}
            disabled={!changed}
            onClick={() => resetSetting(setting)}
          />
        }
      >
        <Icon icon={ICONS.reset} size={13} />
      </TooltipTrigger>
      <TooltipContent>Reset to {formatValue(setting, setting.control.fallback)}</TooltipContent>
    </Tooltip>
  );
}

/** A label, its control and its reset, on one line; the row a search hit lands on is marked. */
export function SettingRow({ setting }: { readonly setting: MockSetting }) {
  const current = route.value;
  const highlighted = current.page === "area" && current.highlight === setting.key;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (highlighted) ref.current?.scrollIntoView({ block: "center" });
  }, [highlighted]);
  return (
    <div
      ref={ref}
      data-row={setting.key}
      className={cn(
        "flex min-h-11 items-center gap-3 border-b px-3 py-1.5 last:border-b-0",
        highlighted && "bg-accent",
      )}
    >
      <span className="flex min-w-0 flex-1 items-center gap-2 text-xs">
        {isChangedNow(setting) ? <ChangedDot /> : null}
        <span className="truncate">{setting.label}</span>
        {setting.planned ? <PlannedTag /> : null}
      </span>
      <SettingControl setting={setting} />
      <ResetButton setting={setting} />
    </div>
  );
}

function PlannedTag() {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            className="rounded-sm border px-1 text-[0.625rem] text-muted-foreground"
            tabIndex={0}
          />
        }
      >
        Planned
      </TooltipTrigger>
      <TooltipContent>Specified, not in the app yet</TooltipContent>
    </Tooltip>
  );
}

/** The confirm dialog every reset goes through: it lists what is lost (FBK-3, FBK-4). */
export function ResetDialog({
  trigger,
  title,
  items,
  lost,
  confirm,
  onConfirm,
}: {
  readonly trigger: preact.JSX.Element;
  readonly title: string;
  readonly items?: readonly ChangedItem[];
  /** Plain lines for resets that are not a list of rows. */
  readonly lost?: readonly string[];
  readonly confirm: string;
  readonly onConfirm?: () => void;
}) {
  return (
    <Dialog>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>This returns to defaults:</DialogDescription>
        </DialogHeader>
        <ul className="m-0 flex max-h-56 list-none flex-col gap-1 overflow-y-auto p-0 text-xs">
          {items?.map((item) => (
            <li key={`${item.kind}-${item.id}`} className="flex justify-between gap-3">
              <span className="whitespace-nowrap">{item.label}</span>
              <span className="truncate text-muted-foreground tabular-nums">
                {item.to} → {item.from}
              </span>
            </li>
          ))}
          {lost?.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <DialogFooter showCloseButton>
          <DialogClose
            render={
              <Button
                variant="destructive"
                onClick={() => {
                  if (items) resetItems(items);
                  onConfirm?.();
                }}
              />
            }
          >
            {confirm}
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SectionTitle({
  children,
  aside,
}: {
  readonly children: preact.ComponentChildren;
  readonly aside?: preact.ComponentChildren;
}) {
  return (
    <div className="flex h-8 items-center justify-between gap-2">
      <h2 className="m-0 text-xs font-medium text-muted-foreground uppercase tracking-wide">
        {children}
      </h2>
      {aside}
    </div>
  );
}

export type { Value };
