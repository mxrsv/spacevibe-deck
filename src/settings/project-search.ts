/**
 * Search terms for the Projects page. Its fields are per-repo `.deck` config, not `Settings`
 * keys, so the registry-keyed search cannot see them: this is their one source, read by the
 * Settings nav and by Command Settings.
 */
export const PROJECTS_AREA_ID = "projects" as const;

const PROJECT_TERMS: readonly string[] = [
  "projects",
  "project",
  "repo",
  "repository",
  "setup",
  "setup script",
  "worktree",
  "shared files",
  "env",
  "branch prefix",
  "prefix",
  ".deck",
  "config.json",
];

/** Every word of the query appears in the page's name or one of its field terms. */
export function matchesProjectsPage(words: readonly string[]): boolean {
  if (words.length === 0) return false;
  const haystack = PROJECT_TERMS.join(" ").toLowerCase();
  return words.every((word) => haystack.includes(word.toLowerCase()));
}
