import type { ComponentChildren } from "preact";
import { ANSI_NAMES, type AnsiName, type SyntaxKey } from "./tokens";
import "./theme-stage.css";

/*
 * A miniature Deck window that paints every stored theme value in context.
 * It reads only the custom properties the frame publishes (applyTheme), so it
 * re-tints live while a draft is edited. Static, except the cursor blink.
 */

type Focus = "all" | "terminal" | "editor";

const A = ({ c, children }: { readonly c: AnsiName; readonly children: ComponentChildren }) => (
  <span style={{ color: `var(--ansi-${c})` }}>{children}</span>
);
const S = ({ k, children }: { readonly k: SyntaxKey; readonly children: ComponentChildren }) => (
  <span style={{ color: `var(--syn-${k})` }}>{children}</span>
);

const SESSIONS = [
  { name: "fix-login", meta: "claude · 2m", mark: "green", agent: "magenta", cls: "is-active" },
  { name: "theme-tokens", meta: "codex · 11m", mark: "yellow", agent: "cyan", cls: "is-hover" },
  { name: "release-notes", meta: "claude · 1h", mark: "red", agent: "magenta", cls: "" },
] as const;

function Rail() {
  return (
    <aside class="stm-stage-rail">
      <div class="stm-stage-project">
        <span class="stm-stage-project__name">deck</span>
        <span class="stm-stage-faint">3</span>
      </div>
      {SESSIONS.map((s) => (
        <div key={s.name} class={`stm-stage-row ${s.cls}`}>
          <span class="stm-stage-mark" style={{ background: `var(--${s.mark})` }} />
          <span class="stm-stage-row__text">
            <span class="stm-stage-row__name">{s.name}</span>
            <span class="stm-stage-row__meta">{s.meta}</span>
          </span>
          <span class="stm-stage-agent" style={{ color: `var(--${s.agent})` }}>
            ◆
          </span>
        </div>
      ))}
    </aside>
  );
}

function Tabs() {
  return (
    <div class="stm-stage-tabs">
      <span class="stm-stage-tab is-active">fix-login</span>
      <span class="stm-stage-tab">theme.ts</span>
      <span class="stm-stage-input">Find</span>
    </div>
  );
}

function Terminal() {
  return (
    <section class="stm-stage-term">
      <div class="stm-stage-term__text">
        <div>
          <A c="green">➜</A> <A c="cyan">deck</A> <A c="blue">git:(</A>
          <A c="red">main</A>
          <A c="blue">)</A> ls
        </div>
        <div>
          <A c="blue">src</A> <A c="blue">electron</A> package.json <A c="green">build.sh</A>
        </div>
        <div>
          <A c="green">➜</A> <A c="cyan">deck</A> git status -sb
        </div>
        <div>
          ## <A c="brightGreen">main</A>...origin/main
        </div>
        <div>
          <A c="green">M </A> <A c="green">src/theme.ts</A>
        </div>
        <div>
          <A c="red"> M</A> <A c="red">docs/spec.md</A>
        </div>
        <div>
          <A c="magenta">??</A> <A c="yellow">notes.txt</A>
        </div>
        <div>
          <span class="stm-stage-sel">Run the tests before pushing?</span>
        </div>
        <div>
          <A c="green">➜</A> <A c="cyan">deck</A> npm <span class="stm-stage-cursor">t</span>
        </div>
      </div>
      <div class="stm-stage-ansi" role="presentation">
        {ANSI_NAMES.map((n) => (
          <span key={n} title={n} style={{ background: `var(--ansi-${n})` }} />
        ))}
      </div>
    </section>
  );
}

const LINES = [
  { n: 1, d: "", body: <S k="comment">{"// Resolve the active theme"}</S> },
  {
    n: 2,
    d: "",
    body: (
      <>
        <S k="keyword">import type</S> {"{ "}
        <S k="type">Theme</S>
        {" }"} <S k="keyword">from</S> <S k="string">"./tokens"</S>
      </>
    ),
  },
  {
    n: 3,
    d: "is-active",
    body: (
      <>
        <S k="keyword">export function</S> <S k="function">pick</S>(id: <S k="type">string</S>){" "}
        {"{"}
      </>
    ),
  },
  {
    n: 4,
    d: "is-del",
    body: (
      <>
        {" "}
        <S k="keyword">const</S> t = list.<S k="function">find</S>(byId);
      </>
    ),
  },
  {
    n: 4,
    d: "is-add",
    body: (
      <>
        {" "}
        <S k="keyword">const</S> t = map.<S k="function">get</S>(id) ?? <S k="constant">FALLBACK</S>
        ;
      </>
    ),
  },
  {
    n: 5,
    d: "is-mod",
    body: (
      <>
        {" "}
        <S k="keyword">return</S> <S k="function">dim</S>(t, <S k="number">0.5</S>);
      </>
    ),
  },
  { n: 6, d: "", body: "}" },
] as const;

function Editor() {
  return (
    <section class="stm-stage-ed">
      {LINES.map((l, i) => (
        <div key={`${l.n}${l.d}`} class={`stm-stage-ed__line ${l.d}`}>
          <span class="stm-stage-ed__num">{l.n}</span>
          <span class="stm-stage-ed__code">
            {i === 1 ? <span class="stm-stage-ed__sel">{l.body}</span> : l.body}
          </span>
        </div>
      ))}
    </section>
  );
}

export function ThemeStage({ focus = "all" }: { readonly focus?: Focus }) {
  return (
    <div class="stm-stage" data-focus={focus}>
      <div
        class="stm-stage-win"
        role="img"
        aria-label="Miniature Deck window showing the theme: session rail, tabs, a terminal with coloured output, and an editor with a diff"
      >
        <Rail />
        <div class="stm-stage-main">
          <Tabs />
          <div class="stm-stage-panes">
            {focus !== "editor" && <Terminal />}
            {focus !== "terminal" && <Editor />}
          </div>
        </div>
      </div>
    </div>
  );
}
