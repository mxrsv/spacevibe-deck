import { accountInitial } from "../../account/account-display";
import type { AccountState } from "../../host/account-host";

/**
 * The account's avatar: one letter on a quiet square. Drawn, never fetched —
 * the renderer gains no network origin for an image (spec D5).
 */
export function AccountChip({ account }: { readonly account: AccountState }) {
  if (account.status !== "signed-in") {
    return null;
  }
  return (
    <span class="account-chip" aria-hidden="true">
      {accountInitial(account)}
    </span>
  );
}
