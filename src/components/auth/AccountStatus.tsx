"use client";

import { useAuth, useUser } from "@clerk/nextjs";
import { accountSubjectPaths } from "@/lib/subjectLimits";
import { createContext, useContext, useMemo, type ReactNode } from "react";

// "off": accounts aren't configured, so nothing is held back for a free account.
// "loading": Clerk hasn't answered yet; treat it like "signed-in" to avoid a flash of locks.
export type AccountStatus = "off" | "loading" | "visitor" | "signed-in";

const AccountSubjectsContext = createContext<readonly string[]>([]);
const AccountStatusContext = createContext<AccountStatus>("off");
const AccountOwnerContext = createContext<string | null>("visitor");

export function AccountStatusProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  return enabled ? <WithClerk>{children}</WithClerk>
    : <AccountStatusContext.Provider value="off">{children}</AccountStatusContext.Provider>;
}

// Only rendered inside ClerkProvider (enabled === isClerkConfigured).
function WithClerk({ children }: { children: ReactNode }) {
  const { isLoaded, userId } = useAuth();
  const {user} = useUser();
  const metadata = user?.publicMetadata?.subjects;
  const paths = useMemo(()=>accountSubjectPaths(metadata),[metadata]);
  return <AccountStatusContext.Provider value={!isLoaded ? "loading" : userId ? "signed-in" : "visitor"}><AccountSubjectsContext.Provider value={paths}><AccountOwnerContext.Provider value={isLoaded ? userId ?? "visitor" : null}>{children}</AccountOwnerContext.Provider></AccountSubjectsContext.Provider></AccountStatusContext.Provider>;
}

export function useAccountStatus() {
  return useContext(AccountStatusContext);
}

export function useAccountOwner() { return useContext(AccountOwnerContext); }

export function useAccountSubjectPaths() { return useContext(AccountSubjectsContext); }
