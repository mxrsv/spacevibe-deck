import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, Download01Icon } from "@hugeicons/core-free-icons";
import { signal } from "@preact/signals";
import type { ComponentChildren } from "preact";
import { Badge } from "../../../../ui/controls/badge";
import { Button } from "../../../../ui/controls/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../../../ui/controls/dialog";
import { Input } from "../../../../ui/controls/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../../ui/controls/select";
import { Switch } from "../../../../ui/controls/switch";
import { ToggleGroup, ToggleGroupItem } from "../../../../ui/controls/toggle-group";
import { AgentLogo } from "../../agent-parts";
import { AGENT_CONFIGS, type MockAgentConfig } from "./settings-setup-data";
import { go } from "./settings-option-d-state";

interface AgentEdit {
  enabled: boolean;
  pinned: boolean;
  signalsOn: boolean | null;
  model: string | undefined;
  effort: string | undefined;
  flags: string | undefined;
  installed: boolean;
  installing: boolean;
  removed: boolean;
}

const edits = signal<Readonly<Record<string, Partial<AgentEdit>>>>({});

function patch(id: string, change: Partial<AgentEdit>) {
  edits.value = { ...edits.value, [id]: { ...edits.value[id], ...change } };
}

/** The agent as the user has it now. */
function live(agent: MockAgentConfig): MockAgentConfig & AgentEdit {
  const edit = edits.value[agent.id] ?? {};
  return {
    ...agent,
    enabled: edit.enabled ?? agent.enabled,
    pinned: edit.pinned ?? agent.pinned,
    signalsOn: edit.signalsOn === undefined ? agent.signalsOn : edit.signalsOn,
    model: edit.model ?? agent.model,
    effort: (edit.effort as MockAgentConfig["effort"]) ?? agent.effort,
    flags: edit.flags,
    installed: edit.installed ?? agent.installed,
    installing: edit.installing ?? false,
    removed: edit.removed ?? false,
  };
}

export function PlainRow({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ComponentChildren;
}) {
  return (
    <li className="flex min-h-9 items-center justify-between gap-3 px-2 py-1.5 text-xs">
      <span className="min-w-0 truncate text-foreground">{label}</span>
      {children}
    </li>
  );
}

function Logo({ agent }: { readonly agent: MockAgentConfig }) {
  return agent.kind === "custom" ? (
    <span
      aria-hidden="true"
      className="grid size-4 shrink-0 place-items-center rounded-sm border text-[9px] font-medium text-foreground"
    >
      {agent.name[0]}
    </span>
  ) : (
    <AgentLogo kind={agent.kind} />
  );
}

export function AgentsPage() {
  const agents = AGENT_CONFIGS.map(live).filter((agent) => !agent.removed);
  return (
    <ul className="m-0 flex list-none flex-col gap-0.5 p-0 px-2 pb-3">
      {agents.map((agent) => (
        <li key={agent.id} className="flex items-center gap-1 rounded-md hover:bg-muted">
          <button
            type="button"
            onClick={() => go({ page: "agent", id: agent.id })}
            className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <Logo agent={agent} />
            <span className="min-w-0 truncate text-foreground">{agent.name}</span>
            {!agent.installed ? <Badge variant="outline">Not installed</Badge> : null}
            {agent.installed && !agent.enabled ? <Badge variant="outline">Off</Badge> : null}
            {agent.installed && agent.signalsOn === false ? (
              <Badge variant="outline">No state</Badge>
            ) : null}
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              size={12}
              strokeWidth={2}
              aria-hidden="true"
              className="ml-auto shrink-0 text-muted-foreground"
            />
          </button>
          <Switch
            size="sm"
            className="mr-2"
            aria-label={`${agent.name} enabled`}
            checked={agent.enabled}
            disabled={!agent.installed}
            onCheckedChange={(next: boolean) => patch(agent.id, { enabled: next })}
          />
        </li>
      ))}
    </ul>
  );
}

const SIGNAL_LABEL = { hooks: "Hooks", plugin: "Plugin", inferred: "Inferred" } as const;

