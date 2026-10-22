import { useState } from "preact/hooks";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Badge } from "../../../../ui/controls/badge";
import { Button } from "../../../../ui/controls/button";
import { GROUP_LABEL, Confirm, RowFrame } from "./settings-option-b-rows";
import {
  ABOUT,
  ANALYTICS_COLLECTS,
  NOTIFICATION_PERMISSION,
  RESET_SCOPES,
} from "./settings-setup-data";
import { cn } from "cn";

/** NTF-3: when the OS blocks notifications, say so and offer its settings. */
export function NotificationsBlocked() {
  if (NOTIFICATION_PERMISSION !== "denied") return null;
  return (
    <div
      role="alert"
      className="mb-4 flex items-center gap-3 rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs"
    >
      <HugeiconsIcon
        icon={Alert02Icon}
        size={14}
        strokeWidth={2}
        aria-hidden="true"
        className="shrink-0 text-destructive"
      />
      <span className="flex-1">macOS blocks Deck's notifications</span>
      <Button size="sm" variant="outline">
        Open System Settings
      </Button>
    </div>
  );
}

export function AboutPanel() {
  return (
    <div>
      <RowFrame label="Deck" changed={false} fallback="" onReset={() => {}}>
        <span className="text-xs tabular-nums">
          {ABOUT.version} · {ABOUT.channel}
        </span>
      </RowFrame>
      <RowFrame
        label={`Deck ${ABOUT.update.version} is ready · ${ABOUT.update.size}`}
        changed={false}
        fallback=""
        onReset={() => {}}
      >
        <Button size="sm">Restart to update</Button>
      </RowFrame>
    </div>
  );
}

export function PrivacyPanel() {
  return (
    <section>
      <h3 className={cn(GROUP_LABEL, "m-0 flex items-center gap-2 border-b pb-1.5")}>
        Collected
        <Badge variant="outline">Always on</Badge>
      </h3>
      <ul className="m-0 list-none p-0">
        {ANALYTICS_COLLECTS.map((line) => (
          <li key={line} className="flex min-h-11 items-center gap-3 border-b pl-3 text-xs">
            <HugeiconsIcon
              icon={Tick02Icon}
              size={12}
              strokeWidth={2}
              aria-hidden="true"
              className="shrink-0 text-muted-foreground"
            />
            {line}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ResetPanel() {
  const [scope, setScope] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const picked = RESET_SCOPES.find((item) => item.id === scope);
  return (
    <div>
      {RESET_SCOPES.map((item) => (
        <RowFrame key={item.id} label={item.label} changed={false} fallback="" onReset={() => {}}>
          {done === item.id ? <span className="text-xs text-muted-foreground">Reset</span> : null}
          <Button variant="destructive" size="sm" onClick={() => setScope(item.id)}>
            Reset {item.label.toLowerCase()}
          </Button>
        </RowFrame>
      ))}
      <Confirm
        open={picked !== undefined}
        onOpenChange={(open) => !open && setScope(null)}
        title={`Reset ${picked?.label.toLowerCase() ?? ""}?`}
        lines={
          picked?.id === "settings"
            ? [
                "All settings return to their defaults",
                "Agent configurations stay",
                "Prompt templates stay",
              ]
            : picked?.id === "agents"
              ? [
                  "Models, efforts and launch profiles are lost",
                  "Custom agents are removed",
                  "Settings stay",
                ]
              : ["Every saved prompt template is deleted", "Settings stay", "This cannot be undone"]
        }
        confirmLabel="Reset"
        destructive
        onConfirm={() => setDone(picked?.id ?? null)}
      />
    </div>
  );
}
