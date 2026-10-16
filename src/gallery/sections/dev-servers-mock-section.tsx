/**
 * PROTOTYPE — throwaway. Question: where should Dev servers live, and how does a
 * user read and use it? Two placements on one route, switched by
 * `?variant=a|b` (A dock tab, B popover). Also `scenario`, `scope`, `width`,
 * `auto=0` so every state is reproducible by URL. Delete or absorb after the
 * owner picks (docs/specs/2026-10-09-dev-server-discovery.md).
 */
import { useSignal } from "@preact/signals";
import { useEffect, useMemo } from "preact/hooks";
import { SectionHead, Specimen } from "../specimen";
import { DevServersHarness, VARIANTS, WIDTHS, type Variant } from "./dev-servers-mock-harness";
import {
  SCENARIOS,
  createDevServerMock,
  type ScenarioId,
  type Scope,
} from "./dev-servers-mock-model";
import { DockVariant, PopoverVariant } from "./dev-servers-mock-variants";
import "./dev-servers-mock.css";

const SCAN_EVERY_MS = 1500;
const params = (): URLSearchParams => new URLSearchParams(window.location.search);
const pick = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T =>
  allowed.find((a) => a === value) ?? fallback;

/**
 * The gallery stub installs Tauri's hook, which makes `AgentRail` draw the
 * legacy rail. Dropped for the life of this section so the shipping card rail
 * shows (DECK-61 trap); `__deckHost` still answers the Electron facades.
 */
function useElectronRail(): void {
  useMemo(() => {
    Object.defineProperty(window, "__dsmTauri", {
      value: Object.getOwnPropertyDescriptor(window, "__TAURI_INTERNALS__"),
      configurable: true,
    });
    Reflect.deleteProperty(window, "__TAURI_INTERNALS__");
  }, []);
  useEffect(
    () => () => {
      const saved = (window as unknown as { __dsmTauri?: PropertyDescriptor }).__dsmTauri;
      if (saved !== undefined) {
        Object.defineProperty(window, "__TAURI_INTERNALS__", saved);
      }
    },
    [],
  );
}

function syncUrl(entries: Record<string, string>): void {
  const next = params();
  Object.entries(entries).forEach(([k, v]) => next.set(k, v));
  window.history.replaceState(null, "", `?${next.toString()}`);
}

export function DevServersMockSection() {
  useElectronRail();
  const q = params();
  const variant = useSignal<Variant>(pick(q.get("variant"), ["a", "b"], "a"));
  const scenario = useSignal<ScenarioId>(
    pick(
      q.get("scenario"),
      SCENARIOS.map((s) => s.id),
      "typical",
    ),
  );
  const width = useSignal(
    Number(
      pick(
        q.get("width"),
        WIDTHS.map((w) => String(w.px)),
        "360",
      ),
    ),
  );
  const auto = useSignal(q.get("auto") !== "0");
  const serverId = useSignal("");
  const mock = useMemo(
    () =>
      createDevServerMock(
        scenario.value,
        pick(q.get("scope"), ["worktree", "project", "all"], "worktree") as Scope,
      ),
    [scenario.value],
  );

  useEffect(() => {
    if (!auto.value) {
      return;
    }
    const id = window.setInterval(() => mock.scan(), SCAN_EVERY_MS);
    return () => window.clearInterval(id);
  }, [auto.value, mock]);

  // Prototype switcher: ←/→ cycles variants, but never steals the arrows from a focused control.
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (
        document.activeElement !== document.body ||
        (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
      ) {
        return;
      }
      variant.value = variant.value === "a" ? "b" : "a";
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    syncUrl({
      section: "dev-servers-mock",
      variant: variant.value,
      scenario: scenario.value,
      width: String(width.value),
      auto: auto.value ? "1" : "0",
    });
  }, [variant.value, scenario.value, width.value, auto.value]);

  return (
    <>
      <SectionHead
        title="Dev servers · prototype"
        blurb="Two placements for the same feature on one mock model. Every action is simulated: no IPC, no process scan, no browser, no clipboard."
      />
      <DevServersHarness
        mock={mock}
        scenario={scenario.value}
        variant={variant.value}
        width={width.value}
        auto={auto.value}
        serverId={serverId.value}
        onScenario={(id) => (scenario.value = id)}
        onWidth={(px) => (width.value = px)}
        onAuto={(on) => (auto.value = on)}
        onServer={(id) => (serverId.value = id)}
      />
      <Specimen
        name={
          variant.value === "a"
            ? "A — Dev servers tab in the side panel"
            : "B — Dev servers popover from the strip"
        }
        note="click a project or worktree in the real rail: the list follows it. ←/→ (focus on the page) flips A/B"
        surface="none"
        tall
      >
        {variant.value === "a" ? (
          <DockVariant key={`a-${scenario.value}`} mock={mock} width={width.value} />
        ) : (
          <PopoverVariant key={`b-${scenario.value}`} mock={mock} />
        )}
      </Specimen>
      <nav class="dsm-switcher" aria-label="Prototype variant">
        <button
          type="button"
          aria-label="Previous variant"
          onClick={() => (variant.value = variant.value === "a" ? "b" : "a")}
        >
          ‹
        </button>
        <span>{VARIANTS.find((v) => v.id === variant.value)?.name}</span>
        <button
          type="button"
          aria-label="Next variant"
          onClick={() => (variant.value = variant.value === "a" ? "b" : "a")}
        >
          ›
        </button>
      </nav>
    </>
  );
}
