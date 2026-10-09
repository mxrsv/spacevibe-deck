/** The `<settings>.deck-hooks.lock` file that serializes Deck's edits of a user's hook config. */
import fs, { type FileHandle } from "node:fs/promises";

/**
 * A merge holds the lock for milliseconds. A lock this old was left by a process that died
 * between open and unlink, and would otherwise fail every later registration until the user
 * deleted it by hand.
 */
export const STALE_HOOKS_LOCK_MS = 30_000;

function errorCode(error: unknown): string | undefined {
  return (error as NodeJS.ErrnoException).code;
}

/**
 * Create the lock exclusively. A lock older than `STALE_HOOKS_LOCK_MS` is removed and taken
 * once; a live one, or a second collision, surfaces the original EEXIST.
 */
export async function openHooksLock(lockPath: string): Promise<FileHandle> {
  try {
    return await fs.open(lockPath, "wx", 0o600);
  } catch (error) {
    if (errorCode(error) !== "EEXIST") throw error;
    let ageMs: number;
    try {
      ageMs = Date.now() - (await fs.stat(lockPath)).mtimeMs;
    } catch (statError) {
      // Released between our open and stat: the lock is free, so try to take it once more.
      if (errorCode(statError) === "ENOENT") return fs.open(lockPath, "wx", 0o600);
      throw statError;
    }
    if (ageMs <= STALE_HOOKS_LOCK_MS) throw error;
    try {
      await fs.unlink(lockPath);
    } catch (unlinkError) {
      if (errorCode(unlinkError) !== "ENOENT") throw unlinkError;
    }
    return fs.open(lockPath, "wx", 0o600);
  }
}
