/** Gallery-only observations. Never used by a discovery service or a host facade. */
export type ListenerState = "Running" | "Stopped" | "Unknown";
export type Scenario = "mixed" | "many" | "scanning" | "empty" | "failed";

export interface MockServer {
  readonly id: string;
  readonly name: string;
  readonly checkout: string;
  readonly port: number;
  readonly state: ListenerState;
  readonly source: "Deck" | "External";
  readonly terminal?: string;
  readonly url?: string;
  readonly protocol: string;
  readonly observed: string;
}

export const CONTEXTS = [
  { id: "all", label: "All workspace projects", path: "Registered workspace roots" },
  { id: "deck", label: "spacevibe-deck · all checkouts", path: "/work/spacevibe-deck + worktrees" },
  { id: "main", label: "spacevibe-deck · main", path: "/work/spacevibe-deck" },
  { id: "hero", label: "spacevibe-deck · feat/hero", path: "/work/deck-worktrees/hero" },
  { id: "billing", label: "spacevibe-deck · fix/billing", path: "/work/deck-worktrees/billing" },
  { id: "academy", label: "spacevibe-academy · main", path: "/work/spacevibe-academy" },
] as const;
export type ContextId = (typeof CONTEXTS)[number]["id"];

const BASE: readonly MockServer[] = [
  {
    id: "frontend",
    name: "Frontend",
    checkout: "main",
    port: 5173,
    state: "Running",
    source: "Deck",
    terminal: "Terminal 1 · npm run dev",
    url: "http://localhost:5173/",
    protocol: "HTTP 200 · protocol identified",
    observed: "Observed just now",
  },
  {
    id: "api",
    name: "API",
    checkout: "main",
    port: 3001,
    state: "Running",
    source: "External",
    url: "http://localhost:3001/",
    protocol: "HTTP 500 · application error",
    observed: "Observed just now · started before Deck",
  },
  {
    id: "storybook",
    name: "Storybook",
    checkout: "main",
    port: 6006,
    state: "Stopped",
    source: "Deck",
    terminal: "Terminal 2 · npm run storybook",
    url: "http://localhost:6006/",
    protocol: "HTTP identified previously",
    observed: "Absent in two complete scans · 12s ago",
  },
  {
    id: "hero",
    name: "Frontend",
    checkout: "hero",
    port: 5174,
    state: "Running",
    source: "External",
    url: "http://localhost:5174/",
    protocol: "HTTP 200 · protocol identified",
    observed: "Observed just now · VS Code",
  },
  {
    id: "billing",
    name: "Frontend",
    checkout: "billing",
    port: 5176,
    state: "Running",
    source: "Deck",
    terminal: "Terminal 3 · npm run dev",
    url: "http://localhost:5176/",
    protocol: "HTTP 404 · route not found",
    observed: "Observed just now",
  },
  {
    id: "socket",
    name: "Unidentified listener",
    checkout: "main",
    port: 9229,
    state: "Running",
    source: "External",
    protocol: "Protocol unknown · no verified web URL",
    observed: "Observed just now",
  },
  {
    id: "stale",
    name: "Preview",
    checkout: "hero",
    port: 4173,
    state: "Unknown",
    source: "External",
    url: "http://localhost:4173/",
    protocol: "HTTP identified previously · evidence stale",
    observed: "Last observed 48s ago",
  },
  {
    id: "tls",
    name: "Secure preview",
    checkout: "billing",
    port: 8443,
    state: "Running",
    source: "External",
    protocol: "TLS certificate error · HTTP unverified",
    observed: "Observed just now",
  },
];

const LONG_URL =
  "http://localhost:5180/preview/organizations/spacevibe/projects/deck/worktrees/feat-navigation-refresh?view=development&locale=en&experiment=server-discovery";

export function scenarioRows(scenario: Scenario): readonly MockServer[] {
  if (scenario === "empty" || scenario === "scanning") return [];
  if (scenario === "failed")
    return BASE.map((row) => ({
      ...row,
      state: "Unknown",
      observed: "Last observed 48s ago · scan failed",
    }));
  if (scenario !== "many") return BASE;
  return [
    ...BASE,
    ...Array.from({ length: 16 }, (_, index): MockServer => ({
      id: `preview-${index}`,
      name: index === 0 ? "Long URL preview" : `Package preview ${index + 1}`,
      checkout: index % 2 === 0 ? "main" : "hero",
      port: 5180 + index,
      state: "Running",
      source: "External",
      url: index === 0 ? LONG_URL : `http://localhost:${5180 + index}/`,
      protocol: "HTTP 200 · protocol identified",
      observed: "Observed just now",
    })),
  ];
}

export function inContext(row: MockServer, context: ContextId): boolean {
  return context === "all" || context === "deck" || row.checkout === context;
}
