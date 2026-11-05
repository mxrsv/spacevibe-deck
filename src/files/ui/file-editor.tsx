// oxlint-disable react-hooks/exhaustive-deps -- both effects below narrow their
// deps on purpose and each says why at its own call site; oxlint 1.78 ignores
// per-line disables for this rule, so the scope is this one file, this one rule.
/**
 * The editor surface (plan T33).
 *
 * Monaco is mounted IMPERATIVELY into a DOM node — the same shape as `Pane`
 * wrapping xterm, so the pattern already exists in this codebase and the
 * component owns a lifecycle rather than a render tree.
 *
 * ONE editor instance, whichever file is showing. Switching tabs swaps the
 * model and restores that file's saved view state, which is what makes "reload
 * silently, keep scroll and cursor" (spec §5) possible at all: a reload is a
 * model-value swap between a `saveViewState` and a `restoreViewState`.
 */
import { useEffect, useRef } from "preact/hooks";
import { useSignal, useSignalEffect } from "@preact/signals";
import { baseName } from "../../lib/path-name";
import { settings } from "../../settings/settings-store";
import { monoFontFallback } from "../../settings/mono-font-fallback";
import { textFontSize } from "../../settings/gui-zoom";
import {
  applyMonacoTheme,
  DECK_THEME_ID,
  languageForPath,
  loadMonaco,
  type MonacoApi,
} from "../editor-host";
import { editorWordWrap } from "../editor-word-wrap";
import { activeFileTab, clearReveal, documentFor, pendingReveal } from "../file-surface-store";
import { editorSettings, type FileSurfaceController } from "../file-surface-controller";
import { ExternalChangeBar } from "./external-change-bar";

export interface FileEditorProps {
  readonly path: string;
  readonly controller: FileSurfaceController;
}

/** The bits of Monaco this component holds on to. Kept in one ref so the
 * teardown cannot forget half of them. */
interface EditorHandle {
  readonly monaco: MonacoApi;
  readonly editor: ReturnType<MonacoApi["editor"]["create"]>;
  readonly models: Map<string, ReturnType<MonacoApi["editor"]["createModel"]>>;
  readonly viewStates: Map<string, unknown>;
  /** Path whose content the editor is currently reflecting. */
  current: string | null;
  /** True while the component is writing the model, so the change listener
   * does not report Deck's own reload as a user edit. */
  applying: boolean;
  /** Paths whose document has not been read yet: their next fill is the first
   * real content, so it must not leave anything on the undo stack. */
  readonly unread: Set<string>;
}

