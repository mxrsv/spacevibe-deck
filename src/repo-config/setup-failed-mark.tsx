import { RailStatusMark } from "../ui/controls/rail-status-mark";
import { repoConfigEnabled } from "./repo-config-enabled";
import { setupFailed } from "./setup-outcomes-store";

/** The error dot a checkout wears after its setup failed; it clears when Re-run succeeds. */
export function SetupFailedMark({ path }: { readonly path: string | null }) {
  if (path === null || !repoConfigEnabled() || !setupFailed(path)) return null;
  return (
    <span
      role="img"
      aria-label="Setup failed"
      title="Setup failed"
      className="inline-flex shrink-0"
    >
      <RailStatusMark state="failed" />
    </span>
  );
}
