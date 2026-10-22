import { cn } from "cn";
import { Badge } from "../../../../ui/controls/badge";
import { Button } from "../../../../ui/controls/button";
import { AgentLogo } from "../../agent-parts";
import { AREAS, SETTINGS, type AreaId } from "./settings-data";
import { areaSummary } from "./settings-option-c-summary";
import {
  ICONS,
  Icon,
  SectionTitle,
  SettingControl,
  ResetButton,
  ChangedDot,
  TerminalPreview,
} from "./settings-option-c-parts";
import {
  agentStatus,
  agents,
  changedItems,
  go,
  isChangedNow,
  issues,
  notificationPermission,
  runIssue,
  updateState,
  SOURCE_LABEL,
  type LiveIssue,
} from "./settings-option-c-state";

const byKey = (key: string) => SETTINGS.find((setting) => setting.key === key)!;

const SEVERITY_ICON = {
  error: ICONS.error,
  warning: ICONS.warning,
  info: ICONS.info,
} as const;

function IssueRow({ issue }: { readonly issue: LiveIssue }) {
  const loud = issue.severity !== "info";
  const busy = issue.id === "update" && updateState.value === "restarting";
  return (
    <li
      className={cn(
        "flex items-center gap-3 border-b last:border-b-0",
        loud ? "min-h-12 px-3" : "min-h-9 px-3",
        issue.severity === "error" && "border-l-[3px] border-l-destructive bg-destructive/5",
        issue.severity === "warning" && "border-l-[3px] border-l-amber-500",
      )}
    >
      <span
        className={cn(
          "shrink-0",
          issue.severity === "error" && "text-destructive",
          issue.severity === "warning" && "text-amber-600 dark:text-amber-400",
          issue.severity === "info" && "text-muted-foreground",
        )}
      >
        <Icon icon={SEVERITY_ICON[issue.severity]} size={loud ? 16 : 14} />
      </span>
      <span className={cn("min-w-0 flex-1 truncate", loud ? "text-[0.8125rem]" : "text-xs")}>
        <span className="sr-only">{issue.severity}: </span>
        {issue.title}
      </span>
      <Button
        size="sm"
        variant={issue.severity === "error" ? "default" : "outline"}
        disabled={busy}
        onClick={() => runIssue(issue)}
      >
        {busy ? "Restarting…" : issue.action}
      </Button>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={`Open ${issue.area} settings`}
        onClick={() => go({ page: "area", area: issue.area })}
      >
        <Icon icon={ICONS.next} size={13} />
      </Button>
    </li>
  );
}

function Health() {
  const open = issues.value.filter((issue) => issue.open);
  const done = issues.value.length - open.length;
  const fix = open.filter((issue) => issue.severity !== "info").length;
  return (
    <section aria-labelledby="c-health">
      <div className="flex items-baseline justify-between gap-3 pb-3">
        <h1 id="c-health" className="m-0 font-heading text-2xl/none font-medium tracking-tight">
          {open.length === 0
            ? "Everything is set up"
            : fix > 0
              ? `${fix} to fix`
              : "Nothing to fix"}
        </h1>
        <span className="text-xs text-muted-foreground tabular-nums">
          {open.length - fix > 0 ? `${open.length - fix} for later · ` : ""}
          {done} resolved
        </span>
      </div>
      {open.length > 0 ? (
        <ul className="m-0 list-none overflow-hidden rounded-lg border p-0">
          {open.map((issue) => (
            <IssueRow key={issue.id} issue={issue} />
          ))}
        </ul>
      ) : (
        <p className="m-0 flex items-center gap-2 rounded-lg border px-3 py-3 text-xs">
          <Icon icon={ICONS.ok} size={16} />
          Agents report state, notifications arrive and no shortcut collides.
        </p>
      )}
    </section>
  );
}

function QuickRow({
  area,
  title,
  children,
}: {
  readonly area: AreaId;
  readonly title: string;
  readonly children: preact.ComponentChildren;
}) {
  return (
    <div className="flex flex-col gap-2 border-b px-3 py-2.5 last:border-b-0">
      <div className="flex items-center justify-between">
        <Button
          size="sm"
          variant="ghost"
          className="-ml-2 font-medium"
          onClick={() => go({ page: "area", area })}
        >
          {title}
          <Icon icon={ICONS.next} size={10} />
        </Button>
      </div>
      {children}
    </div>
  );
}

