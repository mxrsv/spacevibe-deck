import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";
import { cn } from "cn";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon, Search01Icon, Settings02Icon } from "@hugeicons/core-free-icons";
import { Button } from "../../../../ui/controls/button";
import { Input } from "../../../../ui/controls/input";
import { Kbd } from "../../../../ui/controls/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../../ui/controls/tooltip";
import { Separator } from "../../../../ui/controls/separator";
import { AREAS, SETTINGS, areaById, type AreaId } from "./settings-data";
import { matchSettings, type SettingHit } from "./settings-match";
import {
  AgentDetail,
  AgentDetailHeader,
  AgentList,
  AgentListRow,
} from "./settings-option-b-agents";
import {
  AboutPanel,
  NotificationsBlocked,
  PrivacyPanel,
  ResetPanel,
} from "./settings-option-b-panels";
import { Confirm, GROUP_LABEL, RowGroups } from "./settings-option-b-rows";
import { ShortcutGroups } from "./settings-option-b-shortcuts";
import {
  agentOpen,
  agents,
  areaId,
  changedIn,
  commit,
  defaultKeysOf,
  isChangedNow,
  query,
  resetRows,
  resetShortcuts,
  saveState,
  showValue,
  keysOf,
} from "./settings-option-b-state";
import { HEALTH, SHORTCUTS } from "./settings-setup-data";

const SETUP_FROM = AREAS.findIndex((area) => area.id === "about");

function SaveStatus() {
  const state = saveState.value;
  return (
    <span role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
      {state === "saved" ? (
        <>
          <HugeiconsIcon
            icon={CheckmarkCircle02Icon}
            size={12}
            strokeWidth={2}
            aria-hidden="true"
          />
          Saved
        </>
      ) : state === "saving" ? (
        "Saving…"
      ) : (
        <>
          <span className="text-destructive">Couldn't save</span>
          <Button size="sm" variant="outline" onClick={commit}>
            Retry
          </Button>
        </>
      )}
    </span>
  );
}

/** Match count per area while searching; otherwise a dot when the setup has a problem there. */
function AreaTrail({
  id,
  hits,
}: {
  readonly id: AreaId;
  readonly hits: readonly SettingHit[] | null;
}) {
  if (hits) {
    const count = hits.filter((hit) => hit.area === id).length;
    return <span className="text-xs tabular-nums text-muted-foreground">{count}</span>;
  }
  const issue = HEALTH.find((item) => item.area === id && item.severity === "error");
  if (!issue) return null;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            role="img"
            aria-label={issue.title}
            className="size-1.5 rounded-full bg-destructive"
          />
        }
      />
      <TooltipContent>{issue.title}</TooltipContent>
    </Tooltip>
  );
}

function AreaList({ hits }: { readonly hits: readonly SettingHit[] | null }) {
  const pick = (id: AreaId) => {
    if (hits && !hits.some((hit) => hit.area === id)) return;
    areaId.value = id;
    agentOpen.value = null;
    if (hits) document.getElementById(`b-area-${id}`)?.scrollIntoView({ block: "start" });
  };
  return (
    <aside
      aria-label="Settings areas"
      className="flex w-[216px] shrink-0 flex-col gap-2 border-r p-2"
    >
      <div className="relative">
        <HugeiconsIcon
          icon={Search01Icon}
          size={12}
          strokeWidth={2}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="Search settings"
          placeholder="Search settings"
          value={query.value}
          onInput={(event) => {
            query.value = event.currentTarget.value;
          }}
          className="pr-2 pl-7"
        />
      </div>
      <nav aria-label="Areas" className="flex flex-col gap-0.5">
        {AREAS.map((area, index) => (
          <div key={area.id}>
            {index === SETUP_FROM ? <Separator className="my-1.5" /> : null}
            <Button
              variant="ghost"
              aria-current={areaId.value === area.id ? "page" : undefined}
              aria-disabled={hits !== null && !hits.some((hit) => hit.area === area.id)}
              className={cn(
                "h-7 w-full justify-start gap-2 font-normal",
                areaId.value === area.id && "bg-muted font-medium",
              )}
              onClick={() => pick(area.id)}
            >
              <span className="flex-1 text-left">{area.label}</span>
              <AreaTrail id={area.id} hits={hits} />
            </Button>
          </div>
        ))}
      </nav>
    </aside>
  );
}

function ResetPage({ area }: { readonly area: AreaId }) {
  const [open, setOpen] = useState(false);
  const rows = SETTINGS.filter((setting) => setting.area === area && isChangedNow(setting));
  const shortcuts =
    area === "shortcuts"
      ? SHORTCUTS.filter(
          (item) =>
            changedIn("shortcuts") > 0 && keysOf(item).join() !== defaultKeysOf(item).join(),
        )
      : [];
  const lines = [
    ...rows.map(
      (row) =>
        `${row.label}: ${showValue(row.control, row.control.value)} → ${showValue(row.control, row.control.fallback)}`,
    ),
    ...shortcuts.map(
      (item) => `${item.label}: ${keysOf(item).join("")} → ${defaultKeysOf(item).join("")}`,
    ),
  ];
  if (area === "agents" || area === "about" || area === "privacy" || area === "reset") return null;
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        disabled={lines.length === 0}
        onClick={() => setOpen(true)}
      >
        Reset page
      </Button>
      <Confirm
        open={open}
        onOpenChange={setOpen}
        title={`Reset ${areaById(area).label}?`}
        lines={lines}
        confirmLabel={`Reset ${lines.length}`}
        onConfirm={() => (area === "shortcuts" ? resetShortcuts() : resetRows(rows))}
      />
    </>
  );
}

