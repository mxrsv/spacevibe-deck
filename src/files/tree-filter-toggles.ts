import type { FileSurfaceController } from "./file-surface-controller";
import { setShowHidden, setShowIgnored, surfaceFor } from "./file-surface-store";

/**
 * Flip "Show hidden files" for `root`'s tree. The filter shapes the watch scope, and only the
 * controller may restate that scope, so the flip is followed by the refresh that does.
 */
export function toggleShowHidden(controller: FileSurfaceController, root: string): void {
  setShowHidden(root, !surfaceFor(root).showHidden);
  controller.refreshTree(root);
}

/** Flip "Show ignored files" for `root`'s tree; the ignore filter shapes the watch scope too. */
export function toggleShowIgnored(controller: FileSurfaceController, root: string): void {
  setShowIgnored(root, !surfaceFor(root).showIgnored);
  controller.refreshTree(root);
}
