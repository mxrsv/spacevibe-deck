/**
 * The script a worktree setup runs, frozen at the moment it was read.
 *
 * Main hashes these exact bytes, shows the owner these exact commands, writes
 * them to a private run file, and later runs that file. Nothing re-reads the
 * repo's config in between, so editing `.deck/config.json` after the prompt
 * cannot change what runs. The renderer never sends commands or hashes back: it
 * names a run id main issued.
 */
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { SetupSource } from "./setup-trust-store";

export function buildSnapshot(commands: readonly string[]): { script: string; hash: string } {
  const script = `set -e\n${commands.join("\n")}\n`;
  return { script, hash: createHash("sha256").update(script).digest("hex") };
}

export type RunState = "pending" | "allowed" | "spawned";

export interface SetupRun {
  readonly id: string;
  readonly root: string;
  readonly worktreePath: string;
  readonly commands: readonly string[];
  readonly hash: string;
  readonly source: SetupSource;
  readonly file: string;
  state: RunState;
}

export interface RunRegistry {
  register(input: {
    root: string;
    worktreePath: string;
    commands: readonly string[];
    source: SetupSource;
    allowed: boolean;
  }): Promise<SetupRun>;
  get(id: unknown): SetupRun | undefined;
  /** Pending -> allowed, once. */
  allow(id: unknown): SetupRun | null;
  /** Drops a pending run and its file. */
  deny(id: unknown): Promise<SetupRun | null>;
  /**
   * Single use: an allowed run becomes spawned, and only if the file still hashes to what was
   * trusted. Anything else (unknown, pending, reused, tampered) is null and nothing may spawn.
   */
  take(id: unknown): Promise<SetupRun | null>;
}

export function createRunRegistry(runsDir: string): RunRegistry {
  const runs = new Map<string, SetupRun>();
  const lookup = (id: unknown): SetupRun | undefined =>
    typeof id === "string" ? runs.get(id) : undefined;

  return {
    async register({ root, worktreePath, commands, source, allowed }) {
      const { script, hash } = buildSnapshot(commands);
      const id = randomUUID();
      const file = path.join(runsDir, `${id}.sh`);
      await fs.mkdir(runsDir, { recursive: true, mode: 0o700 });
      await fs.writeFile(file, script, { mode: 0o600, flag: "wx" });
      const run: SetupRun = {
        id,
        root,
        worktreePath,
        commands: [...commands],
        hash,
        source,
        file,
        state: allowed ? "allowed" : "pending",
      };
      runs.set(id, run);
      return run;
    },
    get: lookup,
    allow(id) {
      const run = lookup(id);
      if (run === undefined || run.state !== "pending") return null;
      run.state = "allowed";
      return run;
    },
    async deny(id) {
      const run = lookup(id);
      if (run === undefined || run.state !== "pending") return null;
      runs.delete(run.id);
      await fs.rm(run.file, { force: true });
      return run;
    },
    async take(id) {
      const run = lookup(id);
      if (run === undefined || run.state !== "allowed") return null;
      run.state = "spawned";
      try {
        const bytes = await fs.readFile(run.file, "utf8");
        const actual = createHash("sha256").update(bytes).digest("hex");
        if (actual !== run.hash) return null;
      } catch {
        return null;
      }
      return run;
    },
  };
}
