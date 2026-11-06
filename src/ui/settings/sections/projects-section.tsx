import type { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import { writeRepoConfig, type RepoConfigKey } from "../../../host/repo-config-host";
import { getDesktopEnvironment } from "../../../lib/platform";
import { repositoryScans } from "../../../repositories/repositories-store";
import { loadRepoConfig, repoConfigs, setRepoConfig } from "../../../repo-config/repo-config-store";
import { Badge } from "../../controls/badge";
import { Button } from "../../controls/button";
import { CommitInput } from "../../controls/commit-input";
import { CommitTextarea } from "../../controls/commit-textarea";
import { ConfigRow } from "../../controls/config-row";
import { selectedProject } from "../settings-focus-store";

const OVERRIDE_LABEL = "Overridden on this machine";

/**
 * The repositories the rail knows, one entry per repository. Every checkout of a repository has
 * a scan of its own, so entries are deduped by the shared git directory and answer the primary
 * checkout: `.deck/config.json` is read and written there, never in a linked worktree.
 */
function repoRoots(): readonly string[] {
  const byRepository = new Map<string, string>();
  for (const scan of repositoryScans.value.values()) {
    if (scan.kind === "repository" && !byRepository.has(scan.key)) {
      byRepository.set(scan.key, scan.worktrees[0]?.path ?? scan.root);
    }
  }
  return [...byRepository.values()];
}

const baseName = (path: string): string => path.split("/").filter(Boolean).pop() ?? path;
const lines = (text: string): string[] =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");

/**
 * Per-repo `.deck/config.json`: what runs in a new worktree, which files it shares, and how
 * branches are named. The page reads the file when it opens and when the window regains focus,
 * and writes only the key that was edited. A key set in `config.local.json` shows here and
 * cannot be edited here.
 */
/** The settings section: the repository follows the picker. */
export function ProjectsSection() {
  return <ProjectsPage />;
}

/** The page itself; `repo` pins one repository (the gallery draws several states side by side). */
export function ProjectsPage({ repo: fixed }: { readonly repo?: string }) {
  const roots = repoRoots();
  const chosen = selectedProject.value;
  const repo = fixed ?? (chosen !== null && roots.includes(chosen) ? chosen : (roots[0] ?? null));
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (repo !== null) void loadRepoConfig(repo);
  }, [repo]);

  if (repo === null) {
    return <p className="cfg-row__desc">Add a repository to the rail to configure it.</p>;
  }
  const config = repoConfigs.value[repo];
  const broken = config !== undefined && config.effective === null;
  const effective = config?.effective ?? null;
  const origin = config?.origin ?? {};
  const windows = getDesktopEnvironment().platform === "windows";

  const save = async (key: RepoConfigKey, value: string[] | string): Promise<void> => {
    setSaveError(null);
    try {
      setRepoConfig(repo, await writeRepoConfig(repo, { [key]: value }));
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Not saved");
    }
  };
  const locked = (key: RepoConfigKey): boolean => broken || origin[key] === "local";
  /** A locked field is shown dimmed and cannot take focus; main refuses the write regardless. */
  const lockable = (key: RepoConfigKey, control: ComponentChildren) => (
    <div className={locked(key) ? "projects-locked" : undefined} inert={locked(key)}>
      {control}
    </div>
  );
  const badge = (key: RepoConfigKey) =>
    origin[key] === "local" ? <Badge variant="outline">{OVERRIDE_LABEL}</Badge> : undefined;

  return (
    <div className="settings-group__body" data-testid="projects-page">
      {roots.length > 1 && (
        <div role="group" aria-label="Repository" className="projects-repos">
          {roots.map((root) => (
            <Button
              key={root}
              size="sm"
              variant={root === repo ? "secondary" : "ghost"}
              aria-pressed={root === repo}
              title={root}
              onClick={() => (selectedProject.value = root)}
            >
              {baseName(root)}
            </Button>
          ))}
        </div>
      )}
      {config?.errors.map((error) => (
        <p role="alert" key={`${error.source}:${error.message}`} className="cfg-row__desc">
          {/* File-level messages already name their file; key-level ones do not. */}
          {error.message.startsWith("config")
            ? error.message
            : `${error.source === "local" ? "config.local.json" : "config.json"}: ${error.message}`}
        </p>
      ))}
      {saveError !== null && (
        <p role="alert" className="cfg-row__desc">
          {saveError}
        </p>
      )}
      <ConfigRow
        label="Setup"
        desc={windows ? "Setup runs on macOS and Linux" : "One command per line. Runs with sh"}
        note={badge("setup")}
      >
        {lockable(
          "setup",
          <CommitTextarea
            value={(effective?.setup ?? []).join("\n")}
            placeholder="npm ci"
            ariaLabel="Setup commands"
            onCommit={(text) => {
              if (!locked("setup")) void save("setup", lines(text));
            }}
          />,
        )}
      </ConfigRow>
      <ConfigRow
        label="Shared files"
        desc="One path or pattern per line"
        note={badge("sharedFiles")}
      >
        {lockable(
          "sharedFiles",
          <CommitTextarea
            value={(effective?.sharedFiles ?? []).join("\n")}
            placeholder=".env*"
            ariaLabel="Shared files"
            onCommit={(text) => {
              if (!locked("sharedFiles")) void save("sharedFiles", lines(text));
            }}
          />,
        )}
      </ConfigRow>
      <ConfigRow label="Branch prefix" note={badge("branchPrefix")}>
        {lockable(
          "branchPrefix",
          <CommitInput
            value={effective?.branchPrefix ?? ""}
            placeholder="feat/"
            ariaLabel="Branch prefix"
            allowEmpty
            onCommit={(text) => {
              if (!locked("branchPrefix")) void save("branchPrefix", text);
            }}
          />,
        )}
      </ConfigRow>
    </div>
  );
}
