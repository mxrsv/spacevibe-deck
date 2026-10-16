import {
  Article,
  ChatText,
  ClipboardText,
  File,
  FileCode,
  FileImage,
  FilePlus,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  FolderSimple,
  Gauge,
  Gear,
  GithubLogo,
  PaperPlaneTilt,
  Play,
  PushPin,
  PushPinSlash,
  Robot,
  SidebarSimple,
  Stop,
  TerminalWindow,
  Trash,
  type Icon,
} from "@phosphor-icons/react";

/**
 * The one place Phosphor's presentation defaults are set (`DL-14.1`). Surfaces
 * choose *which* icon means what and own the accessible name on the button
 * around it; this component owns only how every icon is drawn.
 *
 * Phosphor has no `strokeWidth`: weight is a discrete family. Since 2026-10-09
 * (owner) the family is `bold` for every icon except the bodies in
 * `SOLID_ICONS` below and the surface-scoped `filled` treatment requested by a
 * caller. `regular` draws a 16/256 stroke, about 0.8px at the 13px chrome size
 * and thinner than the 11px label beside it; `bold` draws 24/256, about 1.2px.
 *
 * The app spent 2026-08-19 at `fill` for everything, and the owner reversed it
 * the same day after seeing it run. The reason is in the shapes. Phosphor's
 * `fill` does three different things depending on the icon — a body goes solid
 * (folder, trash, robot), a stroke figure merely thickens (`ArrowLeft`,
 * `GitBranch`), and a bare glyph CHANGES SHAPE: `X`, `Plus`, `Minus` and
 * `Check` become a solid square with the mark knocked out, a caret becomes a
 * solid triangle, and a split layout reads as a pause button. So only bodies
 * go solid; everything else takes the heavier outline.
 */

/**
 * The icons that draw solid everywhere: objects with a body, whose silhouette
 * survives filling — the project folder in the rail is the reference. Kept as
 * a SET OF COMPONENTS rather than an open `weight` prop on `DeckIcon`: the
 * separate `filled` boolean is reserved for owner-approved, surface-scoped
 * treatments and cannot introduce a third weight. Identity, not `displayName`:
 * a minifier may drop the name (see `iconModifier`), and a silently-empty match
 * here would quietly turn every body back into an outline.
 *
 * Left out on purpose: glyphs, arrows, carets and layout pictures (they change
 * shape, see above), stroke figures (`GitBranch`, `TreeView`), `Globe` and
 * `Info` (fill leaves a half-solid disc), and `Star`, whose solid form reads as
 * "already starred" on the GitHub star button.
 *
 * `SidebarSimple` covers BOTH panel toggles — the navigation sidebar's and the
 * dock's, which draws the same icon mirrored (DL-14.1's `mirrored` clause).
 */
const SOLID_ICONS: ReadonlySet<Icon> = new Set<Icon>([
  Article,
  ChatText,
  ClipboardText,
  File,
  FileCode,
  FileImage,
  FilePlus,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  FolderSimple,
  Gauge,
  Gear,
  GithubLogo,
  PaperPlaneTilt,
  Play,
  PushPin,
  PushPinSlash,
  Robot,
  SidebarSimple,
  Stop,
  TerminalWindow,
  Trash,
]);

/** The component type every surface passes in — one import, not the library's. */
export type DeckIconComponent = Icon;

/** Inline glyphs stay compact; standalone actions and navigation have their own roles. */
export type DeckIconSize = 13 | 14 | 15 | 16 | 18;

/** Compact inline glyphs in tab bars, tree rows and labelled controls. */
export const CHROME_ICON: DeckIconSize = 13;
/** Standalone secondary actions; compact inline row glyphs keep CHROME_ICON. */
export const ACTION_ICON: DeckIconSize = 16;
/** Main surface navigation in the sidebar tools and dock tabs. */
export const NAVIGATION_ICON: DeckIconSize = 15;
/** Compact actions inside a config row or a popover row. */
export const ROW_ICON: DeckIconSize = 14;
/** Compact feature marks such as the workspace identity beside its row text. */
export const FEATURE_ICON: DeckIconSize = 15;
/** Open Board rows, which sit one step larger than a settings row. */
export const BOARD_ICON: DeckIconSize = 15;
/** Menu and settings rows; deliberately smaller than standalone navigation. */
export const RAIL_ICON: DeckIconSize = 16;

/**
 * `.deck-icon` is the class the stylesheet targets, and it is emitted
 * unconditionally — the app's one icon rule (`display: block; flex: none`)
 * hangs off it, so an icon that lost its class would leave a descender-sized
 * gap inside every button in the app.
 *
 * The per-icon modifier beside it is derived from Phosphor's `displayName`
 * (`GearIcon` → `deck-icon--gear`) and exists so a test can name the icon it
 * expects. Nothing in CSS may depend on it: a minifier is entitled to drop a
 * `displayName`, and the layout rule must not be the thing that discovers it.
 */
function iconModifier(icon: Icon): string {
  const displayName = icon.displayName ?? "";
  const bare = displayName.endsWith("Icon") ? displayName.slice(0, -"Icon".length) : displayName;
  if (bare === "") {
    return "";
  }
  const slug = bare.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
  return ` deck-icon--${slug}`;
}

export interface DeckIconProps {
  /** A named import from `@phosphor-icons/react` — never a locally drawn SVG. */
  readonly icon: Icon;
  readonly size?: DeckIconSize;
  readonly class?: string;
  /** A surface-scoped solid treatment; omitted icons keep their shared weight. */
  readonly filled?: boolean;
  /**
   * Phosphor draws the one-sided marks facing left only. The dock's toggle
   * points at a panel on the right, so it flips the same icon rather than the
   * set gaining a second drawing of it.
   */
  readonly mirrored?: boolean;
}

export function DeckIcon({
  icon: Icon,
  size = 16,
  class: className,
  filled = false,
  mirrored = false,
}: DeckIconProps) {
  return (
    <Icon
      size={size}
      color="currentColor"
      weight={filled || SOLID_ICONS.has(Icon) ? "fill" : "bold"}
      mirrored={mirrored}
      aria-hidden="true"
      focusable="false"
      className={`deck-icon${iconModifier(Icon)}${className === undefined ? "" : ` ${className}`}`}
    />
  );
}
