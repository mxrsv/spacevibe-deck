import { render } from "preact";
import type { AskOptions } from "../host/dialog-host";
import { Modal } from "./modal";

/**
 * The confirmation dialog behind `ask()` — drawn by Deck through the DL §29
 * shell instead of the OS message box. The native box intermittently painted
 * its frame with the text missing, and never matched the chrome anyway.
 *
 * Self-mounting so every caller of `ask()` (close/quit guards, Reset, theme)
 * keeps its promise-returning call: the layer is a fixed `<body>` child, not a
 * child of `.window`, because that is a grid and an in-flow child would add a
 * row. One request shows at a time; the rest wait in arrival order, the way
 * native sheets queued on a window. The promise only ever resolves — callers
 * already read a rejection as "no", and there is nothing here that can fail.
 */

interface ConfirmRequest {
  readonly id: number;
  readonly text: string;
  readonly options: AskOptions;
  readonly resolve: (accepted: boolean) => void;
}

let pending: readonly ConfirmRequest[] = [];
let nextId = 0;
let layer: HTMLElement | null = null;

/** Shows a confirmation; true when the user accepted. */
export function confirm(text: string, options: AskOptions = {}): Promise<boolean> {
  return new Promise((resolve) => {
    pending = [...pending, { id: nextId++, text, options, resolve }];
    if (pending.length === 1) {
      showHead();
    }
  });
}

function answer(accepted: boolean): void {
  const [head, ...rest] = pending;
  pending = rest;
  head?.resolve(accepted);
  showHead();
}

function showHead(): void {
  const head = pending[0];
  if (head === undefined) {
    if (layer !== null) {
      // Unmounting runs `Modal`'s cleanup, which hands focus back to the pane.
      render(null, layer);
      layer.remove();
      layer = null;
    }
    return;
  }
  if (layer === null) {
    layer = document.createElement("div");
    layer.className = "confirm-layer";
    document.body.append(layer);
  }
  // Keyed per request so `Modal` remounts and grabs focus for each one.
  render(<ConfirmDialog key={head.id} request={head} />, layer);
}

interface ConfirmDialogProps {
  readonly request: ConfirmRequest;
}

function ConfirmDialog({ request }: ConfirmDialogProps) {
  const { text, options } = request;
  const title = options.title ?? text;
  return (
    <Modal
      panelClass="confirm-dialog"
      label={title}
      onDismiss={() => answer(false)}
      // Enter confirms, as the native box's default button did.
      initialFocus=".is-primary"
    >
      <h1 class="confirm-dialog__title">{title}</h1>
      {options.title !== undefined && <p class="confirm-dialog__message">{text}</p>}
      <div class="confirm-dialog__actions">
        <button type="button" onClick={() => answer(false)}>
          {options.cancelLabel ?? "Cancel"}
        </button>
        <button type="button" class="is-primary" onClick={() => answer(true)}>
          {options.okLabel ?? "OK"}
        </button>
      </div>
    </Modal>
  );
}
