/**
 * The browser surface's chrome: address bar, navigation, Inspect, and the
 * hole the host's native view is positioned over. Mounted by
 * `BrowserSurface` while the browser tab holds the stage (DL-18.8).
 *
 * `.browser-panel__view` is that hole — an empty element that never paints
 * anything. It exists to be measured: the web content is a `WebContentsView`
 * stacked on the window by the host, which has no way to know where this
 * surface ended up. Every path that can move or resize it therefore ends in
 * `report()`.
 *
 * Styling follows the document surface it shares the stage with (DL §18.7's
 * focal stage, spec §4.2's cover-don't-unmount rule). The bar is the mock's (MPR-4): a 36 bar of
 * ghost icon buttons around the shared 28 address field, which leads with a globe, and a fail
 * line under it for an address Deck cannot open or a page that would not load.
 */

/** What `submitUrl` says when the host refuses the typed text. The fail line shows it as an error. */
const ADDRESS_NOTICE = "That is not an address Deck can open.";
import {
  AlertCircleIcon,
  ArrowRight02Icon,
  Cancel01Icon,
  CursorPointer01Icon,
  GlobalIcon,
  Refresh01Icon,
} from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { Button } from "../ui/controls/button";
import { DeckIcon, GLYPH_FEATURE, GLYPH_INLINE } from "../ui/controls/deck-icon";
import { Input } from "../ui/controls/input";
import { shortcutLabel } from "../lib/shortcut-label";
import { getDesktopEnvironment } from "../lib/platform";
import { defaultBrowserClient, type BrowserClient } from "./browser-client";
import { browserNotice, browserState } from "./browser-store";
import { BACK_GLYPH } from "../ui/blocks/back-glyph";

interface BrowserPanelProps {
  /** Closes the browser TAB — the chip leaves the strip, the page is kept. */
  readonly onClose: () => void;
  /** Hidden while a DOM overlay covers the stage; see `App`. */
  readonly hidden: boolean;
  readonly client?: BrowserClient;
}

