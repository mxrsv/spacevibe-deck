/**
 * Reads a repository's Deck config: `.deck/config.json` (committed, shared) and
 * `.deck/config.local.json` (gitignored, this machine). A local key overrides
 * the shared one.
 *
 * Both files are repo-controlled input. They are read through `resolveInsideRoot`
 * so a symlinked `.deck/` cannot point the read outside the repo, and a file that
 * cannot be parsed makes `effective` null: nothing may run from a config Deck
 * could not read whole.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { resolveInsideRoot } from "../fs/path-guard";
import { checkBranchPrefix, type RefFormatRunner } from "./branch-prefix";

export const CONFIG_DIR = ".deck";
export const SHARED_FILE = "config.json";
export const LOCAL_FILE = "config.local.json";
const MAX_CONFIG_BYTES = 256 * 1024;

export const CONFIG_KEYS = ["setup", "sharedFiles", "branchPrefix"] as const;
export type ConfigKey = (typeof CONFIG_KEYS)[number];
export type ConfigSource = "shared" | "local";

export interface EffectiveRepoConfig {
  readonly setup: readonly string[];
  readonly sharedFiles: readonly string[];
  readonly branchPrefix: string;
}

export interface RepoConfigError {
  readonly source: ConfigSource;
  readonly message: string;
}

export interface RepoConfig {
  /** The parsed file, unknown keys included; null when absent or unreadable. */
  readonly shared: Readonly<Record<string, unknown>> | null;
  readonly local: Readonly<Record<string, unknown>> | null;
  /** Null when a file is unreadable or malformed: nothing may run from it. */
  readonly effective: EffectiveRepoConfig | null;
  /** Which file each present key came from. */
  readonly origin: Readonly<Partial<Record<ConfigKey, ConfigSource>>>;
  readonly errors: readonly RepoConfigError[];
}

export interface LoadedFile {
  readonly data: Record<string, unknown> | null;
  readonly error: string | null;
}

export async function loadConfigFile(root: string, name: string): Promise<LoadedFile> {
  const target = path.join(root, CONFIG_DIR, name);
  try {
    await fs.lstat(target);
  } catch {
    return { data: null, error: null };
  }
  const resolved = resolveInsideRoot(root, target);
  if (resolved === null) return { data: null, error: `${name} resolves outside the repository` };
  try {
    const stats = await fs.stat(resolved);
    if (!stats.isFile() || stats.size > MAX_CONFIG_BYTES) {
      return { data: null, error: `${name} is not a readable config file` };
    }
    const parsed: unknown = JSON.parse(await fs.readFile(resolved, "utf8"));
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return { data: null, error: `${name} must contain a JSON object` };
    }
    return { data: parsed as Record<string, unknown>, error: null };
  } catch (error) {
    const detail = error instanceof SyntaxError ? error.message : "could not be read";
    return { data: null, error: `${name}: ${detail}` };
  }
}

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

/** The keys of one file that pass validation, plus one message per rejected key. */
async function validKeys(
  data: Record<string, unknown>,
  source: ConfigSource,
  run: RefFormatRunner | undefined,
): Promise<{ values: Partial<EffectiveRepoConfig>; errors: RepoConfigError[] }> {
  const values: { -readonly [K in keyof EffectiveRepoConfig]?: EffectiveRepoConfig[K] } = {};
  const errors: RepoConfigError[] = [];
  for (const key of ["setup", "sharedFiles"] as const) {
    if (!(key in data)) continue;
    if (isStringList(data[key])) values[key] = data[key];
    else errors.push({ source, message: `${key} must be a list of strings` });
  }
  if ("branchPrefix" in data) {
    const check = await checkBranchPrefix(data.branchPrefix, run);
    if (check.ok) values.branchPrefix = data.branchPrefix as string;
    else errors.push({ source, message: check.reason });
  }
  return { values, errors };
}

export async function readRepoConfig(root: string, run?: RefFormatRunner): Promise<RepoConfig> {
  const [shared, local] = await Promise.all([
    loadConfigFile(root, SHARED_FILE),
    loadConfigFile(root, LOCAL_FILE),
  ]);
  const errors: RepoConfigError[] = [];
  if (shared.error) errors.push({ source: "shared", message: shared.error });
  if (local.error) errors.push({ source: "local", message: local.error });
  if (shared.error || local.error) {
    return { shared: shared.data, local: local.data, effective: null, origin: {}, errors };
  }
  const merged: { -readonly [K in keyof EffectiveRepoConfig]?: EffectiveRepoConfig[K] } = {};
  const origin: Partial<Record<ConfigKey, ConfigSource>> = {};
  for (const [source, file] of [
    ["shared", shared.data],
    ["local", local.data],
  ] as const) {
    if (file === null) continue;
    const checked = await validKeys(file, source, run);
    errors.push(...checked.errors);
    for (const key of CONFIG_KEYS) {
      if (key in checked.values) {
        Object.assign(merged, { [key]: checked.values[key] });
        origin[key] = source;
      }
    }
  }
  return {
    shared: shared.data,
    local: local.data,
    effective: {
      setup: merged.setup ?? [],
      sharedFiles: merged.sharedFiles ?? [],
      branchPrefix: merged.branchPrefix ?? "",
    },
    origin,
    errors,
  };
}
