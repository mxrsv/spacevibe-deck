import { reportPersistError } from "../../chrome/events";
import { available as externalAppsAvailable, openInApp } from "../../host/external-apps-host";
import { externalAppLabel } from "../../lib/link-target";
import { externalAppChoices } from "../../links/external-app-choices";
import { externalAppsScanned, installedExternalApps } from "../../links/external-apps-store";
import { settings, updateSettings } from "../../settings/settings-store";
import { ExternalAppButton } from "../toolbar/external-app-button";

/**
 * "Open in" for the file on the dock (MPR-5, `dock.js:250`): the toolbar's split button, whose
 * icon is the chosen app's own (P18) and whose caret picks the app, aimed at the file instead of
 * the folder. It reads the same scan and the same `externalAppId` setting as the toolbar, so the
 * two cannot disagree about which app a path opens in. Absent where no app is installed or the
 * host cannot answer.
 */
export function DockFileOpenIn({ path }: { readonly path: string }) {
  const appId = settings.value.externalAppId;
  return (
    <ExternalAppButton
      choices={
        externalAppsAvailable && externalAppsScanned.value
          ? externalAppChoices(installedExternalApps.value, true)
          : []
      }
      selected={appId}
      workspacePath={path}
      onOpen={() => {
        void openInApp({ appId, path, isDirectory: false, line: 1, column: 1 }).catch(
          (error: unknown) => {
            reportPersistError(`Couldn't open ${externalAppLabel(appId)}: ${String(error)}`);
          },
        );
      }}
      onSelect={(externalAppId) => {
        updateSettings({ externalAppId });
      }}
    />
  );
}
