import { cn } from "cn";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { Button } from "../../../../ui/controls/button";
import { AGENT_NAME, STATE_LABEL, type MockAgent } from "../../layout-fixture";
import type { ShellRegion } from "./settings-data";
import { searchRegions } from "./settings-option-d-inspector";
import {
  activeRegion,
  flag,
  go,
  hoverRegion,
  num,
  query,
  regionLabel,
  settingsOpen,
  str,
  values,
  view,
} from "./settings-option-d-state";

interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

type Rects = Partial<Record<ShellRegion, Rect>>;

const STATUS_HEIGHT = 24;
const CHIP_INSET = 8;

/** Where each region sits in the live shell, read from its elements so the marks never drift. */
function measure(root: HTMLElement): Rects & { footer?: Rect } {
  const origin = root.getBoundingClientRect();
  const rect = (el: Element | null | undefined): Rect | undefined => {
    if (!el) return undefined;
    const box = el.getBoundingClientRect();
    return { x: box.left - origin.left, y: box.top - origin.top, w: box.width, h: box.height };
  };
  const terminal = rect(root.querySelector("main > :last-child"));
  const rects: Rects & { footer?: Rect } = {
    rail: rect(root.querySelector('aside[aria-label="Agents"]')),
    terminal,
  };
  if (terminal) {
    rects["status-bar"] = {
      x: terminal.x,
      y: terminal.y + terminal.h - STATUS_HEIGHT,
      w: terminal.w,
      h: STATUS_HEIGHT,
    };
  }
  const browser = rect(root.querySelector('aside button[aria-label="Browser"]'));
  if (browser) {
    rects.browser = {
      x: browser.x - 3,
      y: browser.y - 3,
      w: browser.w + 6,
      h: browser.h + 6,
    };
  }
  return rects;
}

const same = (a: Rects, b: Rects) => JSON.stringify(a) === JSON.stringify(b);

function useRects(host: { current: HTMLElement | null }) {
  const [rects, setRects] = useState<Rects>({});
  useLayoutEffect(() => {
    const root = host.current?.parentElement;
    if (!root) return;
    const update = () => {
      const next = measure(root);
      setRects((prev) => (same(prev, next) ? prev : next));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    for (const el of root.querySelectorAll("aside, main")) observer.observe(el);
    return () => observer.disconnect();
  });
  return rects;
}

function Mark({
  region,
  rect,
  chip,
  selected,
  lit,
}: {
  readonly region: ShellRegion;
  readonly rect: Rect;
  readonly chip: preact.JSX.CSSProperties;
  readonly selected: boolean;
  readonly lit: boolean;
}) {
  return (
    <>
      <div
        aria-hidden="true"
        style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
        className={cn(
          "pointer-events-none absolute rounded-sm border border-dashed border-foreground/70 transition-colors",
          selected &&
            "border-solid border-primary bg-primary/[0.06] ring-1 ring-primary ring-inset",
          lit && !selected && "border-solid border-primary ring-1 ring-primary ring-inset",
        )}
      />
      <Button
        variant={selected ? "default" : "outline"}
        size="sm"
        aria-label={`${regionLabel(region)} settings`}
        aria-pressed={selected}
        style={chip}
        className={cn("pointer-events-auto absolute z-10 bg-background", selected && "bg-primary")}
        onClick={() => go({ page: "region", region })}
        onPointerEnter={() => {
          hoverRegion.value = region;
        }}
        onPointerLeave={() => {
          hoverRegion.value = null;
        }}
      >
        {regionLabel(region)}
      </Button>
    </>
  );
}

function StatusStrip({ rect, agent }: { readonly rect: Rect; readonly agent: MockAgent }) {
  return (
    <div
      aria-label="Status bar"
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
      className="pointer-events-none absolute flex items-center gap-3 border-t bg-background px-3 font-mono text-[11px] text-muted-foreground"
    >
      <span className="text-foreground">{AGENT_NAME[agent.kind]}</span>
      <span>{STATE_LABEL[agent.state]}</span>
      <span className="tabular-nums">
        {str("fontFamily")} {num("fontSize")}px
      </span>
    </div>
  );
}

/**
 * Settings mode on the shell: a mark per region (outline plus a clickable label) drawn over the
 * live shell, never over the inspector's controls. Also owns the chords: ⌘, toggles, Esc leaves.
 */
export function DeckOverlay({ agent }: { readonly agent: MockAgent }) {
  const host = useRef<HTMLDivElement>(null);
  const rects = useRects(host);
  useLayoutEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey && event.key === ",") {
        event.preventDefault();
        settingsOpen.value = !settingsOpen.value;
      } else if (event.key === "Escape" && settingsOpen.value && !event.defaultPrevented) {
        settingsOpen.value = false;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  // Reading these subscribes the overlay to every edit that changes what it draws.
  void values.value;
  const open = settingsOpen.value;
  const shown = view.value;
  const lit = new Set<ShellRegion>(searchRegions());
  if (hoverRegion.value) lit.add(hoverRegion.value);
  const selected = open && shown.page === "region" ? activeRegion() : null;
  const statusBar = rects["status-bar"];
  const shellWidth = host.current?.parentElement?.clientWidth ?? 0;
  const rail = rects.rail;
  const terminal = rects.terminal;
  const browser = rects.browser;
  void query.value;
  return (
    <div ref={host} className="pointer-events-none absolute inset-0 z-30">
      <style>{`main pre { font-family: "${str("fontFamily")}", ui-monospace, monospace !important; font-size: ${num("fontSize")}px !important; line-height: ${num("lineHeight")} !important; }`}</style>
      {open && flag("showStatusBar") && statusBar ? (
        <StatusStrip rect={statusBar} agent={agent} />
      ) : null}
      {open && rail ? (
        <Mark
          region="rail"
          rect={rail}
          chip={{ top: CHIP_INSET, right: shellWidth - (rail.x + rail.w) + CHIP_INSET }}
          selected={selected === "rail"}
          lit={lit.has("rail")}
        />
      ) : null}
      {open && terminal ? (
        <Mark
          region="terminal"
          rect={{ ...terminal, h: terminal.h - STATUS_HEIGHT }}
          chip={{
            left: terminal.x + CHIP_INSET,
            top: terminal.y + terminal.h - STATUS_HEIGHT - 32,
          }}
          selected={selected === "terminal"}
          lit={lit.has("terminal")}
        />
      ) : null}
      {open && statusBar ? (
        <Mark
          region="status-bar"
          rect={statusBar}
          chip={{
            right: shellWidth - (statusBar.x + statusBar.w) + CHIP_INSET,
            top: statusBar.y - 1,
          }}
          selected={selected === "status-bar"}
          lit={lit.has("status-bar")}
        />
      ) : null}
      {open && browser ? (
        <Mark
          region="browser"
          rect={browser}
          chip={{ left: browser.x, top: browser.y - 30 }}
          selected={selected === "browser"}
          lit={lit.has("browser")}
        />
      ) : null}
    </div>
  );
}
