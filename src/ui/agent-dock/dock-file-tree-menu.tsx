import { useState } from "preact/hooks";
import { createEntryRequest } from "../../chrome/events";
import type { FileSurfaceController } from "../../files/file-surface-controller";
import { surfaceFor } from "../../files/file-surface-store";
import { toggleShowHidden, toggleShowIgnored } from "../../files/tree-filter-toggles";
import { isContextMenuKey } from "../context-menu-key";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGap,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../controls/dropdown-menu";

/** Where the menu hangs, in the tree's own coordinates: at the pointer, or the corner for a key. */
interface MenuAnchor {
  readonly x: number;
  readonly y: number;
}

const KEY_ANCHOR: MenuAnchor = { x: 8, y: 8 };

/** A field keeps its own native menu (cut, copy, paste) and its own Menu key. */
function inField(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest("input, textarea") !== null;
}

/**
 * The tree's right-click menu. The Files view draws no root row (the mock has none), so the
 * actions that row carried and the band does not (New folder, Show hidden files, Show ignored
 * files, Collapse all) live here, reached by a right-click on the tree or its band, or the Menu
 * key. No control is added to the view.
 */
export function useTreeMenu(enabled: boolean) {
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
  return {
    anchor,
    close: () => setAnchor(null),
    triggerProps: {
      onContextMenu: (event: MouseEvent) => {
        if (!enabled || inField(event.target)) {
          return;
        }
        event.preventDefault();
        const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
        setAnchor({ x: event.clientX - box.left, y: event.clientY - box.top });
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (enabled && isContextMenuKey(event) && !inField(event.target)) {
          event.preventDefault();
          setAnchor(KEY_ANCHOR);
        }
      },
    },
  };
}

export interface DockFileTreeMenuProps {
  readonly controller: FileSurfaceController;
  readonly workspacePath: string;
  /** Whether the host can create entries; without it New folder is absent, not disabled. */
  readonly canCreate: boolean;
  readonly anchor: MenuAnchor | null;
  onClose(): void;
}

/** The menu itself; mount it inside the `relative` element that owns `useTreeMenu`'s props. */
export function DockFileTreeMenu({
  controller,
  workspacePath,
  canCreate,
  anchor,
  onClose,
}: DockFileTreeMenuProps) {
  const surface = surfaceFor(workspacePath);
  return (
    <DropdownMenu open={anchor !== null} onOpenChange={(open: boolean) => !open && onClose()}>
      <DropdownMenuTrigger
        nativeButton={false}
        render={
          <span
            aria-hidden="true"
            className="pointer-events-none absolute size-0"
            style={{ left: anchor?.x ?? 0, top: anchor?.y ?? 0 }}
          />
        }
      />
      <DropdownMenuContent className="min-w-44">
        {canCreate ? (
          <>
            <DropdownMenuItem
              onClick={() => {
                createEntryRequest.value = {
                  workspacePath,
                  parent: workspacePath,
                  kind: "directory",
                };
              }}
            >
              New folder
            </DropdownMenuItem>
            <DropdownMenuGap />
          </>
        ) : null}
        <DropdownMenuCheckboxItem
          checked={surface.showHidden}
          onCheckedChange={() => toggleShowHidden(controller, workspacePath)}
        >
          Show hidden files
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem
          checked={surface.showIgnored}
          onCheckedChange={() => toggleShowIgnored(controller, workspacePath)}
        >
          Show ignored files
        </DropdownMenuCheckboxItem>
        <DropdownMenuGap />
        <DropdownMenuItem onClick={() => controller.collapseAll(workspacePath)}>
          Collapse all
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
