import { useComputed } from "@preact/signals";
import { Button } from "../ui/controls/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/controls/dialog";
import { answerSetupTrust, pendingSetupTrust } from "./setup-trust-request";

const SOURCE_TAG = {
  shared: "from .deck/config.json",
  local: "from .deck/config.local.json",
  imported: "imported",
} as const;

/**
 * Asks before a repo's setup commands run. Shows exactly what main will run, in the order it
 * will run it. Closing the dialog any other way than Allow counts as Deny. Mounted once in the
 * app shell.
 */
export function SetupTrustDialog() {
  const pending = useComputed(() => pendingSetupTrust.value);
  const entry = pending.value;
  return (
    <Dialog
      open={entry !== null}
      onOpenChange={(open: boolean) => {
        if (!open) answerSetupTrust(false);
      }}
    >
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        {entry !== null && (
          <>
            <DialogHeader>
              <DialogTitle>Run this repo&apos;s setup?</DialogTitle>
              <DialogDescription>
                {entry.request.root} · {SOURCE_TAG[entry.request.source]}
              </DialogDescription>
            </DialogHeader>
            <pre
              data-testid="setup-trust-commands"
              className="max-h-48 overflow-auto rounded-(--radius-control) bg-(--state-hover-bg) p-(--space-8) font-mono text-code"
            >
              {entry.request.commands.join("\n")}
            </pre>
            <DialogFooter>
              <Button variant="outline" onClick={() => answerSetupTrust(false)}>
                Deny
              </Button>
              <Button onClick={() => answerSetupTrust(true)}>Allow</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
