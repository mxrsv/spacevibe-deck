import { useLayoutEffect, useRef } from "preact/hooks";
import { Button } from "../ui/controls/button";
import { Kbd } from "../ui/controls/kbd";
import type { RemovalConfirm } from "./bar-cleanup";
import "./command-bar-removal.css";

/** LW-6: the inline confirm that takes a worktree row's place. Enter confirms, Esc cancels. */
export function RowRemoveConfirm({
  name,
  confirm,
  detail,
  busy,
  onConfirm,
  onCancel,
}: {
  readonly name: string;
  readonly confirm: RemovalConfirm;
  /** What a strong confirm names (file count and/or unmerged), null for a simple one. */
  readonly detail: string | null;
  readonly busy: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}) {
  // The confirm takes the keyboard, so Enter is its button's press and Escape reaches the bar.
  const confirmButton = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    confirmButton.current?.focus();
  }, []);
  return (
    <div
      class="command-bar__confirm"
      role="group"
      aria-label={`Remove ${name}?`}
      data-severity={confirm.severity}
    >
      <span class="command-bar__confirm-text">
        <span class="command-bar__confirm-title">Remove {name}?</span>
        {confirm.severity === "strong" && detail !== null ? (
          <span class="command-bar__confirm-detail command-bar__meta">{detail}</span>
        ) : null}
      </span>
      <Button
        size="sm"
        variant={confirm.severity === "strong" ? "destructive" : "secondary"}
        disabled={busy}
        ref={confirmButton}
        onClick={onConfirm}
      >
        {confirm.severity === "strong" ? "Remove anyway" : "Remove"} <Kbd>↵</Kbd>
      </Button>
      <Button size="sm" variant="ghost" disabled={busy} onClick={onCancel}>
        Cancel <Kbd>Esc</Kbd>
      </Button>
    </div>
  );
}

/** LW-6: the bulk list, shown before anything runs. Nothing but the candidates is in it. */
export function BulkCleanupList({
  names,
  busy,
  onConfirm,
  onCancel,
}: {
  readonly names: readonly string[];
  readonly busy: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}) {
  const confirmButton = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    confirmButton.current?.focus();
  }, []);
  return (
    <div class="command-bar__bulk" role="group" aria-label="Clean up merged worktrees">
      <ul class="command-bar__bulk-list">
        {names.map((name) => (
          <li key={name} class="command-bar__meta">
            {name}
          </li>
        ))}
      </ul>
      <div class="command-bar__bulk-actions">
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          ref={confirmButton}
          onClick={onConfirm}
        >
          Remove {names.length} <Kbd>↵</Kbd>
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={onCancel}>
          Cancel <Kbd>Esc</Kbd>
        </Button>
      </div>
    </div>
  );
}
