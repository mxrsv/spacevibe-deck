import type { RefObject } from "preact";
import { useEffect } from "preact/hooks";

/**
 * Closes a chip menu on a press outside it. A press on the chip that opened it is the chip's to
 * answer, and a press inside a dropdown the menu opened (a row's `⋯`, portaled out of the menu)
 * still belongs to the menu.
 */
export function useMenuDismiss(
  root: RefObject<HTMLElement>,
  anchor: RefObject<HTMLElement>,
  onClose: () => void,
): void {
  useEffect(() => {
    const dismiss = (event: PointerEvent): void => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (root.current?.contains(target) || anchor.current?.contains(target)) return;
      if (target instanceof Element && target.closest('[data-slot="dropdown-menu-content"]')) {
        return;
      }
      onClose();
    };
    document.addEventListener("pointerdown", dismiss, true);
    return () => document.removeEventListener("pointerdown", dismiss, true);
  }, [root, anchor, onClose]);
}
