import { createPortal } from "preact/compat";
import { useSignal } from "@preact/signals";
import { useEffect, useLayoutEffect, useRef } from "preact/hooks";
import { SAMPLE_FILES } from "./theme-io";

interface Spot {
  readonly top: number;
  readonly right: number;
}

/** "Import theme…" opens a small popover of simulated files, portalled into the frame like MenuValue. */
export function ThemeImportMenu() {
  const spot = useSignal<Spot | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const frame = (): HTMLElement | null =>
    trigger.current?.closest<HTMLElement>(".srd-frame") ?? null;
  const isOpen = spot.value !== null;

  const close = (refocus: boolean): void => {
    spot.value = null;
    if (refocus) trigger.current?.focus();
  };
  const open = (): void => {
    const host = frame();
    if (trigger.current === null || host === null) return;
    const pill = trigger.current.getBoundingClientRect();
    const box = host.getBoundingClientRect();
    spot.value = { top: pill.bottom - box.top + 4, right: box.right - pill.right };
  };

  /* oxlint-disable react-hooks/exhaustive-deps -- keyed on open/closed only; helpers read refs */
  useLayoutEffect(() => {
    if (isOpen) list.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
  }, [isOpen]);
  useEffect(() => {
    if (!isOpen) return;
    const host = frame();
    const onPointer = (event: PointerEvent): void => {
      const t = event.target as Node;
      if (!list.current?.contains(t) && !trigger.current?.contains(t)) close(false);
    };
    const away = (): void => close(false);
    document.addEventListener("pointerdown", onPointer, true);
    host?.addEventListener("scroll", away, true);
    window.addEventListener("resize", away);
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      host?.removeEventListener("scroll", away, true);
      window.removeEventListener("resize", away);
    };
  }, [isOpen]);
  /* oxlint-enable react-hooks/exhaustive-deps */

  const onKey = (event: KeyboardEvent): void => {
    const items = [...(list.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const go = (n: number): void => {
      event.preventDefault();
      items[(n + items.length) % items.length]?.focus();
    };
    if (event.key === "ArrowDown") go(at + 1);
    else if (event.key === "ArrowUp") go(at - 1);
    else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (event.key === "Tab") close(false);
  };

  const host = isOpen ? frame() : null;
  return (
    <>
      <button
        ref={trigger}
        type="button"
        class="cfg-btn"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title="Choose a theme file (.json, up to 256 KB)"
        onClick={() => (isOpen ? close(true) : open())}
      >
        Import theme…
      </button>
      {spot.value !== null &&
        host !== null &&
        createPortal(
          <div
            ref={list}
            role="menu"
            aria-label="Sample theme files"
            class="toolbar-menu srd-menu stm-appearance-files"
            style={{ top: spot.value.top, right: spot.value.right }}
            onKeyDown={onKey}
          >
            {SAMPLE_FILES.map((file) => (
              <button
                key={file.name}
                type="button"
                role="menuitem"
                title={file.hint}
                class="toolbar-menu__row srd-menu__row"
                onClick={() => {
                  close(true);
                  file.run();
                }}
              >
                {file.name}
              </button>
            ))}
          </div>,
          host,
        )}
    </>
  );
}
