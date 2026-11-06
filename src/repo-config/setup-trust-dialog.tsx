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
import { answerSetupTrust, pendingSetupTrust, type SetupTrustRequest } from "./setup-trust-request";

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
      <DialogContent showCloseButton={false}>
        {entry !== null && (
          <SetupTrustContent request={entry.request} onAnswer={answerSetupTrust} />
        )}
      </DialogContent>
    </Dialog>
  );
}

/** The question itself, without the modal around it (the gallery draws it on its own). */
export function SetupTrustContent({
  request,
  onAnswer,
}: {
  readonly request: SetupTrustRequest;
  readonly onAnswer: (allow: boolean) => void;
}) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>Run this repo&apos;s setup?</DialogTitle>
        <DialogDescription>
          {request.root} · {SOURCE_TAG[request.source]}
        </DialogDescription>
      </DialogHeader>
      <pre data-testid="setup-trust-commands" className="setup-trust__commands">
        {request.commands.join("\n")}
      </pre>
      <DialogFooter>
        <Button variant="outline" onClick={() => onAnswer(false)}>
          Deny
        </Button>
        <Button onClick={() => onAnswer(true)}>Allow</Button>
      </DialogFooter>
    </>
  );
}
