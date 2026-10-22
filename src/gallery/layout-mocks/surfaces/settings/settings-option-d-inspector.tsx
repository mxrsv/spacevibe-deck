import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { Badge } from "../../../../ui/controls/badge";
import { Button } from "../../../../ui/controls/button";
import { Input } from "../../../../ui/controls/input";
import { areaById, type AreaId, type ShellRegion } from "./settings-data";
import { matchSettings } from "./settings-match";
import {
  AboutPage,
  NotificationsPage,
  PrivacyPage,
  ResetPage,
  ShortcutsPage,
} from "./settings-option-d-areas";
import { AgentDetail, AgentsPage } from "./settings-option-d-agents";
import { RegionPage } from "./settings-option-d-region";
import {
  AREA_FLAG,
  OFF_SCREEN,
  REGIONS,
  areaSummary,
  changed,
  go,
  hoverRegion,
  query,
  regionLabel,
  retrySave,
  rowsOf,
  save,
  settingsOpen,
  valueOf,
  view,
} from "./settings-option-d-state";
import { AGENT_CONFIGS } from "./settings-setup-data";

export const INSPECTOR_WIDTH = 360;

const ON_SCREEN_AREA: Readonly<Partial<Record<AreaId, ShellRegion>>> = {
  appearance: "rail",
  terminal: "terminal",
  browser: "browser",
};

/** The regions search hits live in, for the marks on the shell. */
export function searchRegions(): ReadonlySet<ShellRegion> {
  const found = new Set<ShellRegion>();
  for (const hit of matchSettings(query.value)) {
    const region = hit.kind === "setting" ? regionOfKey(hit.id) : ON_SCREEN_AREA[hit.area];
    if (region) found.add(region);
  }
  return found;
}

function regionOfKey(key: string): ShellRegion | undefined {
  for (const region of REGIONS) {
    if (rowsOf(region.id).some((row) => row.key === key)) return region.id;
  }
  return undefined;
}

function SaveStatus() {
  const status = save.value;
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-xs text-foreground" aria-live="polite">
      {status === "failed" ? (
        <>
          <span>Couldn't save</span>
          <Button size="xs" variant="outline" onClick={retrySave}>
            Retry
          </Button>
        </>
      ) : (
        <span className={status === "saving" ? "text-muted-foreground" : ""}>
          {status === "saving" ? "Saving…" : "Saved"}
        </span>
      )}
    </span>
  );
}

function Header({ title, back }: { readonly title: string; readonly back: (() => void) | null }) {
  return (
    <header className="flex h-10 shrink-0 items-center gap-1 border-b px-2">
      {back ? (
        <Button variant="ghost" size="icon-sm" aria-label="Back to Settings" onClick={back}>
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} aria-hidden="true" />
        </Button>
      ) : null}
      <h2 className="m-0 min-w-0 flex-1 truncate px-1 text-xs font-medium text-foreground">
        {title}
      </h2>
      <SaveStatus />
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Close Settings, Escape"
        onClick={() => {
          settingsOpen.value = false;
        }}
      >
        <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" />
      </Button>
    </header>
  );
}

function Entry({
  label,
  detail,
  flag,
  onOpen,
  onHover,
}: {
  readonly label: string;
  readonly detail?: string;
  readonly flag?: string;
  readonly onOpen: () => void;
  readonly onHover?: (on: boolean) => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        onPointerEnter={() => onHover?.(true)}
        onPointerLeave={() => onHover?.(false)}
        onFocus={() => onHover?.(true)}
        onBlur={() => onHover?.(false)}
        className="flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <span className="text-foreground">{label}</span>
        {flag ? <Badge variant="outline">{flag}</Badge> : null}
        <span className="ml-auto tabular-nums text-muted-foreground">{detail}</span>
        <HugeiconsIcon
          icon={ArrowRight01Icon}
          size={12}
          strokeWidth={2}
          aria-hidden="true"
          className="shrink-0 text-muted-foreground"
        />
      </button>
    </li>
  );
}

function openArea(area: AreaId) {
  const region = ON_SCREEN_AREA[area];
  go(region ? { page: "region", region } : { page: "area", area });
}

