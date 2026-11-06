import {
  Add01Icon,
  Delete02Icon,
  MoreHorizontalIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { Fragment, type RefObject } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { MENU_ROW_SIZE } from "../ui/blocks/recipe-classes";
import { Button } from "../ui/controls/button";
import { DeckIcon, GLYPH_INLINE, GLYPH_ROW } from "../ui/controls/deck-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../ui/controls/dropdown-menu";
import { MenuEntry, RailPopupGuard } from "../ui/project-rail/project-rail-menu-parts";
import { removalConfirm, type CleanupWorktree } from "./bar-cleanup";
import { WORKTREE_GLYPH } from "./bar-glyphs";
import { confirmDetail, removalBlockReason } from "./bar-worktree-removal";
import type { BarResultsRemoval } from "./command-bar-results";
import { RowRemoveConfirm } from "./command-bar-row-confirm";
import { WorktreeStatusMarks } from "./command-bar-status-marks";
import { useMenuDismiss } from "./use-menu-dismiss";
import "./command-bar.css";

/** One checkout of the current project's repository, as the menu lists it (LW-5). */
export interface CommandBarCheckout {
  readonly path: string;
  readonly label: string;
  /** The repository's main checkout: listed untagged, every other one is a `worktree`. */
  readonly isMain: boolean;
  /** The host's status for the row; absent shows no marks and offers no removal. */
  readonly worktree?: CleanupWorktree;
}

export interface CommandBarCheckoutMenuProps {
  readonly checkouts: readonly CommandBarCheckout[];
  /** The checkout the run lands in now. */
  readonly checkoutPath: string | null;
  readonly onPickCheckout: (path: string) => void;
  readonly onNewWorktree: () => void;
  /** Present while the destination is a new worktree: create it without launching. */
  readonly onCreateOnly?: () => void;
  /** LW-6: a linked worktree's removal, confirmed inline on its row. */
  readonly removal: BarResultsRemoval;
  /** Escape, or a press outside the menu and its anchor. */
  readonly onClose: () => void;
  /** The chip's branch zone: the menu opens under it, and a press on it is the zone's. */
  readonly anchorRef: RefObject<HTMLElement>;
}

// DL-20.9: a floating list's rows are the menu's row size.
const ROW_CLASS = `command-bar-menu__row ${MENU_ROW_SIZE}`;
const ACTION_CLASS = `command-bar-menu__action ${MENU_ROW_SIZE}`;
const FROZEN_REASON = "Check this worktree before removing it";

/** The rows ↑↓ walk: the checkouts, then the actions under the rule. */
const menuRows = (root: HTMLElement | null): HTMLElement[] =>
  root === null ? [] : [...root.querySelectorAll<HTMLElement>("[data-menu-row]")];

/**
 * LBX-16: the branch zone's menu. Every checkout of the project with its status, then
 * `New worktree…` and, while a new worktree is the destination, `Create only`. A linked
 * worktree's row carries one `⋯` (DL-21.11), shown on hover or focus, and a right-click on the
 * row opens the same menu; `⌫` on the row still starts the inline removal confirm (LW-6).
 */
export function CommandBarCheckoutMenu(props: CommandBarCheckoutMenuProps) {
  const { checkouts, removal, anchorRef, onClose } = props;
  const root = useRef<HTMLDivElement>(null);
  const [actionsFor, setActionsFor] = useState<string | null>(null);
  // The removal starts once its ⋯ menu has closed, so the confirm keeps the focus it takes.
  const removeWhenClosed = useRef<string | null>(null);

  // Under the zone that opened it, whatever the project name's width.
  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    if (root.current !== null && anchor !== null) {
      root.current.style.left = `${anchor.offsetLeft}px`;
    }
  }, [anchorRef]);

  // The current checkout takes the focus, so the arrows start from it. The checkouts are read when
  // the menu opens, so until they arrive the focus waits on the first action.
  const placed = useRef(false);
  useLayoutEffect(() => {
    if (placed.current) return;
    const rows = menuRows(root.current);
    const checkoutRows = rows.filter((row) => row.hasAttribute("data-checkout"));
    if (checkoutRows.length > 0) placed.current = true;
    const current = checkoutRows.find((row) => row.getAttribute("aria-current") === "true");
    (current ?? checkoutRows[0] ?? rows[0])?.focus();
  }, [checkouts.length]);

  // A removal that ends (done, cancelled) took its row's focus with it: hand it to the first row.
  const confirming = removal.state.confirming;
  useEffect(() => {
    if (confirming === null && !root.current?.contains(document.activeElement)) {
      menuRows(root.current)[0]?.focus();
    }
  }, [confirming]);

  useMenuDismiss(root, anchorRef, onClose);

  function onKeyDown(event: KeyboardEvent): void {
    if (event.isComposing) return;
    if (removal.state.confirming !== null) {
      // The confirm is open: Enter is its button's press, Escape cancels it and nothing else.
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        removal.state.cancel();
      }
      return;
    }
    const target = event.target as Element;
    const checkout = target.closest<HTMLElement>("[data-checkout]");
    if (checkout !== null && (event.key === "Backspace" || event.key === "Delete")) {
      event.preventDefault();
      event.stopPropagation();
      removal.state.start(checkout.dataset.checkout ?? "");
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const rows = menuRows(root.current);
      if (rows.length === 0) return;
      event.preventDefault();
      event.stopPropagation();
      const at = rows.indexOf(target as HTMLElement);
      const step = event.key === "ArrowDown" ? 1 : -1;
      rows[(at + step + rows.length) % rows.length]?.focus();
      return;
    }
    if (event.key === "Escape") {
      // The bar's own Escape must not also answer it.
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }
  }

  return (
    <div
      class="command-bar-menu command-bar-menu--checkout"
      ref={root}
      role="menu"
      aria-label="Checkouts"
      onKeyDown={onKeyDown}
    >
      {/* A long list scrolls inside itself; the actions under the rule stay put. */}
      <div class="command-bar-menu__list">
        {checkouts.map((checkout) => {
          const target = checkout.worktree;
          const confirm = target === undefined ? null : removalConfirm(target);
          if (confirm !== null && target !== undefined && confirming === checkout.path) {
            return (
              <RowRemoveConfirm
                key={checkout.path}
                name={checkout.label}
                confirm={confirm}
                detail={confirmDetail(target, removal.defaultBranch)}
                busy={removal.state.busy === checkout.path}
                onConfirm={removal.state.confirm}
                onCancel={removal.state.cancel}
              />
            );
          }
          const message = removal.state.messages[checkout.path];
          const block =
            target === undefined
              ? null
              : (removalBlockReason(target, removal.activePath) ??
                (removal.state.frozen.has(checkout.path) ? FROZEN_REASON : null));
          const removable = target !== undefined && !checkout.isMain;
          return (
            <Fragment key={checkout.path}>
              <div class="command-bar-menu__item">
                <Button
                  variant="ghost"
                  size="sm"
                  role="menuitem"
                  className={ROW_CLASS}
                  data-menu-row=""
                  aria-current={checkout.path === props.checkoutPath ? "true" : undefined}
                  data-checkout={target === undefined ? undefined : checkout.path}
                  data-removable={target === undefined ? undefined : block === null ? "" : "no"}
                  title={block ?? undefined}
                  onClick={() => props.onPickCheckout(checkout.path)}
                  onContextMenu={(event: MouseEvent) => {
                    // DL-21.11: a right-click opens the row's ⋯ menu, after focusing the row.
                    if (!removable) return;
                    event.preventDefault();
                    (event.currentTarget as HTMLElement).focus();
                    setActionsFor(checkout.path);
                  }}
                >
                  <DeckIcon icon={WORKTREE_GLYPH} size={GLYPH_ROW} />
                  <span class="command-bar-menu__name">{checkout.label}</span>
                  {target === undefined ? null : (
                    <WorktreeStatusMarks status={target} defaultBranch={removal.defaultBranch} />
                  )}
                  {checkout.path === props.checkoutPath ? (
                    <DeckIcon icon={Tick02Icon} size={GLYPH_ROW} class="command-bar-menu__end" />
                  ) : checkout.isMain ? null : (
                    <span class="command-bar-menu__end command-bar__meta">worktree</span>
                  )}
                </Button>
                {removable ? (
                  <span
                    class="command-bar-menu__more"
                    data-open={actionsFor === checkout.path ? "" : undefined}
                  >
                    <DropdownMenu
                      open={actionsFor === checkout.path}
                      onOpenChange={(open: boolean) => setActionsFor(open ? checkout.path : null)}
                      onOpenChangeComplete={(open: boolean) => {
                        if (open || removeWhenClosed.current !== checkout.path) return;
                        removeWhenClosed.current = null;
                        removal.state.start(checkout.path);
                      }}
                    >
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`More actions for ${checkout.label}`}
                          />
                        }
                      >
                        <DeckIcon icon={MoreHorizontalIcon} size={GLYPH_INLINE} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <RailPopupGuard />
                        <MenuEntry
                          icon={Delete02Icon}
                          disabled={block !== null}
                          onClick={() => {
                            removeWhenClosed.current = checkout.path;
                          }}
                        >
                          Remove worktree…
                        </MenuEntry>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </span>
                ) : null}
              </div>
              {message === undefined ? null : (
                <p class="command-bar__row-note command-bar__meta" role="status">
                  {message}
                </p>
              )}
            </Fragment>
          );
        })}
      </div>
      <div class="command-bar-menu__rule" role="separator" />
      <Button
        variant="ghost"
        size="sm"
        role="menuitem"
        className={ACTION_CLASS}
        data-menu-row=""
        onClick={props.onNewWorktree}
      >
        <DeckIcon icon={WORKTREE_GLYPH} size={GLYPH_ROW} />
        New worktree…
      </Button>
      {props.onCreateOnly === undefined ? null : (
        <Button
          variant="ghost"
          size="sm"
          role="menuitem"
          className={ACTION_CLASS}
          data-menu-row=""
          onClick={props.onCreateOnly}
        >
          <DeckIcon icon={Add01Icon} size={GLYPH_ROW} />
          Create only
        </Button>
      )}
    </div>
  );
}