function Quick() {
  const mode = byKey("themeId");
  const font = byKey("fontFamily");
  const size = byKey("fontSize");
  const notify = byKey("agentNotifications");
  const blocked = notificationPermission.value === "denied";
  return (
    <section aria-labelledby="c-quick" className="flex flex-col">
      <SectionTitle>
        <span id="c-quick">Quick settings</span>
      </SectionTitle>
      <div className="overflow-hidden rounded-lg border">
        <QuickRow area="appearance" title="Appearance">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs">
              {isChangedNow(mode) ? <ChangedDot /> : null}
              Color mode
            </span>
            <span className="flex items-center gap-1">
              <SettingControl setting={mode} />
              <ResetButton setting={mode} />
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs">
              {isChangedNow(font) || isChangedNow(size) ? <ChangedDot /> : null}
              Font
            </span>
            <span className="flex items-center gap-1">
              <SettingControl setting={font} />
              <SettingControl setting={size} />
              <ResetButton setting={font} />
            </span>
          </div>
          <TerminalPreview rows={8} />
        </QuickRow>
        <QuickRow area="notifications" title="Notifications">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs">
              {isChangedNow(notify) ? <ChangedDot /> : null}
              {notify.label}
              {blocked ? <Badge variant="outline">Blocked by macOS</Badge> : null}
            </span>
            <span className="flex items-center gap-1">
              <SettingControl setting={notify} />
              <ResetButton setting={notify} />
            </span>
          </div>
        </QuickRow>
      </div>
    </section>
  );
}

const STATUS_WORD = { ready: "Ready", missing: "Not installed", disabled: "Disabled" } as const;

function AgentStrip() {
  const list = agents.value;
  const ready = list.filter((agent) => agentStatus(agent) === "ready").length;
  return (
    <section aria-labelledby="c-agents" className="flex flex-col">
      <SectionTitle
        aside={
          <Button size="xs" variant="ghost" onClick={() => go({ page: "area", area: "agents" })}>
            {ready} of {list.length} ready
            <Icon icon={ICONS.next} size={10} />
          </Button>
        }
      >
        <span id="c-agents">Agents</span>
      </SectionTitle>
      <ul className="m-0 list-none overflow-hidden rounded-lg border p-0">
        {list.map((agent) => {
          const status = agentStatus(agent);
          const silent = status === "ready" && agent.signalsOn === false;
          return (
            <li key={agent.id} className="border-b last:border-b-0">
              <button
                type="button"
                aria-label={`${agent.name}, ${STATUS_WORD[status]}${silent ? ", reports no state" : ""}`}
                onClick={() => go({ page: "area", area: "agents", agent: agent.id })}
                className="flex h-8 w-full items-center gap-2 px-3 text-left text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
              >
                {agent.kind === "custom" ? (
                  <span className="grid size-4 place-items-center rounded-sm border text-[0.5625rem] text-foreground">
                    {agent.name[0]}
                  </span>
                ) : (
                  <AgentLogo kind={agent.kind} className="size-4" />
                )}
                <span
                  className={cn("flex-1 truncate", status !== "ready" && "text-muted-foreground")}
                >
                  {agent.name}
                </span>
                <span className="text-muted-foreground">
                  {status === "ready"
                    ? silent
                      ? "No signals"
                      : SOURCE_LABEL[agent.signals]
                    : STATUS_WORD[status]}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    status === "ready" && !silent && "bg-emerald-600 dark:bg-emerald-400",
                    status === "ready" && silent && "bg-amber-500 dark:bg-amber-400",
                    status !== "ready" && "border border-muted-foreground",
                  )}
                />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Areas({ current }: { readonly current?: AreaId }) {
  const changed = changedItems.value;
  return (
    <section aria-labelledby="c-areas" className="flex flex-col">
      <SectionTitle
        aside={
          <Button
            size="xs"
            variant={changed.length > 0 ? "secondary" : "ghost"}
            onClick={() => go({ page: "changed" })}
          >
            {changed.length} changed
            <Icon icon={ICONS.next} size={10} />
          </Button>
        }
      >
        <span id="c-areas">All settings</span>
      </SectionTitle>
      <ul className="m-0 list-none overflow-hidden rounded-lg border p-0">
        {AREAS.map((area) => {
          const count = changed.filter((item) => item.area === area.id).length;
          return (
            <li key={area.id} className="border-b last:border-b-0">
              <button
                type="button"
                aria-current={area.id === current ? "page" : undefined}
                onClick={() => go({ page: "area", area: area.id })}
                className={cn(
                  "flex h-8 w-full items-center gap-2 px-3 text-left text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
                  area.id === current && "bg-accent",
                )}
              >
                <span className="w-28 shrink-0">{area.label}</span>
                <span className="min-w-0 flex-1 truncate text-muted-foreground">
                  {areaSummary(area.id)}
                </span>
                {count > 0 ? (
                  <span className="flex items-center gap-1 text-foreground tabular-nums">
                    <ChangedDot />
                    {count}
                  </span>
                ) : null}
                <Icon icon={ICONS.next} size={11} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Overview() {
  return (
    <div className="mx-auto grid w-full max-w-[1120px] grid-cols-[minmax(0,1fr)_360px] items-start gap-x-8 gap-y-5 px-6 py-6">
      <div className="flex flex-col gap-6">
        <Health />
        <Quick />
      </div>
      <div className="flex flex-col gap-4 pt-1">
        <AgentStrip />
        <Areas />
      </div>
    </div>
  );
}
