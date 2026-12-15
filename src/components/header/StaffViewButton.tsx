"use client";

import { useAuth, useUser } from "@clerk/nextjs";
import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ROLE_LABELS, isStaffRole } from "@/lib/roles";
import { staffAdminModePath } from "@/lib/staffAdminMode";

const control = "inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 py-2 text-sm font-semibold text-accent hover:bg-accent/20 transition-colors disabled:opacity-50";

export function AdminViewControl({ exit = false }: { exit?: boolean }) {
  const { getToken } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function changeView() {
    setBusy(true);
    setError("");
    const change = () => fetch(staffAdminModePath, {
      method: "POST", body: exit ? "exit" : "enter", cache: "no-store", redirect: "error",
    });
    try {
      let response = await change().catch(() => null);
      if (!exit && response?.status !== 204) {
        // A private Vercel preview may need a fresh Clerk-signed session first.
        const token = await getToken({ skipCache: true });
        if (token) {
          const proof = await fetch("/api/staff-preview-session", {
            method: "POST", cache: "no-store", redirect: "error",
            headers: { Authorization: "Bearer " + token },
          });
          if (proof.ok) response = await change();
        }
      }
      if (response?.status !== 204) throw new Error("Couldn’t change views");
      // Fetch a fresh Staff layout and discard prefetched admin pages on exit.
      window.location.assign("/staff");
    } catch {
      setError(exit ? "Couldn’t exit Admin View. Try again." : "Couldn’t open Admin View. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="relative">
      <button type="button" className={control} disabled={busy} onClick={() => void changeView()}>
        {!exit && <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />}
        <span className="whitespace-nowrap">{busy ? "Switching…" : exit ? "Exit Admin View" : "Admin View"}</span>
      </button>
      {error && <p role="alert" className="absolute right-0 z-10 mt-2 w-52 rounded-lg border border-[var(--surface-border)] bg-primary p-2 text-xs">{error}</p>}
    </div>
  );
}

export function StaffViewButton() {
  const { isLoaded, user } = useUser();
  const role = user?.publicMetadata?.role;
  if (!isLoaded || !isStaffRole(role)) return null;
  if (role === "admin") return <AdminViewControl />;

  return (
    <Link href="/staff" className={control}>
      <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
      <span className="whitespace-nowrap">{ROLE_LABELS[role]} view</span>
    </Link>
  );
}
