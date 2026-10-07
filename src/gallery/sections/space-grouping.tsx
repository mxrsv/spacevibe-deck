import {
  needsTone,
  runsByGroup,
  spaceCounts,
  spaceLabel,
  type Space,
} from "../../ui/spaces/space-model";
import { SectionHead, Specimen, StateLabel } from "../specimen";
import { INITIAL_NAMES, SPACES, withCurrent } from "./space-names-data";
import "./space-grouping.css";

/**
 * Space-grouping study, registered 2026-10-03. DL-35.3 tells one folder's
 * spaces from the next by a 10px gap alone, and names only the current space,
 * so in a strip of dots nothing says which dot belongs to which folder. Three
 * strips over one fixture: today's, a folder tag per group (A), and a capsule
 * per group (B). Static — nothing here reaches a tab. Marks use the shipping
 * `.space-mark` classes; only the grouping around them differs.
 */

type Variant = "today" | "A" | "B";

const VARIANTS: readonly { variant: Variant; name: string; note: string }[] = [
  {
    variant: "today",
    name: "Today — DL-35.3",
    note: "One name for the current space, a 10px gap between folders. The control.",
  },
  {
    variant: "A",
    name: "A — folder tag per group",
    note: "Every group opens with its folder name; the current group's tag is bright and carries the space's name. Costs width: many folders scroll sooner.",
  },
  {
    variant: "B",
    name: "B — capsule per group",
    note: "Today's single name, but each folder's dots sit tight inside one capsule, and the current group's capsule is outlined. No extra text; groups read by shape.",
  },
];

/** Two deck spaces named, a third unnamed, academy twice (one failed), one worktree. */
const FIXTURE: readonly Space[] = [
  SPACES[0],
  SPACES[1],
  SPACES[2],
  { ...SPACES[3], index: 1 },
  {
    ...SPACES[3],
    key: 6,
    tabIndex: 5,
    index: 2,
    needsCount: 0,
    failedCount: 0,
    panes: SPACES[1].panes,
    agentCount: SPACES[1].agentCount,
  },
  SPACES[4],
];

const CURRENT_KEYS = [1, 2, 4, 6, 5];

function named(space: Space): Space {
  return { ...space, name: INITIAL_NAMES[space.key] ?? null };
}

export function Mark({ space }: { space: Space }) {
  return (
    <button
      type="button"
      role="tab"
      class="space-mark"
      aria-selected={space.current}
      aria-label={`${spaceLabel(space)} · ${spaceCounts(space)}`}
      data-needs={needsTone(space) ?? undefined}
    >
      <span class="space-mark__pill" aria-hidden="true" />
    </button>
  );
}

/** A's tag: the folder, and for the current group the name the user gave. */
function tagText(run: readonly Space[]): string {
  const current = run.find((space) => space.current);
  if (current === undefined) return run[0].folder;
  return current.name === null ? spaceLabel(current) : `${current.folder} · ${current.name}`;
}

function Strip({ variant, currentKey }: { variant: Variant; currentKey: number }) {
  const spaces = withCurrent(FIXTURE, currentKey).map(named);
  const current = spaces.find((space) => space.current) ?? spaces[0];
  return (
    <div class={`tabbar spg-tabbar spg-tabbar--${variant}`}>
      <div class="space-bar">
        {variant !== "A" && (
          <span class="space-bar__name">
            <span class="space-bar__label">{spaceLabel(current)}</span>
          </span>
        )}
        <div class="space-bar__marks" role="tablist" aria-label="Spaces">
          {runsByGroup(spaces).map((run) => {
            const live = run.some((space) => space.current);
            return (
              <span key={run[0].key} class="space-bar__run spg-run" data-live={live}>
                {variant === "A" && (
                  <span class="spg-tag" data-live={live}>
                    {tagText(run)}
                  </span>
                )}
                {run.map((space) => (
                  <Mark key={space.key} space={space} />
                ))}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SpaceGroupingSection() {
  return (
    <div class="spg">
      <SectionHead
        title="Space grouping"
        blurb="Which dot belongs to which folder? Six spaces: spacevibe-deck ×3 (two named), spacevibe-academy ×2 (one failed), one worktree. Each row below makes a different space current, so you see how the strip reads from every position."
      />
      {VARIANTS.map(({ variant, name, note }) => (
        <Specimen key={variant} name={name} note={note}>
          <div class="spg-candidate">
            <StateLabel>current space moves along the strip</StateLabel>
            <div class="spg-strips">
              {CURRENT_KEYS.map((key) => (
                <Strip key={key} variant={variant} currentKey={key} />
              ))}
            </div>
            <StateLabel>narrow window · 360px, the row scrolls</StateLabel>
            <div class="spg-narrow">
              <Strip variant={variant} currentKey={4} />
            </div>
          </div>
        </Specimen>
      ))}
    </div>
  );
}
