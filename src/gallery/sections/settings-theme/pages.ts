import type { ComponentType } from "preact";
import { AppearancePage } from "./page-appearance";
import { NotificationsPage } from "./page-notifications";
import { ProjectsPage } from "./page-projects";
import { ShortcutsPage } from "./page-shortcuts";
import { TypographyPage } from "./page-typography";
import type { PageId } from "./state";

export const PAGE_COMPONENTS: Readonly<Record<PageId, ComponentType>> = {
  appearance: AppearancePage,
  typography: TypographyPage,
  notifications: NotificationsPage,
  shortcuts: ShortcutsPage,
  projects: ProjectsPage,
};