function Results() {
  const hits = matchSettings(query.value);
  if (hits.length === 0) {
    return (
      <p role="status" className="m-0 px-5 py-6 text-xs text-muted-foreground">
        Nothing matches "{query.value}"
      </p>
    );
  }
  return (
    <ul aria-label="Results" className="m-0 flex list-none flex-col p-0 px-1">
      {hits.map((hit) => {
        const region = hit.kind === "setting" ? regionOfKey(hit.id) : ON_SCREEN_AREA[hit.area];
        return (
          <Entry
            key={`${hit.kind}:${hit.id}`}
            label={hit.label}
            detail={region ? regionLabel(region) : areaById(hit.area).label}
            onHover={(on) => {
              hoverRegion.value = on && region ? region : null;
            }}
            onOpen={() => {
              if (hit.kind === "agent") go({ page: "agent", id: hit.id });
              else if (region) go({ page: "region", region });
              else openArea(hit.area);
            }}
          />
        );
      })}
    </ul>
  );
}

function Root() {
  const searching = query.value.trim() !== "";
  return (
    <div className="flex flex-col gap-3 pb-3">
      <div className="sticky top-0 z-10 bg-background px-3 pt-3">
        <div className="relative">
          <HugeiconsIcon
            icon={Search01Icon}
            size={13}
            strokeWidth={2}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label="Search settings"
            placeholder="Search settings"
            className="pl-7"
            value={query.value}
            onChange={(event) => {
              query.value = event.currentTarget.value;
            }}
          />
        </div>
      </div>
      {searching ? (
        <Results />
      ) : (
        <>
          <nav aria-label="On screen" className="px-1">
            <h3 className="m-0 px-3 pb-1 text-[11px] font-medium text-muted-foreground">
              On screen
            </h3>
            <ul className="m-0 flex list-none flex-col p-0">
              {REGIONS.map((region) => {
                const rows = rowsOf(region.id);
                const dirty = rows.filter(changed).length;
                void rows.map(valueOf);
                return (
                  <Entry
                    key={region.id}
                    label={region.label}
                    detail={dirty > 0 ? `${dirty} changed` : `${rows.length}`}
                    onHover={(on) => {
                      hoverRegion.value = on ? region.id : null;
                    }}
                    onOpen={() => go({ page: "region", region: region.id })}
                  />
                );
              })}
            </ul>
          </nav>
          <nav aria-label="Elsewhere" className="px-1">
            <h3 className="m-0 px-3 pb-1 text-[11px] font-medium text-muted-foreground">
              Elsewhere
            </h3>
            <ul className="m-0 flex list-none flex-col p-0">
              {OFF_SCREEN.map((area) => (
                <Entry
                  key={area}
                  label={areaById(area).label}
                  flag={AREA_FLAG[area]}
                  detail={areaSummary(area)}
                  onOpen={() => go({ page: "area", area })}
                />
              ))}
            </ul>
          </nav>
        </>
      )}
    </div>
  );
}

function AreaPage({ area, hits }: { readonly area: AreaId; readonly hits: ReadonlySet<string> }) {
  if (area === "agents") return <AgentsPage />;
  if (area === "shortcuts") return <ShortcutsPage />;
  if (area === "notifications") return <NotificationsPage hits={hits} />;
  if (area === "links-editor")
    return <RegionPage region="dock" label="Links & editor" hits={hits} />;
  if (area === "about") return <AboutPage />;
  if (area === "privacy") return <PrivacyPage />;
  return <ResetPage />;
}

/** The dock slot while Settings is open: root list, then one region's page at a time. */
export function Inspector() {
  const page = view.value;
  const hits = new Set(
    matchSettings(query.value)
      .filter((hit) => hit.kind === "setting")
      .map((hit) => hit.id),
  );
  let title = "Settings";
  let back: (() => void) | null = null;
  let body = <Root />;
  if (page.page === "region") {
    title = regionLabel(page.region);
    back = () => go({ page: "root" });
    body = <RegionPage region={page.region} hits={hits} />;
  } else if (page.page === "area") {
    title = areaById(page.area).label;
    back = () => go({ page: "root" });
    body = <AreaPage area={page.area} hits={hits} />;
  } else if (page.page === "agent") {
    title = AGENT_CONFIGS.find((item) => item.id === page.id)?.name ?? "Agent";
    back = () => go({ page: "area", area: "agents" });
    body = <AgentDetail id={page.id} />;
  }
  return (
    <aside
      aria-label="Settings"
      data-dk-inspector=""
      style={{ width: INSPECTOR_WIDTH }}
      className="flex shrink-0 flex-col border-l bg-background"
    >
      <Header title={title} back={back} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {page.page === "root" ? body : <div className="pt-3">{body}</div>}
      </div>
    </aside>
  );
}