function AreaBody({ area }: { readonly area: AreaId }) {
  if (area === "agents") return <AgentList />;
  if (area === "shortcuts") return <ShortcutGroups />;
  if (area === "about") return <AboutPanel />;
  if (area === "privacy") return <PrivacyPanel />;
  if (area === "reset") return <ResetPanel />;
  return (
    <>
      {area === "notifications" ? <NotificationsBlocked /> : null}
      <RowGroups rows={SETTINGS.filter((setting) => setting.area === area)} />
    </>
  );
}

function PageHeader({ children }: { readonly children: ComponentChildren }) {
  return (
    <header className="sticky top-0 z-10 border-b bg-background">
      <div className="flex h-12 max-w-3xl items-center gap-3 px-6">{children}</div>
    </header>
  );
}

function Results({ hits, text }: { readonly hits: readonly SettingHit[]; readonly text: string }) {
  const clear = () => {
    query.value = "";
  };
  return (
    <>
      <PageHeader>
        <h1 className="m-0 text-sm font-medium">Results for “{text}”</h1>
        <span className="text-xs tabular-nums text-muted-foreground">{hits.length}</span>
        <span className="flex-1" />
        <SaveStatus />
        <Button size="sm" variant="ghost" onClick={clear}>
          Clear
        </Button>
      </PageHeader>
      <div className="max-w-3xl px-6 py-4">
        {hits.length === 0 ? (
          <div className="py-16 text-center text-xs">
            <p className="m-0 text-sm font-medium">No setting matches “{text}”</p>
            <Button className="mt-3" size="sm" variant="outline" onClick={clear}>
              Clear search
            </Button>
          </div>
        ) : (
          AREAS.filter((area) => hits.some((hit) => hit.area === area.id)).map((area) => {
            const mine = hits.filter((hit) => hit.area === area.id);
            const keys = new Set(mine.filter((hit) => hit.kind === "setting").map((hit) => hit.id));
            const shortcutIds = mine.filter((hit) => hit.kind === "shortcut").map((hit) => hit.id);
            const agentIds = new Set(
              mine.filter((hit) => hit.kind === "agent").map((hit) => hit.id),
            );
            return (
              <section
                key={area.id}
                id={`b-area-${area.id}`}
                className="mb-6 scroll-mt-14 last:mb-0"
              >
                <h2 className={cn(GROUP_LABEL, "m-0 border-b pb-1.5")}>{area.label}</h2>
                <RowGroups
                  headings={false}
                  rows={SETTINGS.filter((setting) => keys.has(setting.key))}
                />
                {agentIds.size > 0 ? (
                  <div>
                    {agents.value
                      .filter((agent) => agentIds.has(agent.id))
                      .map((agent) => (
                        <AgentListRow key={agent.id} agent={agent} />
                      ))}
                  </div>
                ) : null}
                {shortcutIds.length > 0 ? <ShortcutGroups only={shortcutIds} /> : null}
                {mine.every((hit) => hit.kind === "area") ? (
                  <Button
                    variant="ghost"
                    className="mt-1"
                    onClick={() => {
                      query.value = "";
                      areaId.value = area.id;
                    }}
                  >
                    Open {area.label}
                  </Button>
                ) : null}
              </section>
            );
          })
        )}
      </div>
    </>
  );
}

function AreaPage({ area }: { readonly area: AreaId }) {
  const agent =
    area === "agents" && agentOpen.value
      ? agents.value.find((item) => item.id === agentOpen.value)
      : undefined;
  const changed = changedIn(area);
  return (
    <>
      <PageHeader>
        {agent ? (
          <AgentDetailHeader agent={agent} />
        ) : (
          <>
            <h1 className="m-0 text-sm font-medium">{areaById(area).label}</h1>
            {changed > 0 ? (
              <span className="text-xs tabular-nums text-muted-foreground">{changed} changed</span>
            ) : null}
          </>
        )}
        <span className="flex-1" />
        <SaveStatus />
        {agent ? null : <ResetPage area={area} />}
      </PageHeader>
      <div className="max-w-3xl px-6 py-4">
        {agent ? <AgentDetail key={agent.id} agent={agent} /> : <AreaBody area={area} />}
      </div>
    </>
  );
}

/** Settings as a stage view: area list and one scrolling page, the rail stays beside it. */
export function SettingsStage({ onClose }: { readonly onClose: () => void }) {
  const text = query.value.trim();
  const hits = text ? matchSettings(text) : null;
  return (
    <section aria-label="Settings" className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-9 shrink-0 items-center gap-2 border-b px-3 text-xs">
        <HugeiconsIcon icon={Settings02Icon} size={14} strokeWidth={1.8} aria-hidden="true" />
        <h2 className="m-0 flex-1 text-xs font-medium">Settings</h2>
        <Button size="sm" variant="ghost" onClick={onClose}>
          Close
          <Kbd>Esc</Kbd>
        </Button>
      </header>
      <div className="flex min-h-0 flex-1">
        <AreaList hits={hits} />
        <div className="min-w-0 flex-1 overflow-y-auto" data-testid="settings-page">
          {hits ? <Results hits={hits} text={text} /> : <AreaPage area={areaId.value} />}
        </div>
      </div>
    </section>
  );
}
