import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { repositoryScans } from "../repositories/repositories-store";
import { DeckIcon, GLYPH_INLINE } from "./controls/deck-icon";
import { crumbsForPath } from "./spaces/space-model";
import { stripModel } from "./tab-strip-chips";
import type { TabStripProps } from "./tab-strip";

/**
 * The flush stage's breadcrumb (MPR-4, DL-35.3): project, caret, branch of the space on the stage, or,
 * with no tab open, of the folder the launcher is aimed at. Plain text with its full name on hover:
 * nothing opens from a crumb, so none is a button. The space's own name lives in its tab and on the
 * rail, where it is renamed.
 */
export function StageCrumbs(props: TabStripProps) {
  const current = stripModel(props).spaces.find((space) => space.current);
  const place = current
    ? { project: current.groupLabel, branch: current.branch }
    : props.crumbPath
      ? crumbsForPath(props.crumbPath, repositoryScans.value)
      : null;
  if (place === null) return null;
  return (
    <div class="stage-crumbs" role="group" aria-label="Project and branch">
      <span class="stage-crumb" title={place.project}>
        {place.project}
      </span>
      {place.branch !== null && (
        <>
          <DeckIcon icon={ArrowRight01Icon} size={GLYPH_INLINE} class="stage-crumbs__sep" />
          <span class="stage-crumb" title={place.branch}>
            {place.branch}
          </span>
        </>
      )}
    </div>
  );
}
