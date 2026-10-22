import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useRef } from "preact/hooks";
import { Button } from "../../../../ui/controls/button";
import { Input } from "../../../../ui/controls/input";
import { Kbd } from "../../../../ui/controls/kbd";
import { TrafficLights } from "../../agent-parts";
import type { SurfaceOption } from "../surface-types";
import { areaById } from "./settings-data";
import { Overview } from "./settings-option-c-overview";
import { AreaPage, ChangedPage, SearchPage } from "./settings-option-c-pages";
import { ICONS, Icon, SaveStatus } from "./settings-option-c-parts";
import { agents, go, query, route, settingsOpen } from "./settings-option-c-state";

function Crumbs() {
  const current = route.value;
  const parts: { label: string; onClick?: () => void }[] = [];
  if (current.page === "area") {
    parts.push({ label: areaById(current.area).label });
    const agent = current.agent && agents.value.find((item) => item.id === current.agent);
    if (agent) {
      parts[0].onClick = () => go({ page: "area", area: current.area });
      parts.push({ label: agent.name });
    }
  } else if (current.page === "changed") {
    parts.push({ label: "Changed" });
  }
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm">
      {parts.length === 0 ? (
        <span className="px-2 font-medium">Settings</span>
      ) : (
        <Button size="sm" variant="ghost" onClick={() => go({ page: "overview" })}>
          <Icon icon={ICONS.back} size={12} />
          Settings
        </Button>
      )}
      {parts.map((part, index) => (
        <span key={part.label} className="flex items-center gap-1">
          <span aria-hidden="true" className="text-muted-foreground">
            /
          </span>
          {part.onClick ? (
            <Button size="sm" variant="ghost" onClick={part.onClick}>
              {part.label}
            </Button>
          ) : (
            <span
              className="px-2 font-medium"
              aria-current={index === parts.length - 1 ? "page" : undefined}
            >
              {part.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

function Header() {
  const search = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key === "/" && !/INPUT|TEXTAREA/.test(target.tagName)) {
        event.preventDefault();
        search.current?.querySelector("input")?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <header className="flex h-12 shrink-0 items-center gap-4 border-b px-3">
      <TrafficLights className="ml-0.5 mr-2" />
      <Crumbs />
      <div ref={search} className="relative ml-auto w-80">
        <span className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-muted-foreground">
          <HugeiconsIcon icon={Search01Icon} size={13} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <Input
          type="search"
          aria-label="Search settings"
          placeholder="Search settings"
          className="h-7 pl-7 text-xs"
          value={query.value}
          onInput={(event) => (query.value = (event.currentTarget as HTMLInputElement).value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && query.value) {
              event.stopPropagation();
              query.value = "";
            }
          }}
        />
      </div>
      <SaveStatus />
      <Button size="sm" variant="outline" onClick={() => (settingsOpen.value = false)}>
        Close
        <Kbd>Esc</Kbd>
      </Button>
    </header>
  );
}

function Body() {
  if (query.value.trim()) return <SearchPage />;
  const current = route.value;
  if (current.page === "area") return <AreaPage area={current.area} />;
  if (current.page === "changed") return <ChangedPage />;
  return <Overview />;
}

function SettingsWindow() {
  return (
    <div
      role="dialog"
      aria-label="Settings"
      className="absolute inset-0 z-40 flex flex-col bg-background text-foreground"
    >
      <Header />
      <main className="min-h-0 flex-1 overflow-y-auto">
        <Body />
      </main>
    </div>
  );
}

/** ⌘, toggles and Esc closes; mounted even while closed so the chord can reopen it. */
function Keys() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey && event.key === ",") {
        event.preventDefault();
        settingsOpen.value = !settingsOpen.value;
      } else if (
        event.key === "Escape" &&
        settingsOpen.value &&
        !event.defaultPrevented &&
        !document.querySelector('[data-slot="dialog-content"], [data-slot="select-content"]')
      ) {
        settingsOpen.value = false;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}

/**
 * State first: the whole window opens on a dashboard of the setup's health, with the few
 * controls people change; every part of it drills into its full area page.
 */
export const SETTINGS_C: SurfaceOption = {
  id: "c",
  label: "Control center",
  concept:
    "State first: one overview shows what needs fixing and the few controls people change, and every part drills into its full area.",
  area: ["chrome-only"],
  frame: "shell",
  slots: {
    settings: {
      open: () => settingsOpen.value,
      toggle: () => (settingsOpen.value = !settingsOpen.value),
    },
    overlay: () => (
      <>
        <Keys />
        {settingsOpen.value ? <SettingsWindow /> : null}
      </>
    ),
  },
};
