import { Badge } from "../../../../ui/controls/badge";
import { Button } from "../../../../ui/controls/button";
import { SETTINGS, areaById, type AreaId } from "./settings-data";
import { AgentsArea } from "./settings-option-c-agents";
import {
  ICONS,
  Icon,
  ResetDialog,
  SectionTitle,
  SettingRow,
  TerminalPreview,
} from "./settings-option-c-parts";
import { ShortcutsArea } from "./settings-option-c-shortcuts";
import {
  agents,
  changedIn,
  notificationPermission,
  patchAgent,
  shortcuts,
  touch,
  updateState,
  values,
} from "./settings-option-c-state";
import { ABOUT, ANALYTICS_COLLECTS, RESET_SCOPES } from "./settings-setup-data";

function groupsOf(area: AreaId) {
  const rows = SETTINGS.filter((setting) => setting.area === area);
  const groups = new Map<string, typeof rows>();
  for (const row of rows) {
    const key = row.group ?? "";
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return [...groups];
}

function RowGroups({ area }: { readonly area: AreaId }) {
  return (
    <>
      {groupsOf(area).map(([group, rows]) => (
        <section key={group || "rows"} aria-label={group || areaById(area).label}>
          {group ? <SectionTitle>{group}</SectionTitle> : null}
          {group === "Text" ? <TerminalPreview rows={9} className="mb-3" /> : null}
          <div className="overflow-hidden rounded-lg border">
            {rows.map((setting) => (
              <SettingRow key={setting.key} setting={setting} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

function BlockedBanner() {
  if (notificationPermission.value !== "denied") return null;
  return (
    <div
      role="alert"
      className="flex items-center gap-3 rounded-lg border border-l-[3px] border-l-destructive bg-destructive/5 px-3 py-2.5 text-xs"
    >
      <span className="text-destructive">
        <Icon icon={ICONS.error} size={16} />
      </span>
      <span className="flex-1">macOS blocks Deck's notifications</span>
      <Button size="sm" onClick={() => (notificationPermission.value = "granted")}>
        Open System Settings
      </Button>
    </div>
  );
}

function AboutArea() {
  const state = updateState.value;
  return (
    <section aria-label="Version" className="overflow-hidden rounded-lg border">
      <div className="flex min-h-11 items-center gap-3 border-b px-3 text-xs">
        <span className="flex-1">Version</span>
        <span className="tabular-nums">
          {state === "done" ? ABOUT.update.version : ABOUT.version}
        </span>
        <Badge variant="outline">{ABOUT.channel}</Badge>
      </div>
      <div className="flex min-h-11 items-center gap-3 px-3 text-xs">
        <span className="flex-1">
          {state === "done"
            ? "Up to date"
            : `Deck ${ABOUT.update.version} is ready · ${ABOUT.update.size}`}
        </span>
        {state === "done" ? null : (
          <Button
            size="sm"
            disabled={state === "restarting"}
            onClick={() => {
              updateState.value = "restarting";
              setTimeout(() => (updateState.value = "done"), 900);
            }}
          >
            {state === "restarting" ? "Restarting…" : "Restart to update"}
          </Button>
        )}
      </div>
    </section>
  );
}

function PrivacyArea() {
  return (
    <section aria-label="What Deck collects" className="overflow-hidden rounded-lg border">
      <div className="flex min-h-11 items-center gap-3 border-b px-3 text-xs">
        <span className="flex-1 font-medium">Usage analytics</span>
        <Badge variant="outline">Always on</Badge>
      </div>
      <ul className="m-0 list-none p-0">
        {ANALYTICS_COLLECTS.map((line) => (
          <li
            key={line}
            className="flex min-h-9 items-center border-b px-3 text-xs last:border-b-0"
          >
            {line}
          </li>
        ))}
      </ul>
    </section>
  );
}

const RESET_LOSSES: Readonly<Record<string, readonly string[]>> = {
  settings: ["Every changed setting and shortcut returns to its default."],
  agents: [
    "Models, effort and launch profiles of every agent.",
    "The custom agent Aider is removed.",
  ],
  templates: ["Every saved prompt template is deleted."],
};

function ResetArea() {
  return (
    <section aria-label="Reset" className="overflow-hidden rounded-lg border">
      {RESET_SCOPES.map((scope) => (
        <div
          key={scope.id}
          className="flex min-h-11 items-center gap-3 border-b px-3 text-xs last:border-b-0"
        >
          <span className="flex-1">{scope.label}</span>
          <ResetDialog
            title={`Reset ${scope.label.toLowerCase()}?`}
            lost={RESET_LOSSES[scope.id]}
            confirm={`Reset ${scope.label.toLowerCase()}`}
            onConfirm={() => {
              if (scope.id === "settings") {
                values.value = Object.fromEntries(
                  SETTINGS.map((setting) => [setting.key, setting.control.fallback]),
                );
                shortcuts.value = shortcuts.value.map((item) => ({
                  ...item,
                  keys: item.fallback ?? item.keys,
                }));
              }
              if (scope.id === "agents") {
                for (const agent of agents.value) patchAgent(agent.id, { enabled: true });
              }
              touch();
            }}
            trigger={<Button size="sm" variant="destructive" />}
          />
        </div>
      ))}
    </section>
  );
}

/** One area's full page: its rows by group, with a per-area reset that lists what it resets. */
export function AreaBody({ area }: { readonly area: AreaId }) {
  switch (area) {
    case "agents":
      return <AgentsArea />;
    case "shortcuts":
      return <ShortcutsArea />;
    case "about":
      return <AboutArea />;
    case "privacy":
      return <PrivacyArea />;
    case "reset":
      return <ResetArea />;
    default:
      return (
        <>
          {area === "notifications" ? <BlockedBanner /> : null}
          <RowGroups area={area} />
        </>
      );
  }
}

export function AreaReset({ area }: { readonly area: AreaId }) {
  const items = changedIn(area);
  return (
    <ResetDialog
      title={`Reset ${areaById(area).label}?`}
      items={items}
      confirm="Reset area"
      trigger={
        <Button size="sm" variant="outline" disabled={items.length === 0}>
          Reset area
        </Button>
      }
    />
  );
}
