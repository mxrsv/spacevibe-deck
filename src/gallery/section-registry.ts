import type { ComponentType } from "preact";
import { lazy } from "preact/compat";

/* Every section loads on demand: importing them all up front made each
   gallery page load transform and fetch nearly the whole app's module graph
   (334 `src/` modules on 2026-10-03) to show one section. A section's own
   stylesheet now arrives with it, so it must import every stylesheet it
   draws with rather than lean on a neighbour having loaded it. */
const AgentBoardSection = lazy(() =>
  import("./sections/agent-board-section").then((m) => m.AgentBoardSection),
);
const AttentionSection = lazy(() =>
  import("./sections/attention-section").then((m) => m.AttentionSection),
);
const BoardSection = lazy(() => import("./sections/board-section").then((m) => m.BoardSection));
const ChromeSection = lazy(() => import("./sections/chrome-section").then((m) => m.ChromeSection));
const ExplorerTreeSection = lazy(() =>
  import("./sections/explorer-tree-section").then((m) => m.ExplorerTreeSection),
);
const MatrixSection = lazy(() => import("./sections/matrix-section").then((m) => m.MatrixSection));
const NavigationSection = lazy(() =>
  import("./sections/navigation-section").then((m) => m.NavigationSection),
);
const AgentUsageSection = lazy(() =>
  import("./sections/navigation-section").then((m) => m.AgentUsageSection),
);
const RowBadgeSection = lazy(() =>
  import("./sections/row-badge-section").then((m) => m.RowBadgeSection),
);
const OverlaysSection = lazy(() =>
  import("./sections/overlays-section").then((m) => m.OverlaysSection),
);
const ThemesSection = lazy(() => import("./sections/themes-section").then((m) => m.ThemesSection));
const PopoversSection = lazy(() =>
  import("./sections/popovers-section").then((m) => m.PopoversSection),
);
const RowsSection = lazy(() => import("./sections/rows-section").then((m) => m.RowsSection));
const SeamSection = lazy(() => import("./sections/seam-section").then((m) => m.SeamSection));
const ToolbarSection = lazy(() =>
  import("./sections/toolbar-section").then((m) => m.ToolbarSection),
);
const TokensSection = lazy(() => import("./sections/tokens-section").then((m) => m.TokensSection));
const ExplorerChangesSection = lazy(() =>
  import("./sections/explorer-changes-section").then((m) => m.ExplorerChangesSection),
);
const UsagePageSection = lazy(() =>
  import("./sections/usage-page-section").then((m) => m.UsagePageSection),
);
const UsageReposSection = lazy(() =>
  import("./sections/usage-repos-section").then((m) => m.UsageReposSection),
);
const LaunchProfilesSection = lazy(() =>
  import("./sections/launch-profiles-section").then((m) => m.LaunchProfilesSection),
);
const LauncherSection = lazy(() =>
  import("./sections/launcher-section").then((m) => m.LauncherSection),
);
const LauncherS4MockSection = lazy(() =>
  import("./sections/launcher-s4-mock-section").then((m) => m.LauncherS4MockSection),
);
const PresetControlsSection = lazy(() =>
  import("./sections/preset-controls-section").then((m) => m.PresetControlsSection),
);
const RecipeRailSection = lazy(() =>
  import("./sections/recipe-states-rail").then((m) => m.RecipeRailSection),
);
const RecipeStageSection = lazy(() =>
  import("./sections/recipe-states-surfaces").then((m) => m.RecipeStageSection),
);
const RecipeDockSection = lazy(() =>
  import("./sections/recipe-states-surfaces").then((m) => m.RecipeDockSection),
);
const RecipeOverlaysSection = lazy(() =>
  import("./sections/recipe-states-surfaces").then((m) => m.RecipeOverlaysSection),
);
const RecipeSettingsSection = lazy(() =>
  import("./sections/recipe-states-surfaces").then((m) => m.RecipeSettingsSection),
);
const RailHierarchySection = lazy(() =>
  import("./sections/rail-hierarchy-section").then((m) => m.RailHierarchySection),
);
const ControlStatesSection = lazy(() =>
  import("./sections/control-states-section").then((m) => m.ControlStatesSection),
);

