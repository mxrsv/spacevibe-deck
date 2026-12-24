import { Check, Prohibit, Question } from "@phosphor-icons/react";
import { DeckIcon, ROW_ICON } from "../../../ui/controls/deck-icon";
import { Action, Choice, Group, PlainRow, Switch } from "../settings-redesign/primitives";
import { PageIntro, Row } from "./rows";
import { Notice } from "./notice";
import { SoundList, soundName } from "./sound-list";
import { notifPermission, pref, pushToast, setPref, type PermissionState } from "./state";
import "./page-notifications.css";

const TURN_OPTIONS = [
  { value: "never", label: "Never" },
  { value: "background", label: "In background" },
  { value: "always", label: "Always" },
];

const PERMISSION_PILL: Readonly<
  Record<PermissionState, { label: string; icon: typeof Check; cls: string }>
> = {
  granted: { label: "Allowed", icon: Check, cls: "" },
  denied: { label: "Blocked", icon: Prohibit, cls: "stm-notify-pill--blocked" },
  prompt: { label: "Not asked", icon: Question, cls: "" },
};

function sendTest(): void {
  const state = notifPermission.value;
  if (state === "granted") {
    pushToast(
      "info",
      "Test notification sent",
      `Sound: ${pref<boolean>("n.sound") ? soundName(pref<string>("n.soundId")) : "off"} at ${pref<number>("n.volume")}%`,
    );
  } else if (state === "denied") {
    pushToast(
      "error",
      "Notifications are blocked",
      "Turn them on in System Settings → Notifications → Deck.",
    );
  } else {
    pushToast("info", "Deck needs permission first");
  }
}

export function NotificationsPage() {
  const soundOn = pref<boolean>("n.sound");
  const volume = pref<number>("n.volume");
  const state = notifPermission.value;
  const pill = PERMISSION_PILL[state];
  return (
    <>
      <PageIntro page="notifications" />
      {state === "denied" && (
        <div class="stm-notify-top">
          <Notice tone="warning">
            Alerts are blocked in system settings, so these options have no visible effect.
          </Notice>
        </div>
      )}
      <Group title="When">
        <Row id="n.turnComplete">
          <Choice
            label="When a turn finishes"
            value={pref<string>("n.turnComplete")}
            options={TURN_OPTIONS}
            onChange={(v) => setPref("n.turnComplete", v)}
          />
        </Row>
        <Row id="n.needsInput">
          <Switch
            label="Needs your input"
            checked={pref<boolean>("n.needsInput")}
            onChange={(v) => setPref("n.needsInput", v)}
          />
        </Row>
        <Row id="n.permission">
          <Switch
            label="Permission requests"
            checked={pref<boolean>("n.permission")}
            onChange={(v) => setPref("n.permission", v)}
          />
        </Row>
      </Group>
      <Group
        title="Sound"
        aside={
          <Action onClick={sendTest} label="Send test notification">
            Send test
          </Action>
        }
      >
        <Row id="n.sound">
          <Switch label="Sound" checked={soundOn} onChange={(v) => setPref("n.sound", v)} />
        </Row>
        <Row id="n.volume">
          <span class="stm-notify-range">
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={volume}
              disabled={!soundOn}
              aria-label="Volume"
              onInput={(e) => setPref("n.volume", Number(e.currentTarget.value))}
            />
            <output>{volume}%</output>
          </span>
        </Row>
        <Row id="n.soundId">
          <SoundList disabled={!soundOn} />
        </Row>
        <PlainRow label="Custom sound…">
          <span title="Open decision in the spec (NTF-4): not built in this mock.">
            <Action disabled onClick={() => undefined}>
              Choose file
            </Action>
          </span>
        </PlainRow>
      </Group>
      <Group title="System">
        <Row id="n.os">
          <span class={`stm-notify-pill ${pill.cls}`}>
            <DeckIcon icon={pill.icon} size={ROW_ICON} />
            {pill.label}
          </span>
          {state === "denied" && (
            <Action onClick={() => pushToast("info", "Opened system notification settings")}>
              Open system settings
            </Action>
          )}
          {state === "prompt" && (
            <Action
              onClick={() => {
                notifPermission.value = "granted";
              }}
            >
              Allow notifications
            </Action>
          )}
        </Row>
      </Group>
    </>
  );
}
