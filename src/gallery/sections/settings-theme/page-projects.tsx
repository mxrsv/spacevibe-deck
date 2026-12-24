import type { ComponentChildren } from "preact";
import { ArrowCounterClockwise, Info, ShieldCheck } from "@phosphor-icons/react";
import { DeckIcon, ROW_ICON } from "../../../ui/controls/deck-icon";
import { Action, Choice, Group, PlainRow, TextValue } from "../settings-redesign/primitives";
import { PageIntro, Row } from "./rows";
import { confirmRequest, pushToast } from "./state";
import {
  AGENTS,
  FIELD_LABELS,
  GLOBALS,
  clearAll,
  clearOverride,
  overrideCount,
  projects,
  selectedId,
  setOverride,
  setTrusted,
  type OverrideField,
  type Project,
} from "./projects-state";
import "./page-projects.css";

const REGISTRY_IDS: Readonly<Record<OverrideField, string>> = {
  worktreeDir: "pr.worktreeDir",
  agent: "pr.defaultAgent",
  setup: "pr.setup",
};

const pathProblem = (draft: string): string | null =>
  /^[/~]/.test(draft.trim()) ? null : "Start with / or ~ so the folder is unambiguous.";

function Notice({
  icon,
  children,
  action,
}: {
  readonly icon: typeof Info;
  readonly children: ComponentChildren;
  readonly action?: ComponentChildren;
}) {
  return (
    <div class="stm-projects-notice" role="note">
      <DeckIcon icon={icon} size={ROW_ICON} />
      <span>{children}</span>
      {action}
    </div>
  );
}

function OverrideRow({
  project,
  field,
  control,
}: {
  readonly project: Project;
  readonly field: OverrideField;
  readonly control: ComponentChildren;
}) {
  const value = project.overrides[field];
  const label = FIELD_LABELS[field];
  const global = GLOBALS[field] === "" ? "none" : GLOBALS[field];
  const pending = field === "setup" && value !== undefined && value !== "" && !project.trusted;
  return (
    <>
      <Row id={REGISTRY_IDS[field]} label={label}>
        {value === undefined ? (
          <>
            <span class="stm-projects-global" title="Inherited from global settings">
              Global: {global}
            </span>
            <Action
              label={`Override ${label}`}
              onClick={() => setOverride(project.id, field, GLOBALS[field])}
            >
              Override
            </Action>
          </>
        ) : (
          <>
            <span
              class="srd-dot stm-projects-dot"
              title="Overridden for this project"
              aria-label="overridden"
            />
            {pending && (
              <span class="stm-projects-pill" title="Held until this project is trusted">
                Not applied
              </span>
            )}
            {control}
            <button
              type="button"
              class="cfg-clear srd-reset"
              aria-label={`Reset ${label} to inherited`}
              title={`Reset to inherited (${global})`}
              onClick={() => clearOverride(project.id, field)}
            >
              <DeckIcon icon={ArrowCounterClockwise} size={ROW_ICON} />
            </button>
          </>
        )}
      </Row>
      {field === "setup" && value !== undefined && (
        <div class="stm-projects-trust">
          {project.trusted ? (
            <Notice
              icon={ShieldCheck}
              action={
                <button
                  type="button"
                  class="stm-projects-link"
                  onClick={() => setTrusted(project.id, false)}
                >
                  Revoke
                </button>
              }
            >
              Trusted
            </Notice>
          ) : (
            <Notice
              icon={Info}
              action={
                <Action
                  onClick={() => {
                    setTrusted(project.id, true);
                    pushToast("success", `${project.id} is trusted`);
                  }}
                >
                  Trust project
                </Action>
              }
            >
              This command runs in your shell. Deck applies it only after you trust this project.
            </Notice>
          )}
        </div>
      )}
    </>
  );
}

function confirmRemove(p: Project): void {
  const lists = (Object.keys(p.overrides) as OverrideField[]).map(
    (f) => `${FIELD_LABELS[f]}: ${p.overrides[f] || "(empty)"}`,
  );
  confirmRequest.value = {
    title: `Remove overrides for ${p.id}?`,
    body: "These overrides are lost. Global settings are not affected.",
    lists,
    confirmLabel: "Remove overrides",
    danger: true,
    onConfirm: () => clearAll(p.id),
  };
}

function Detail({ project: p }: { readonly project: Project }) {
  const o = p.overrides;
  return (
    <div class="stm-projects-detail">
      {overrideCount(p) === 0 && (
        <p class="stm-projects-empty">Everything here follows your global settings.</p>
      )}
      <Group title="Overrides">
        <OverrideRow
          project={p}
          field="worktreeDir"
          control={
            <TextValue
              label={`${p.id} worktree folder`}
              value={o.worktreeDir ?? ""}
              validate={pathProblem}
              onCommit={(v) => setOverride(p.id, "worktreeDir", v)}
            />
          }
        />
        <OverrideRow
          project={p}
          field="agent"
          control={
            <Choice
              label={`${p.id} default agent`}
              value={o.agent ?? GLOBALS.agent}
              options={AGENTS.map((a) => ({ value: a, label: a }))}
              onChange={(v) => setOverride(p.id, "agent", v)}
            />
          }
        />
        <OverrideRow
          project={p}
          field="setup"
          control={
            <TextValue
              label={`${p.id} setup command`}
              value={o.setup ?? ""}
              placeholder="npm install"
              onCommit={(v) => setOverride(p.id, "setup", v)}
            />
          }
        />
      </Group>
      <Group title="Danger">
        <PlainRow label="Remove project overrides" danger>
          <Action danger disabled={overrideCount(p) === 0} onClick={() => confirmRemove(p)}>
            Remove
          </Action>
        </PlainRow>
      </Group>
    </div>
  );
}

export function ProjectsPage() {
  const current = projects.value.find((p) => p.id === selectedId.value) ?? projects.value[0];
  return (
    <div class="stm-projects">
      <PageIntro page="projects" />
      <div class="stm-projects-split">
        <nav class="stm-projects-list" aria-label="Repositories">
          {projects.value.map((p) => (
            <button
              key={p.id}
              type="button"
              class={`stm-projects-item ${p.id === current.id ? "is-active" : ""}`}
              aria-current={p.id === current.id ? "true" : undefined}
              onClick={() => {
                selectedId.value = p.id;
              }}
            >
              <span class="stm-projects-item__name">{p.id}</span>
              {overrideCount(p) > 0 && (
                <span class="stm-count">
                  {overrideCount(p)} override{overrideCount(p) === 1 ? "" : "s"}
                </span>
              )}
            </button>
          ))}
        </nav>
        <Detail project={current} />
      </div>
    </div>
  );
}
