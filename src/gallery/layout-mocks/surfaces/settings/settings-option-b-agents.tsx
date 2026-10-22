import { useState } from "preact/hooks";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ComputerTerminal01Icon,
} from "@hugeicons/core-free-icons";
import { Badge } from "../../../../ui/controls/badge";
import { Button } from "../../../../ui/controls/button";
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
import type { MockAgentConfig, SignalSource } from "./settings-setup-data";
import { Confirm, RowFrame } from "./settings-option-b-rows";
import { agentOpen, agents, patchAgent, removeAgent } from "./settings-option-b-state";

const SIGNAL_LABEL: Readonly<Record<SignalSource, string>> = {
  hooks: "Hooks",
  plugin: "Plugin",
  inferred: "Inferred",
};

function Logo({ agent }: { readonly agent: MockAgentConfig }) {
  return agent.kind === "custom" ? (
    <HugeiconsIcon
      icon={ComputerTerminal01Icon}
      size={14}
      strokeWidth={2}
      aria-hidden="true"
      className="shrink-0"
    />
  ) : (
    <AgentLogo kind={agent.kind} className="size-3.5 shrink-0" />
  );
}

function StatusBadge({ agent }: { readonly agent: MockAgentConfig }) {
  if (!agent.installed) return <Badge variant="destructive">Missing</Badge>;
  if (!agent.enabled) return <Badge variant="outline">Disabled</Badge>;
  return null;
}

export function AgentListRow({ agent }: { readonly agent: MockAgentConfig }) {
  const status = !agent.installed ? "missing" : !agent.enabled ? "disabled" : "installed";
  return (
    <Button
      variant="ghost"
      aria-label={`${agent.name}, ${status}, signals via ${SIGNAL_LABEL[agent.signals]}`}
      className="h-11 w-full justify-start gap-3 rounded-none border-b px-3 font-normal"
      onClick={() => {
        agentOpen.value = agent.id;
      }}
    >
      <Logo agent={agent} />
      <span className="min-w-0 flex-1 truncate text-left">{agent.name}</span>
      <StatusBadge agent={agent} />
      <span className="w-16 shrink-0 text-left text-muted-foreground">
        {SIGNAL_LABEL[agent.signals]}
      </span>
      <HugeiconsIcon
        icon={ArrowRight01Icon}
        size={12}
        strokeWidth={2}
        aria-hidden="true"
        className="shrink-0 text-muted-foreground"
      />
    </Button>
  );
}

export function AgentList() {
  return (
    <div className="border-t">
      {agents.value.map((agent) => (
        <AgentListRow key={agent.id} agent={agent} />
      ))}
    </div>
  );
}

export function AgentDetailHeader({ agent }: { readonly agent: MockAgentConfig }) {
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        aria-label="Back to agents"
        onClick={() => {
          agentOpen.value = null;
        }}
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} aria-hidden="true" />
        Agents
      </Button>
      <Logo agent={agent} />
      <h1 className="m-0 text-sm font-medium">{agent.name}</h1>
      <StatusBadge agent={agent} />
    </>
  );
}

export function AgentDetail({ agent }: { readonly agent: MockAgentConfig }) {
  const [removing, setRemoving] = useState(false);
  const custom = agent.kind === "custom";
  const off = !agent.installed || !agent.enabled;
  return (
    <div>
      {!agent.installed ? (
        <div className="mb-4 flex items-center gap-3 rounded-md border bg-muted/50 px-3 py-2 text-xs">
          <span className="flex-1">{agent.name} is not installed</span>
          <Button size="sm" onClick={() => patchAgent(agent.id, { installed: true })}>
            Install
          </Button>
        </div>
      ) : null}
      <RowFrame label="Command" changed={false} fallback="" onReset={() => {}}>
        <code className="max-w-72 truncate font-mono text-xs">{agent.command}</code>
      </RowFrame>
      {agent.version ? (
        <RowFrame label="Version" changed={false} fallback="" onReset={() => {}}>
          <span className="text-xs tabular-nums">{agent.version}</span>
        </RowFrame>
      ) : null}
      <RowFrame label="Enabled" changed={false} fallback="" onReset={() => {}}>
        <Switch
          aria-label={`Enable ${agent.name}`}
          checked={agent.enabled}
          onCheckedChange={(enabled) => patchAgent(agent.id, { enabled })}
        />
      </RowFrame>
      <RowFrame label="Pin to quick launch" changed={false} fallback="" onReset={() => {}}>
        <Switch
          aria-label={`Pin ${agent.name} to quick launch`}
          checked={agent.pinned}
          disabled={off}
          onCheckedChange={(pinned) => patchAgent(agent.id, { pinned })}
        />
      </RowFrame>
      <RowFrame
        label={`State signals via ${SIGNAL_LABEL[agent.signals].toLowerCase()}`}
        changed={false}
        fallback=""
        onReset={() => {}}
      >
        {agent.signalsOn === null ? (
          <span className="text-xs text-muted-foreground">No adapter</span>
        ) : (
          <Switch
            aria-label={`${agent.name} signal adapter`}
            checked={agent.signalsOn}
            disabled={off}
            onCheckedChange={(signalsOn) => patchAgent(agent.id, { signalsOn })}
          />
        )}
      </RowFrame>
      {agent.models && agent.model ? (
        <RowFrame label="Model" changed={false} fallback="" onReset={() => {}}>
          <Select
            value={agent.model}
            onValueChange={(model) => model && patchAgent(agent.id, { model })}
          >
            <SelectTrigger aria-label={`${agent.name} model`} className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {agent.models.map((model) => (
                <SelectItem key={model} value={model}>
                  {model}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </RowFrame>
      ) : null}
      {agent.effort ? (
        <RowFrame label="Effort" changed={false} fallback="" onReset={() => {}}>
          <ToggleGroup
            variant="outline"
            size="sm"
            spacing={0}
            aria-label={`${agent.name} effort`}
            value={[agent.effort]}
            onValueChange={(next) => {
              const effort = next[0] as MockAgentConfig["effort"];
              if (effort) patchAgent(agent.id, { effort });
            }}
          >
            {(["low", "medium", "high"] as const).map((level) => (
              <ToggleGroupItem key={level} value={level} className="capitalize">
                {level}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </RowFrame>
      ) : null}
      {agent.profile ? (
        <RowFrame
          label={`Launch profile: ${agent.profile.name}`}
          changed={false}
          fallback=""
          onReset={() => {}}
        >
          <code className="max-w-64 truncate font-mono text-xs">{agent.profile.flags}</code>
        </RowFrame>
      ) : null}
      {custom ? (
        <div className="mt-5">
          <Button variant="destructive" onClick={() => setRemoving(true)}>
            Remove {agent.name}
          </Button>
          <Confirm
            open={removing}
            onOpenChange={setRemoving}
            title={`Remove ${agent.name}?`}
            lines={[
              `Command: ${agent.command}`,
              "Its launch profile and quick-launch pin are lost",
              "Open panes keep running",
            ]}
            confirmLabel="Remove"
            destructive
            onConfirm={() => removeAgent(agent.id)}
          />
        </div>
      ) : null}
    </div>
  );
}
