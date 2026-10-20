import type { AccountPlan, AccountState } from "../host/account-host";

type SignedIn = Extract<AccountState, { status: "signed-in" }>;

const PLAN_LABELS: Readonly<Record<AccountPlan, string>> = { free: "Free", pro: "Pro" };

export function planLabel(plan: AccountPlan): string {
  return PLAN_LABELS[plan];
}

/**
 * The avatar letter: the first character of the name, else of the email. Read
 * by code point, not by index, so a name opening with an astral character is
 * not cut in half. No remote image is ever fetched (spec D5).
 */
export function accountInitial(account: SignedIn): string {
  const source = account.name ?? account.email;
  const [first] = Array.from(source.trim());
  return (first ?? "?").toUpperCase();
}
