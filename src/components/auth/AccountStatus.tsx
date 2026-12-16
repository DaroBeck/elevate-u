"use client";

import { useAuth } from "@clerk/nextjs";
import { createContext, useContext, type ReactNode } from "react";

// "off": accounts aren't configured, so nothing is held back for a free account.
// "loading": Clerk hasn't answered yet; treat it like "signed-in" to avoid a flash of locks.
export type AccountStatus = "off" | "loading" | "visitor" | "signed-in";

const AccountStatusContext = createContext<AccountStatus>("off");

export function AccountStatusProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  return enabled ? <WithClerk>{children}</WithClerk>
    : <AccountStatusContext.Provider value="off">{children}</AccountStatusContext.Provider>;
}

// Only rendered inside ClerkProvider (enabled === isClerkConfigured).
function WithClerk({ children }: { children: ReactNode }) {
  const { isLoaded, userId } = useAuth();
  return <AccountStatusContext.Provider value={!isLoaded ? "loading" : userId ? "signed-in" : "visitor"}>{children}</AccountStatusContext.Provider>;
}

export function useAccountStatus() {
  return useContext(AccountStatusContext);
}