export function BrowserPanel({
  onClose,
  hidden,
  client = defaultBrowserClient,
}: BrowserPanelProps) {
  const viewRef = useRef<HTMLDivElement>(null);
  /**
   * Every host call here can legitimately reject — the panel may have closed,
   * or the window may be mid-teardown, and `labelOf` throws for a window the
   * host no longer knows. These are buttons, so the failure is visible as
   * "nothing happened"; what must not happen is an unhandled rejection from a
   * click.
   */
  const fire = (call: Promise<unknown>): void => {
    void call.catch((error: unknown) => {
      console.warn("Deck: the browser panel refused a command:", error);
    });
  };
  const state = browserState.value;
  const notice = browserNotice.value;
  const [draft, setDraft] = useState<string | null>(null);
  // The address notice marks the field as refused; a grab summary does not.
  const invalid = notice === ADDRESS_NOTICE;

  /** Hand the host the rectangle this column occupies right now. */
  const report = useCallback(() => {
    const element = viewRef.current;
    if (element === null) {
      return;
    }
    const rect = element.getBoundingClientRect();
    void client
      .setBounds({
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height,
      })
      .catch(() => {
        // The panel may have closed between the measurement and the call.
      });
  }, [client]);

  useLayoutEffect(() => {
    report();
  }, [report, hidden]);

  useEffect(() => {
    const element = viewRef.current;
    if (element === null) {
      return;
    }
    // The element's own size covers the common cases; `window.resize` covers
    // the ones that move it without resizing it — a maximise, a display change,
    // the status bar appearing.
    const observer = new ResizeObserver(() => report());
    observer.observe(element);
    window.addEventListener("resize", report);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", report);
    };
  }, [report]);

  useEffect(() => {
    // `fire` is intentionally absent from the deps: it is rebuilt on every
    // render and holds no state, so depending on it would re-run this effect
    // for no reason.
    fire(client.setVisible(!hidden));
  }, [client, hidden]);

  const submitUrl = (event: Event): void => {
    event.preventDefault();
    const value = draft ?? state.url;
    fire(
      client.navigate(value).then((loaded) => {
        if (loaded === null) {
          // The typed text is kept: the address bar is the only place the user
          // can fix it, and clearing it back to the loaded URL would make them
          // retype the part that was right.
          browserNotice.value = ADDRESS_NOTICE;
          return;
        }
        browserNotice.value = null;
        setDraft(null);
      }),
    );
  };

  const inspectChord = shortcutLabel("toggle-browser");
  // react-grab's own copy gesture, which Deck does not own and cannot rebind —
  // but it is still a chord, and DL-17.7 keeps chord spelling out of literals
  // because ⌘ is not a key a Windows user has.
  const copyChord = getDesktopEnvironment().platform === "macos" ? "⌘C" : "Ctrl+C";

  return (
    <aside
      class="browser-panel"
      aria-label="Browser (Electron only)"
      title="Browser — Electron only, not available on Tauri"
    >
      <div class="browser-panel__bar">
        <Button
          variant="ghost"
          size="icon"
          disabled={!state.canGoBack}
          title="Back"
          aria-label="Go back"
          onClick={() => fire(client.back())}
        >
          <DeckIcon icon={BACK_GLYPH} size={GLYPH_FEATURE} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          disabled={!state.canGoForward}
          title="Forward"
          aria-label="Go forward"
          onClick={() => fire(client.forward())}
        >
          <DeckIcon icon={ArrowRight02Icon} size={GLYPH_FEATURE} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title="Reload"
          aria-label="Reload the page"
          onClick={() => fire(client.reload())}
        >
          <DeckIcon icon={Refresh01Icon} size={GLYPH_FEATURE} />
        </Button>
        <form class="browser-panel__form" onSubmit={submitUrl}>
          <DeckIcon icon={GlobalIcon} size={GLYPH_FEATURE} class="browser-panel__globe" />
          <Input
            size={28}
            className="browser-panel__url"
            type="text"
            spellcheck={false}
            autocomplete="off"
            autocorrect="off"
            placeholder="localhost:5173"
            aria-label="Address"
            aria-invalid={invalid}
            value={draft ?? state.url}
            onInput={(event: Event) => setDraft((event.currentTarget as HTMLInputElement).value)}
            onFocus={(event: Event) => (event.currentTarget as HTMLInputElement).select()}
            onKeyDown={(event: KeyboardEvent) => {
              if (event.key === "Escape") {
                setDraft(null);
                (event.currentTarget as HTMLInputElement).blur();
              }
            }}
          />
        </form>
        {/* DL-21.8: no painted active state on the Inspect toggle — the
            crosshair following the pointer is the readout, and `aria-pressed`
            is what still says it out loud. */}
        <Button
          variant="ghost"
          size="icon"
          title={`Inspect element — hover, then ${copyChord} (${inspectChord} toggles the panel)`}
          aria-label="Inspect element"
          aria-pressed={state.inspect}
          onClick={() => fire(client.setInspect(!state.inspect))}
        >
          <DeckIcon icon={CursorPointer01Icon} size={GLYPH_FEATURE} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title="Close the browser tab"
          aria-label="Close the browser tab"
          onClick={onClose}
        >
          <DeckIcon icon={Cancel01Icon} size={GLYPH_FEATURE} />
        </Button>
      </div>
      {state.error !== null || invalid ? (
        <p class="browser-panel__note browser-panel__note--error" role="status">
          <DeckIcon icon={AlertCircleIcon} size={GLYPH_INLINE} />
          <span class="browser-panel__note-text">{state.error ?? notice}</span>
        </p>
      ) : notice !== null ? (
        <p class="browser-panel__note" role="status">
          {notice}
        </p>
      ) : null}
      {/* Measured, never painted — the host's native view covers it. */}
      <div class="browser-panel__view" ref={viewRef} />
    </aside>
  );
}
