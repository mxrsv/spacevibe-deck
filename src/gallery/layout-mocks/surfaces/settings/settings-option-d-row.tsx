import { HugeiconsIcon } from "@hugeicons/react";
import { Undo02Icon } from "@hugeicons/core-free-icons";
import { cn } from "cn";
import { Button } from "../../../../ui/controls/button";
import { Input } from "../../../../ui/controls/input";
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
import type { MockSetting } from "./settings-data";
import { changed, commit, current, resetOne, valueOf } from "./settings-option-d-state";

export function displayValue(item: MockSetting, value = valueOf(item)): string {
  const control = item.control;
  if (control.kind === "switch") return value ? "On" : "Off";
  if (control.kind === "choice") {
    return control.choices.find((choice) => choice.value === value)?.label ?? String(value);
  }
  if (control.kind === "number") {
    const text = Number(value).toLocaleString("en-US");
    return control.unit ? `${text}${control.unit}` : text;
  }
  return String(value);
}

function Control({ item }: { readonly item: MockSetting }) {
  const control = item.control;
  const value = valueOf(item);
  if (control.kind === "switch") {
    return (
      <Switch
        aria-label={item.label}
        checked={value === true}
        onCheckedChange={(next: boolean) => commit(item, next)}
      />
    );
  }
  if (control.kind === "choice") {
    if (control.choices.length <= 3) {
      return (
        <ToggleGroup
          aria-label={item.label}
          variant="outline"
          size="sm"
          spacing={0}
          value={[String(value)]}
          onValueChange={(next: unknown[]) => {
            if (typeof next[0] === "string") commit(item, next[0]);
          }}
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
        onValueChange={(next) => {
          if (typeof next === "string") commit(item, next);
        }}
      >
        <SelectTrigger aria-label={item.label} className="w-40">
          <SelectValue>{(picked: string) => displayValue(item, picked)}</SelectValue>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} align="end" className="min-w-40">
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
    return (
      <span className="flex items-center gap-1.5">
        <Input
          inputMode="decimal"
          aria-label={`${item.label}, ${control.min} to ${control.max}`}
          className="w-20 text-right tabular-nums"
          value={String(value)}
          onChange={(event) => {
            const next = Number(event.currentTarget.value);
            if (Number.isFinite(next)) commit(item, next);
          }}
        />
        {control.unit ? <span className="text-muted-foreground">{control.unit}</span> : null}
      </span>
    );
  }
  return null;
}

/** A setting: changed mark and label left, its control right, a per-row reset when changed. */
export function SettingRow({ item, hit }: { readonly item: MockSetting; readonly hit?: boolean }) {
  const isChanged = changed(item);
  const stacked = item.control.kind === "text";
  const fallback = displayValue(item, item.control.fallback);
  return (
    <li
      className={cn(
        "flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md px-2 py-1.5 text-xs",
        hit && "bg-muted ring-1 ring-ring",
      )}
    >
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <span
          aria-hidden="true"
          className={cn(
            "size-1.5 shrink-0 rounded-full",
            isChanged ? "bg-primary" : "bg-transparent",
          )}
        />
        <span className="truncate text-foreground">{item.label}</span>
        {isChanged ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Reset ${item.label} to ${fallback}`}
                  onClick={() => resetOne(current(item))}
                />
              }
            >
              <HugeiconsIcon icon={Undo02Icon} strokeWidth={2} aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent side="top">Reset to {fallback}</TooltipContent>
          </Tooltip>
        ) : null}
      </span>
      {stacked ? (
        <Input
          aria-label={item.label}
          className="ml-3.5 w-full basis-full"
          value={String(valueOf(item))}
          onChange={(event) => commit(item, event.currentTarget.value)}
        />
      ) : (
        <Control item={item} />
      )}
    </li>
  );
}
