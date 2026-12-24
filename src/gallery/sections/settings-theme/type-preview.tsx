import { pref } from "./state";
import "./page-typography.css";

/* TYP-3: live previews. Both read prefs directly, so a change shows on the next paint. */

const FALLBACK = "Menlo";
const CURSOR_CLASS = { bar: "bar", block: "block", underline: "underline" } as const;

/** The family actually drawn: a missing font falls back (TYP-4). */
export function drawnFamily(family: string, installed: boolean): string {
  const missing = !installed || family === "Berkeley Mono";
  return `"${missing ? FALLBACK : family}", ${FALLBACK}, monospace`;
}

export function TerminalPreview({ installed }: { readonly installed: boolean }) {
  const style = pref<string>("t.cursorStyle");
  const cursor = CURSOR_CLASS[style as keyof typeof CURSOR_CLASS] ?? "bar";
  return (
    <div
      class="stm-type-preview stm-type-term"
      role="img"
      aria-label="Terminal preview"
      style={{
        fontFamily: drawnFamily(pref<string>("t.family"), installed),
        fontSize: `${pref<number>("t.size")}px`,
        lineHeight: pref<number>("t.lineHeight"),
        letterSpacing: `${pref<number>("t.letterSpacing")}px`,
        fontWeight: pref<number>("t.weight"),
      }}
    >
      <div>
        <span class="stm-ansi-green">~/deck</span> <span class="stm-ansi-blue">main</span> % git
        status -sb
      </div>
      <div>## main...origin/main</div>
      <div>
        <span class="stm-ansi-yellow"> M</span> src/styles/12-usage.css
      </div>
      <div>
        <span class="stm-ansi-red">??</span> docs/specs/settings-theme.md
      </div>
      <div>
        <span class="stm-ansi-green">~/deck</span> <span class="stm-ansi-blue">main</span> % npm
        test
        <span
          class={`stm-type-cursor stm-type-cursor--${cursor} ${pref<boolean>("t.cursorBlink") ? "is-blinking" : ""}`}
          aria-hidden="true"
        >
          {cursor === "block" ? " " : ""}
        </span>
      </div>
    </div>
  );
}

export function EditorPreview({ installed }: { readonly installed: boolean }) {
  const wrap = pref<boolean>("e.wrap");
  return (
    <div
      class={`stm-type-preview stm-type-editor ${wrap ? "is-wrapped" : ""}`}
      role="img"
      aria-label="Editor preview"
      style={{
        fontFamily: drawnFamily(pref<string>("e.family"), installed),
        fontSize: `${pref<number>("e.size")}px`,
        lineHeight: pref<number>("e.lineHeight"),
        tabSize: pref<number>("e.tabSize"),
      }}
    >
      <Line n={1} cls="comment">
        {
          "// A long line shows whether wrap is on: Deck keeps every agent in its own pane and restores them on launch."
        }
      </Line>
      <Line n={2}>
        <span class="stm-syn-keyword">export function</span>{" "}
        <span class="stm-syn-function">openPane</span>(id: <span class="stm-syn-type">string</span>){" "}
        {"{"}
      </Line>
      <Line n={3} active>
        {"\t"}
        <span class="stm-syn-keyword">const</span> limit = <span class="stm-syn-number">10000</span>
        ;
      </Line>
      <Line n={4}>
        {"\t"}
        <span class="stm-syn-keyword">return</span> <span class="stm-syn-function">attach</span>(id,{" "}
        <span class="stm-syn-string">"zsh"</span>, limit);
      </Line>
      <Line n={5}>{"}"}</Line>
    </div>
  );
}

function Line({
  n,
  cls,
  active,
  children,
}: {
  readonly n: number;
  readonly cls?: string;
  readonly active?: boolean;
  readonly children: preact.ComponentChildren;
}) {
  return (
    <div class={`stm-type-line ${active ? "is-active" : ""}`}>
      <span class="stm-type-gutter" aria-hidden="true">
        {n}
      </span>
      <span class={`stm-type-code ${cls !== undefined ? `stm-syn-${cls}` : ""}`}>{children}</span>
    </div>
  );
}
