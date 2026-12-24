/**
 * The pending "allow this repo's setup?" question. One at a time per window: the dialog mounted
 * in the app shell reads this signal, and `confirmSetupTrust` resolves when the owner answers.
 */
import { signal } from "@preact/signals";

export interface SetupTrustRequest {
  readonly runId: string;
  readonly root: string;
  readonly commands: readonly string[];
  readonly source: "shared" | "local" | "imported";
}

interface Pending {
  readonly request: SetupTrustRequest;
  readonly resolve: (allow: boolean) => void;
}

export const pendingSetupTrust = signal<Pending | null>(null);
const queue: Pending[] = [];

export function confirmSetupTrust(request: SetupTrustRequest): Promise<boolean> {
  return new Promise((resolve) => {
    const entry = { request, resolve };
    if (pendingSetupTrust.value === null) pendingSetupTrust.value = entry;
    else queue.push(entry);
  });
}

export function answerSetupTrust(allow: boolean): void {
  const current = pendingSetupTrust.value;
  pendingSetupTrust.value = queue.shift() ?? null;
  current?.resolve(allow);
}