export function FileEditor(props: FileEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<EditorHandle | null>(null);
  /**
   * Bumped once Monaco has landed.
   *
   * Load-bearing, not bookkeeping: Monaco arrives through a dynamic import, so
   * the model effect below runs FIRST — with a null handle — and returns
   * early. Without a dep that changes when the handle appears, nothing re-runs
   * it, and the very first file opened gets an editor with no model attached
   * and no `readOnly` applied. Caught by `file-editor.test.tsx`'s read-only
   * case, which is exactly the shape a manual pass would have found late.
   */
  const ready = useSignal(0);
  const document = documentFor(props.path);
  /**
   * Read during render on purpose: that is what subscribes this component to
   * the signal, so a request arriving for a file that is ALREADY on the stage
   * re-runs the model effect below. Nothing else about that file changes when
   * a second path in it is clicked, so without this dep the reveal would only
   * ever work on a cold open.
   */
  const reveal = pendingReveal.value;
  /**
   * Whether the render below actually places `.fileview__editor` in the DOM.
   * The mount effect keys on this, not `[]`: on a cold open (session restore)
   * the document is not in the store yet, the component renders null, and an
   * effect that ran once against a null host would never try again — the
   * editor stayed blank for good (measured 2026-08-19 over CDP).
   */
  const editorHostPresent = document !== undefined && document.refusal === null;

  // Mount while the host div exists. Monaco arrives through a dynamic import,
  // so this effect can resolve after the component has already unmounted —
  // hence `cancelled`. Flipping to a refusal unmounts the host, and the
  // cleanup below disposes the editor with it.
  //
  // The narrow dep list is deliberate, so the rule is silenced HERE rather than
  // relaxed repo-wide: `ready` is a signal this effect WRITES (`ready.value += 1`),
  // so listing it would re-run the effect that set it and re-create Monaco on
  // every mount, forever; and `props.controller` is a stable per-surface object
  // whose identity must not tear down and re-create the editor.
  useEffect(() => {
    const host = hostRef.current;
    if (host === null) {
      return;
    }
    let cancelled = false;
    void loadMonaco()
      .then((monaco) => {
        if (cancelled || hostRef.current === null) {
          return;
        }
        applyMonacoTheme(monaco, settings.value);
        const editor = monaco.editor.create(host, {
          theme: DECK_THEME_ID,
          automaticLayout: true,
          minimap: { enabled: false },
          // DL-1.3 forbids shadows; Monaco draws one under its scroll edge.
          scrollbar: { useShadows: false },
          renderLineHighlight: "line",
          fontFamily: `${settings.value.fontFamily}, ${monoFontFallback()}`,
          fontSize: textFontSize(settings.value),
          tabSize: 2,
          wordWrap: editorWordWrap.peek() ? "on" : "off",
          // The file's own ending is restored on save (`applyEol`); the editor
          // works in LF throughout so nothing rewrites endings silently.
          value: "",
        });
        const handle: EditorHandle = {
          monaco,
          editor,
          models: new Map(),
          viewStates: new Map(),
          current: null,
          applying: false,
          unread: new Set(),
        };
        handleRef.current = handle;
        editor.onDidChangeModelContent(() => {
          if (handle.applying || handle.current === null) {
            return;
          }
          props.controller.setText(handle.current, editor.getValue());
        });
        editor.onDidChangeCursorPosition((event) => {
          if (handle.current !== null) {
            props.controller.setCursor(
              handle.current,
              event.position.lineNumber,
              event.position.column,
            );
          }
        });
        props.controller.setEditorFocus(() => editor.focus());
        // The Edit menu's Select All / Undo / Redo land here rather than in a
        // native Cocoa role: a role runs a document-level Chromium command,
        // and Monaco's EditContext caret is invisible to those (see
        // `SurfaceEditCommand`). Whether the caret is HERE is the whole
        // routing rule — false means it is in a terminal, a settings field or
        // the tree, and `runEditCommand` (tab-manager.ts) falls back to the
        // browser's own command, which is exactly what the role used to do.
        //
        // Asked of `document.activeElement`, NOT of `editor.hasTextFocus()`:
        // Monaco's focus tracker is debounced by a 0ms timeout, so for one
        // macrotask after focus leaves for a settings field it still answers
        // true — measured 2026-08-19 as the editor swallowing that field's
        // ⌘A. Containment is synchronous truth. The EditContext node sits
        // inside the editor's overflow-guard container, so it counts.
        props.controller.setEditorEdit((command) => {
          const root = editor.getDomNode();
          // `globalThis.document`: this component's own `document` const is
          // the FILE document (`documentFor`), which shadows the DOM's.
          if (root === null || !root.contains(globalThis.document.activeElement)) {
            return false;
          }
          if (command === "select-all") {
            const model = editor.getModel();
            if (model === null) {
              return false;
            }
            // `setSelection` rather than triggering `editor.action.selectAll`:
            // that command resolves through Monaco's command service and the
            // focused-editor lookup, and this already knows both answers.
            editor.setSelection(model.getFullModelRange());
            return true;
          }
          editor.trigger("deck-menu", command, null);
          return true;
        });
        if (activeFileTab.value === props.path) editor.focus();
        // Re-runs the model effect now that there is something to attach to.
        ready.value += 1;
      })
      .catch((error: unknown) => {
        // The packaged Monaco smoke's failure mode, surfaced rather than swallowed: a chunk that
        // 404s under `file://` would otherwise be a blank rectangle.
        console.error("Deck: the editor could not be loaded", error);
      });
    return () => {
      cancelled = true;
      props.controller.setEditorFocus(null);
      props.controller.setEditorEdit(null);
      const handle = handleRef.current;
      handleRef.current = null;
      if (handle !== null) {
        handle.editor.dispose();
        for (const model of handle.models.values()) {
          model.dispose();
        }
      }
    };
  }, [editorHostPresent]);

  // Swap the model when the path changes, and re-apply the content whenever the
  // document's baseline moves — a reload, or the first read landing.
  //
  // Silenced HERE, not repo-wide: the effect reads only `document.text` and
  // `document.file`, and both are listed. Depending on `document` itself would
  // re-swap the model on every identity change of an unchanged document.
  useEffect(() => {
    const handle = handleRef.current;
    if (handle === null || document === undefined) {
      return;
    }
    const { monaco, editor } = handle;
    if (handle.current !== null && handle.current !== props.path) {
      handle.viewStates.set(handle.current, editor.saveViewState());
    }
    let model = handle.models.get(props.path);
    if (model === undefined) {
      model = monaco.editor.createModel(document.text, languageForPath(props.path) ?? undefined);
      handle.models.set(props.path, model);
    }
    // Nothing a model holds before its document's first read is the user's: the
    // empty text of a read still in flight, or a closed document's last text in
    // a model kept since. Writing over it with an undoable edit put "" on the
    // undo stack, so ⌘Z emptied a freshly opened file and ⌘S wrote 0 bytes.
    const firstFill = document.file === null || handle.unread.has(props.path);
    if (document.file === null) {
      handle.unread.add(props.path);
    } else {
      handle.unread.delete(props.path);
    }
    handle.applying = true;
    try {
      if (model.getValue() !== document.text && firstFill) {
        model.setValue(document.text);
      } else if (model.getValue() !== document.text) {
        // `pushEditOperations` over the whole range rather than `setValue`:
        // setValue resets the undo stack AND the cursor, and holding both is
        // the point of the clean+changed row (spec §5).
        model.pushEditOperations(
          [],
          [{ range: model.getFullModelRange(), text: document.text }],
          () => null,
        );
      }
      if (editor.getModel() !== model) {
        editor.setModel(model);
        const saved = handle.viewStates.get(props.path);
        if (saved !== undefined) {
          editor.restoreViewState(saved as Parameters<typeof editor.restoreViewState>[0]);
        }
      }
    } finally {
      handle.applying = false;
    }
    handle.current = props.path;
    editor.updateOptions({
      readOnly: document.file === null || document.file.readOnly,
    });
    // `document.file !== null` is the gate, not a nicety: on a cold open this
    // effect runs once with an empty model (the read is still in flight), and
    // revealing line 65 of nothing would spend the request and land the caret
    // at 1:1 for good. Waiting for the content means the reveal runs on the
    // NEXT pass, which `document.file` above is already a dep of.
    if (reveal !== null && reveal.path === props.path && document.file !== null) {
      editor.revealLineInCenter(reveal.line);
      editor.setPosition({ lineNumber: reveal.line, column: reveal.column });
      if (activeFileTab.value === props.path) editor.focus();
      clearReveal(reveal.path);
    }
  }, [props.path, document?.text, document?.file, ready.value, reveal]);

  // Theme, font family and font size follow the SAME `applySettings` call the
  // terminals do — a theme switch must not leave the editor in the old palette
  // until it is reopened (spec §7).
  useSignalEffect(() => {
    const next = editorSettings.value;
    const handle = handleRef.current;
    if (next === null || handle === null) {
      return;
    }
    applyMonacoTheme(handle.monaco, next);
    handle.editor.updateOptions({
      fontFamily: `${next.fontFamily}, ${monoFontFallback()}`,
      fontSize: textFontSize(next),
    });
  });

  // The dock's Wrap lines toggle (MPR-5) reaches the one editor instance as it is flipped.
  useSignalEffect(() => {
    // Read before the handle is checked: an effect that reads the signal only when the editor
    // exists never subscribes while Monaco is still loading.
    const wordWrap = editorWordWrap.value ? "on" : "off";
    handleRef.current?.editor.updateOptions({ wordWrap });
  });

  if (document === undefined) {
    return null;
  }

  return (
    <div class="fileview">
      {document.refusal !== null ? (
        // A stated reason, never an empty editor (spec §4.4).
        <div class="fileview__refusal" role="status">
          <span class="fileview__refusal-name">{baseName(props.path)}</span>
          <span class="fileview__refusal-text">{document.refusal}</span>
        </div>
      ) : (
        <>
          <ExternalChangeBar
            prompt={document.prompt}
            fileName={baseName(props.path)}
            onResolve={(resolution) => void props.controller.resolve(props.path, resolution)}
          />
          {document.gone && document.prompt === null && (
            <div class="filebar filebar--quiet" role="status">
              <span class="filebar__text">
                {baseName(props.path)} was deleted on disk. This is the last content Deck read.
              </span>
            </div>
          )}
          {document.file?.reason != null && (
            <div class="filebar filebar--quiet" role="status">
              <span class="filebar__text">{document.file.reason}</span>
            </div>
          )}
          <div class="fileview__editor" ref={hostRef} />
        </>
      )}
    </div>
  );
}
