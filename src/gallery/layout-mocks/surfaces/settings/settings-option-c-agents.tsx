import { cn } from "cn";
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
import { ICONS, Icon } from "./settings-option-c-parts";
import {
  SOURCE_LABEL,
  agentStatus,
  agents,
  go,
  patchAgent,
  route,
} from "./settings-option-c-state";
import type { MockAgentConfig } from "./settings-setup-data";

const STATUS_WORD = { ready: "Ready", missing: "Not installed", disabled: "Disabled" } as const;

export function AgentMark({
  agent,
  className,
}: {
  readonly agent: MockAgentConfig;
  readonly className?: string;
}) {
  return agent.kind === "custom" ? (
    <span
      className={cn("grid size-5 place-items-center rounded-sm border text-[0.625rem]", className)}
    >
      {agent.name[0]}
    </span>
  ) : (
    <AgentLogo kind={agent.kind} className={cn("size-5", className)} />
  );
}

function Line({
  label,
  children,
}: {
  readonly label: string;
  readonly children: preact.ComponentChildren;
}) {
  return (
    <div className="flex min-h-11 items-center gap-3 border-b px-3 py-1.5 text-xs last:border-b-0">
      <span className="flex-1">{label}</span>
      {children}
    </div>
  );
}

function AgentList() {
  return (
    <ul className="m-0 list-none overflow-hidden rounded-lg border p-0">
      {agents.value.map((agent) => {
        const status = agentStatus(agent);
        return (
          <li key={agent.id} className="flex items-center border-b last:border-b-0">
            <button
              type="button"
              aria-label={`${agent.name}, ${STATUS_WORD[status]}. Open details`}
              onClick={() => go({ page: "area", area: "agents", agent: agent.id })}
              className="flex h-12 min-w-0 flex-1 items-center gap-3 px-3 text-left text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
            >
              <AgentMark agent={agent} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{agent.name}</span>
                <span className="truncate font-mono text-[0.6875rem] text-muted-foreground">
                  {agent.command}
                </span>
              </span>
              <Badge variant="outline">{STATUS_WORD[status]}</Badge>
              <span className="w-32 text-muted-foreground">
                {`Signals: ${SOURCE_LABEL[agent.signals]}`}
              </span>
            </button>
            {agent.signalsOn === false ? (
              <span className="flex items-center gap-2 text-xs">
                <span className="text-amber-600 dark:text-amber-400">
                  <Icon icon={ICONS.warning} size={13} />
                </span>
                Plugin off
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => patchAgent(agent.id, { signalsOn: true })}
                >
                  Turn on
                </Button>
              </span>
            ) : null}
            <span className="flex w-20 items-center justify-end gap-2 pr-3">
              {agent.installed ? (
                <Switch
                  aria-label={`Enable ${agent.name}`}
                  checked={agent.enabled}
                  onCheckedChange={(enabled) => patchAgent(agent.id, { enabled })}
                />
              ) : (
                <Button
                  size="xs"
                  onClick={() => patchAgent(agent.id, { installed: true, version: "0.7.1" })}
                >
                  Install
                </Button>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function AgentDetail({ agent }: { readonly agent: MockAgentConfig }) {
  const status = agentStatus(agent);
  return (
    <>
      <div className="flex items-center gap-3">
        <AgentMark agent={agent} className="size-8" />
        <div className="flex flex-1 flex-col">
          <h2 className="m-0 font-heading text-base font-medium">{agent.name}</h2>
          <span className="font-mono text-[0.6875rem] text-muted-foreground">
            {agent.command}
            {agent.version ? ` · ${agent.version}` : ""}
          </span>
        </div>
        <Badge variant="outline">{STATUS_WORD[status]}</Badge>
      </div>
      {agent.installed ? (
        <div className="overflow-hidden rounded-lg border">
          <Line label="Enabled">
            <Switch
              aria-label={`Enable ${agent.name}`}
              checked={agent.enabled}
              onCheckedChange={(enabled) => patchAgent(agent.id, { enabled })}
            />
          </Line>
          <Line label="Pin to quick launch">
            <Switch
              aria-label="Pin to quick launch"
              checked={agent.pinned}
              onCheckedChange={(pinned) => patchAgent(agent.id, { pinned })}
            />
          </Line>
          <Line label="State signals">
            <span className="text-muted-foreground">{SOURCE_LABEL[agent.signals]}</span>
            {agent.signalsOn === null ? null : (
              <Switch
                aria-label={`${agent.name} signal adapter`}
                checked={agent.signalsOn}
                onCheckedChange={(signalsOn) => patchAgent(agent.id, { signalsOn })}
              />
            )}
          </Line>
          {agent.models ? (
            <Line label="Model">
              <Select
                value={agent.model}
                onValueChange={(model) => model && patchAgent(agent.id, { model })}
              >
                <SelectTrigger aria-label="Model" className="w-44">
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
            </Line>
          ) : null}
          {agent.effort ? (
            <Line label="Effort">
              <ToggleGroup
                aria-label="Effort"
                variant="outline"
                size="sm"
                spacing={0}
                value={[agent.effort]}
                onValueChange={(next) =>
                  next[0] && patchAgent(agent.id, { effort: next[0] as "low" | "medium" | "high" })
                }
              >
                {["low", "medium", "high"].map((level) => (
                  <ToggleGroupItem key={level} value={level} className="capitalize">
                    {level}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Line>
          ) : null}
          {agent.profile ? (
            <Line label="Launch profile">
              <span>{agent.profile.name}</span>
              <code className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[0.6875rem] text-foreground">
                {agent.profile.flags}
              </code>
            </Line>
          ) : null}
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-lg border px-3 py-3 text-xs">
          <span className="flex-1">Not on this machine</span>
          <Button
            size="sm"
            onClick={() => patchAgent(agent.id, { installed: true, version: "0.7.1" })}
          >
            Install
          </Button>
        </div>
      )}
    </>
  );
}

export function AgentsArea() {
  const current = route.value;
  const id = current.page === "area" ? current.agent : undefined;
  const agent = agents.value.find((item) => item.id === id);
  return agent ? <AgentDetail agent={agent} /> : <AgentList />;
}
