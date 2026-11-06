/**
 * What the owner has allowed to run, and how each worktree's last setup ended.
 *
 * Main-only: `repo-setup.json` is not in the renderer's store allowlist, and the
 * repo can never write it. A grant is keyed on the repo's real root plus the
 * sha256 of the exact script, so editing one line asks again. An unreadable file
 * is write-locked (JsonStore): Allow then applies to that one run only, and the
 * caller learns the choice was not remembered.
 */
import path from "node:path";
import { JsonStore } from "../store";

export type SetupSource = "shared" | "local" | "imported";
export type SetupOutcomeState = "running" | "ok" | "failed" | "denied";

export interface SetupOutcome {
  readonly state: SetupOutcomeState;
  readonly exitCode?: number;
  readonly at: number;
}

interface TrustRecord {
  readonly source: SetupSource;
  readonly at: number;
}

type TrustTable = Record<string, Record<string, TrustRecord>>;

export const TRUST_FILE = "repo-setup.json";

export interface SetupTrustStore {
  isTrusted(root: string, hash: string): Promise<boolean>;
  /** Persisted false when the store is write-locked; the grant then covers one run. */
  trust(root: string, hash: string, source: SetupSource): Promise<{ persisted: boolean }>;
  setOutcome(worktreePath: string, outcome: SetupOutcome): void;
  outcomes(): Promise<Record<string, SetupOutcome>>;
}

export function createSetupTrustStore(
  userData: string,
  now: () => number = Date.now,
): SetupTrustStore {
  const store = new JsonStore(path.join(userData, TRUST_FILE));
  const live = new Map<string, SetupOutcome>();
  let seeded = false;

  async function ready(): Promise<boolean> {
    const state = await store.load();
    if (state.state === "ready" && !seeded) {
      seeded = true;
      const saved = store.get<Record<string, SetupOutcome>>("outcomes") ?? {};
      for (const [key, value] of Object.entries(saved)) if (!live.has(key)) live.set(key, value);
    }
    return state.state === "ready";
  }

  return {
    async isTrusted(root, hash) {
      if (!(await ready())) return false;
      const table = store.get<TrustTable>("trust") ?? {};
      return Object.hasOwn(table, root) && Object.hasOwn(table[root], hash);
    },
    async trust(root, hash, source) {
      if (!(await ready())) return { persisted: false };
      const table = store.get<TrustTable>("trust") ?? {};
      store.set("trust", {
        ...table,
        [root]: { ...(table[root] ?? {}), [hash]: { source, at: now() } },
      });
      await store.save();
      return { persisted: true };
    },
    setOutcome(worktreePath, outcome) {
      live.set(worktreePath, outcome);
      void ready()
        .then((ok) => {
          if (!ok) return;
          store.set("outcomes", Object.fromEntries(live));
          return store.save();
        })
        .catch(() => undefined);
    },
    async outcomes() {
      await ready();
      return Object.fromEntries(live);
    },
  };
}
