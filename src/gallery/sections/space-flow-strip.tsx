import {
  needsTone,
  spaceCounts,
  spaceLabel,
  type Space,
} from "../../ui/spaces/space-model";
import { SpaceMini } from "../../ui/spaces/space-mini";
import { INITIAL_NAMES, SPACES, withCurrent } from "./space-names-data";
import { Mark } from "./space-grouping";
import "./space-flow.css";

/**
 * Fixture and drawings for the space-workflow before / after study
 * (registered 2026-10-03). The strip and shelf reuse the shipping `.space-*` /
 * `.mc-*` classes; grouping, the edge marker and the ⌘ numerals are the
 * candidates. `rail-overflow` is a worktree of spacevibe-deck here, so the
 * study can show a project cluster that spans two paths.
 */

/** deck ×3, then its worktree, then academy ×2 (the first failed). */
export const FLOW_SPACES: readonly Space[] = [
  SPACES[0],
  SPACES[1],
  SPACES[2],
  SPACES[4],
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
];

/** The sidebar's project cluster: a repo and its worktrees are one cluster. */
const CLUSTER: Readonly<Record<number, string>> = {
  1: "spacevibe-deck",
  2: "spacevibe-deck",
  3: "spacevibe-deck",
  5: "spacevibe-deck",
  4: "spacevibe-academy",
  6: "spacevibe-academy",
};

export type GroupBy = "path" | "cluster";
export type SpaceNameMap = Readonly<Record<number, string | null>>;

/** Names today: only what the user typed; the rest read `folder N`. */
export const NAMES_TODAY: SpaceNameMap = INITIAL_NAMES;
/** Proposed: a new space is named for its folder and agent when the user has not. */
export const NAMES_AUTO: SpaceNameMap = {
  ...INITIAL_NAMES,
  2: "deck · claude",
  6: "academy · codex",
};

function groupKey(space: Space, by: GroupBy): string {
  return by === "cluster" ? CLUSTER[space.key] : (space.path ?? "");
}

/** Consecutive spaces sharing a key — the strip's runs, by either key. */
function runsBy(spaces: readonly Space[], by: GroupBy): readonly (readonly Space[])[] {
  return spaces.reduce<readonly (readonly Space[])[]>((runs, space) => {
    const last = runs[runs.length - 1];
    return last !== undefined && groupKey(last[0], by) === groupKey(space, by)
      ? [...runs.slice(0, -1), [...last, space]]
      : [...runs, [space]];
  }, []);
}

function prepared(currentKey: number, names: SpaceNameMap): readonly Space[] {
  return withCurrent(FLOW_SPACES, currentKey).map((space) => ({
    ...space,
    name: names[space.key] ?? null,
  }));
}

export interface FlowStripProps {
  readonly currentKey: number;
  readonly group: GroupBy;
  /** Draw each group inside a capsule, outlined while it holds the current space. */
  readonly capsule?: boolean;
  readonly names?: SpaceNameMap;
  /** A hidden space needs you: mark the strip's scrolled-away edge. */
  readonly edge?: "failed" | "asked";
  /** ⌘ numerals under the marks: one per dot, or one per group. */
  readonly numerals?: "dots" | "groups";
  readonly narrow?: boolean;
}

function Numeral({ n }: { n: number | null }) {
  return <span class="sfl-n">{n}</span>;
}

/** DL-35.3's strip over the flow fixture, with the study's candidate parts. */
export function FlowStrip(props: FlowStripProps) {
  const spaces = prepared(props.currentKey, props.names ?? NAMES_TODAY);
  const current = spaces.find((space) => space.current) ?? spaces[0];
  let dot = 0;
  let groupNo = 0;
  return (
    <div
      class={`tabbar sfl-tabbar${props.narrow ? " sfl-tabbar--narrow" : ""}${props.numerals ? " sfl-tabbar--nums" : ""}`}
    >
      <div class="space-bar">
        <span class="space-bar__name">
          <span class="space-bar__label">{spaceLabel(current)}</span>
        </span>
        <div class="space-bar__marks" role="tablist" aria-label="Spaces">
          {runsBy(spaces, props.group).map((run) => {
            groupNo += 1;
            return (
              <span
                key={run[0].key}
                class={`space-bar__run${props.capsule ? " sfl-capsule" : ""}`}
                data-live={run.some((space) => space.current)}
              >
                {run.map((space, at) => {
                  dot += 1;
                  const n =
                    props.numerals === "dots" ? dot : props.numerals === "groups" && at === 0 ? groupNo : null;
                  return (
                    <span key={space.key} class="sfl-numwrap">
                      <Mark space={space} />
                      {props.numerals !== undefined && <Numeral n={n} />}
                    </span>
                  );
                })}
              </span>
            );
          })}
        </div>
      </div>
      {props.edge !== undefined && (
        <span class="sfl-edge" data-tone={props.edge} role="img" aria-label="A hidden space needs you" />
      )}
    </div>
  );
}

function Thumb({ space }: { space: Space }) {
  return (
    <div
      class="mc-space"
      role="button"
      tabIndex={0}
      aria-current={space.current ? "true" : undefined}
      aria-label={`${spaceLabel(space)} · ${spaceCounts(space)}`}
    >
      <SpaceMini panes={space.panes} class="mc-space__mini" />
      <span class="mc-space__label">
        <span class="sfl-thumb-name">{spaceLabel(space)}</span>
        {space.needsCount > 0 && (
          <span class="mc-space__needs" data-tone={needsTone(space) ?? undefined}>
            {space.needsCount}
          </span>
        )}
      </span>
    </div>
  );
}

/** Mission Control's shelf (DL-35.1) grouped by `group`. */
export function FlowShelf({ group, currentKey }: { group: GroupBy; currentKey: number }) {
  const spaces = prepared(currentKey, NAMES_TODAY);
  return (
    <div class="mc-shelf sfl-shelf" role="group" aria-label="Spaces">
      {runsBy(spaces, group).map((set) => (
        <div key={set[0].key} class="mc-shelf__set">
          <span class="mc-shelf__folder">{group === "cluster" ? CLUSTER[set[0].key] : set[0].folder}</span>
          <div class="mc-shelf__row">
            {set.map((space) => (
              <Thumb key={space.key} space={space} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