export interface GallerySection {
  readonly id: string;
  readonly label: string;
  readonly Section: ComponentType;
  /** Draws cells on their own themes through `applyScopedTheme`, light ones included. */
  readonly scopedThemes?: boolean;
}

/**
 * Order runs from the selected system outward: direction tokens, controls,
 * shell, then the surfaces that cover it. Historical comparison pages stay
 * out of this registry so the review surface shows one visual language only.
 *
 * A comparison page leaves once its direction ships or is dropped — the
 * registry entry and its files both go (2026-10-03); git history keeps the
 * drawing a choice was made against. A comparison whose `current` column is
 * no longer current only shows treatments that lost.
 *
 * `state matrix` returned on 2026-08-13. It was parked while the direction was
 * nine fixed hex values, where four theme columns would have been four copies
 * of one picture. Now that the direction derives from `--bg`/`--tone`, the
 * matrix is the evidence that the rebuild holds — so it sits directly under
 * `window chrome`, next to the shell it cross-checks.
 */
export const GALLERY_SECTIONS: readonly GallerySection[] = [
  { id: "tokens", label: "direction tokens", Section: TokensSection },
  { id: "rows", label: "config rows", Section: RowsSection },
  { id: "chrome", label: "window chrome", Section: ChromeSection },
  { id: "shared-controls", label: "shared controls · Base UI", Section: PresetControlsSection },
  { id: "small-ui", label: "small UI · states", Section: ControlStatesSection },
  // The UI recipes' state sheets (RCP-32): one per surface, graphite beside Deck Light.
  { id: "recipe-rail", label: "recipes · rail", Section: RecipeRailSection, scopedThemes: true },
  {
    id: "rail-hierarchy",
    label: "mock · rail hierarchy",
    Section: RailHierarchySection,
    scopedThemes: true,
  },
  { id: "recipe-stage", label: "recipes · stage", Section: RecipeStageSection, scopedThemes: true },
  { id: "recipe-dock", label: "recipes · dock", Section: RecipeDockSection, scopedThemes: true },
  {
    id: "recipe-overlays",
    label: "recipes · overlays",
    Section: RecipeOverlaysSection,
    scopedThemes: true,
  },
  {
    id: "recipe-settings",
    label: "recipes · settings",
    Section: RecipeSettingsSection,
    scopedThemes: true,
  },
  { id: "matrix", label: "native detail matrix", Section: MatrixSection, scopedThemes: true },
  { id: "navigation", label: "navigation", Section: NavigationSection },
  { id: "row-badge", label: "row badge", Section: RowBadgeSection, scopedThemes: true },
  { id: "agent-usage", label: "agent usage", Section: AgentUsageSection },
  { id: "usage-repos", label: "usage by repository", Section: UsageReposSection },
  { id: "toolbar", label: "feature toolbar", Section: ToolbarSection },
  { id: "attention", label: "needs-you chip", Section: AttentionSection, scopedThemes: true },
  { id: "seams", label: "seam system", Section: SeamSection },
  { id: "popovers", label: "popovers", Section: PopoversSection },
  { id: "overlays", label: "overlays", Section: OverlaysSection },
  { id: "themes", label: "themes", Section: ThemesSection },
  { id: "board", label: "open board", Section: BoardSection },
  { id: "agent-board", label: "agent board", Section: AgentBoardSection },
  { id: "explorer-tree", label: "explorer tree", Section: ExplorerTreeSection },
  {
    id: "launch-profiles",
    label: "launch profiles",
    Section: LaunchProfilesSection,
  },
  { id: "explorer-changes", label: "explorer changes", Section: ExplorerChangesSection },
  { id: "usage-page", label: "usage page", Section: UsagePageSection },
  { id: "launcher", label: "stage launcher", Section: LauncherSection, scopedThemes: true },
  {
    id: "launcher-s4",
    label: "launcher S4 mock",
    Section: LauncherS4MockSection,
    scopedThemes: true,
  },
];