export function AgentDetail({ id }: { readonly id: string }) {
  const base = AGENT_CONFIGS.find((item) => item.id === id);
  if (!base) return null;
  const agent = live(base);
  const flags = agent.flags ?? base.profile?.flags ?? "";
  return (
    <div className="flex flex-col gap-3 px-3 pb-3">
      <div className="flex items-center gap-2 px-2 text-xs">
        <Logo agent={agent} />
        <span className="font-medium text-foreground">{agent.name}</span>
        {agent.version ? (
          <span className="tabular-nums text-muted-foreground">{agent.version}</span>
        ) : null}
      </div>
      {!agent.installed ? (
        <Button
          variant="secondary"
          disabled={agent.installing}
          onClick={() => {
            patch(id, { installing: true });
            setTimeout(() => patch(id, { installing: false, installed: true }), 900);
          }}
        >
          <HugeiconsIcon icon={Download01Icon} strokeWidth={2} aria-hidden="true" />
          {agent.installing ? "Installing…" : `Install ${agent.name}`}
        </Button>
      ) : null}
      <ul className="m-0 flex list-none flex-col p-0">
        <PlainRow label="Enabled">
          <Switch
            aria-label={`${agent.name} enabled`}
            checked={agent.enabled}
            disabled={!agent.installed}
            onCheckedChange={(next: boolean) => patch(id, { enabled: next })}
          />
        </PlainRow>
        <PlainRow label="Pinned to quick launch">
          <Switch
            aria-label={`${agent.name} pinned`}
            checked={agent.pinned}
            onCheckedChange={(next: boolean) => patch(id, { pinned: next })}
          />
        </PlainRow>
        <PlainRow label="State signals">
          <span className="flex items-center gap-2">
            <Badge variant="outline">{SIGNAL_LABEL[agent.signals]}</Badge>
            {agent.signalsOn !== null ? (
              <Switch
                aria-label={`${agent.name} signal adapter`}
                checked={agent.signalsOn === true}
                onCheckedChange={(next: boolean) => patch(id, { signalsOn: next })}
              />
            ) : null}
          </span>
        </PlainRow>
        {agent.models ? (
          <PlainRow label="Model">
            <Select
              value={agent.model}
              onValueChange={(next) => {
                if (typeof next === "string") patch(id, { model: next });
              }}
            >
              <SelectTrigger aria-label="Model" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false} align="end" className="min-w-40">
                {agent.models.map((model) => (
                  <SelectItem key={model} value={model}>
                    {model}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </PlainRow>
        ) : null}
        {agent.effort ? (
          <PlainRow label="Effort">
            <ToggleGroup
              aria-label="Effort"
              variant="outline"
              size="sm"
              spacing={0}
              value={[agent.effort]}
              onValueChange={(next: unknown[]) => {
                if (typeof next[0] === "string") patch(id, { effort: next[0] });
              }}
            >
              {["low", "medium", "high"].map((level) => (
                <ToggleGroupItem key={level} value={level} className="capitalize">
                  {level}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </PlainRow>
        ) : null}
      </ul>
      <section aria-label="Launch profile" className="flex flex-col gap-1.5 px-2">
        <h3 className="m-0 text-[11px] font-medium text-muted-foreground">
          Launch profile{agent.profile ? `: ${agent.profile.name}` : ""}
        </h3>
        <Input
          aria-label={`${agent.name} launch command`}
          className="font-mono"
          value={agent.profile ? flags : agent.command}
          disabled={!agent.profile}
          onChange={(event) => patch(id, { flags: event.currentTarget.value })}
        />
      </section>
      {agent.kind === "custom" ? (
        <div className="border-t pt-3">
          <Dialog>
            <DialogTrigger render={<Button variant="destructive" />}>
              Remove {agent.name}
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Remove {agent.name}?</DialogTitle>
                <DialogDescription>
                  Deletes its command ({agent.command}), launch profile and pin. Panes already
                  running it keep running.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
                <DialogClose
                  render={
                    <Button
                      variant="destructive"
                      onClick={() => {
                        patch(id, { removed: true });
                        go({ page: "area", area: "agents" });
                      }}
                    />
                  }
                >
                  Remove
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      ) : null}
    </div>
  );
}
