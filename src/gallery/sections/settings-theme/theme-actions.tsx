import { Action, Group } from "../settings-redesign/primitives";
import { Row } from "./rows";
import { ThemeImportMenu } from "./theme-import-menu";
import { STARTER_NAME } from "./theme-io";
import { startEditing } from "./theme-editor-state";
import { activeTheme, confirmRequest, pushToast, removeTheme, setPref, upsertTheme } from "./state";
import { duplicateTheme } from "./themes";

/** THM-7/8/9 actions on the selected theme, as rows so search and deep links reach them. */
export function ThemeActions() {
  const theme = activeTheme.value;

  const askDelete = (): void => {
    confirmRequest.value = {
      title: `Delete ${theme.name}?`,
      body: "This removes the theme from this device.",
      lists: [
        `The theme file and all ${Object.keys(theme.ui).length} chrome colours`,
        "Any pick of it as your light or dark theme (those go back to the default)",
      ],
      confirmLabel: "Delete theme",
      danger: true,
      onConfirm: () => removeTheme(theme.id),
    };
  };

  const copy = (): void => {
    const next = duplicateTheme(theme);
    upsertTheme(next);
    setPref("theme.id", next.id);
  };

  return (
    <Group title="Your themes">
      <Row id="theme.editor">
        <span
          title={
            theme.builtIn
              ? "Built-in themes are read-only: this opens an editable copy"
              : "Edit this theme"
          }
        >
          <Action label={`Edit tokens of ${theme.name}`} onClick={() => startEditing(theme)}>
            Edit tokens
          </Action>
        </span>
        <Action onClick={copy}>Duplicate</Action>
        {!theme.builtIn && (
          <Action danger onClick={askDelete}>
            Delete
          </Action>
        )}
      </Row>
      <Row id="theme.export">
        <Action onClick={() => pushToast("success", `Exported ${theme.id}.json`)}>Export</Action>
        <Action onClick={() => pushToast("success", `Saved ${STARTER_NAME}`)}>
          Download starter
        </Action>
      </Row>
      <Row id="theme.import">
        <ThemeImportMenu />
      </Row>
    </Group>
  );
}
