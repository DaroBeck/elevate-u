"use client";

import { useUser } from "@clerk/nextjs";
import {
  CreditCard,
  Crown,
  ExternalLink,
  Moon,
  Sparkles,
  Sun,
  User as UserIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import {
  createBillingPortalSession,
  getBillingSnapshot,
  updateEmailPrefs,
} from "@/app/settings/actions";
import type { BillingInfo } from "@/lib/billing";
import {
  membershipFromMetadata,
  TIER_LABELS,
  type MembershipTier,
} from "@/lib/membership";

/* These render INSIDE Clerk's "Manage account" modal, whose card is always
   dark (#0b0b1a). Styling therefore uses fixed light-on-dark colors, not the
   app's theme-aware tokens (which flip and would go unreadable here). */

type EmailPrefs = { product: boolean; progress: boolean; marketing: boolean };

const DEFAULT_PREFS: EmailPrefs = {
  product: true,
  progress: true,
  marketing: false,
};

function parsePrefs(value: unknown): EmailPrefs {
  if (!value || typeof value !== "object") return DEFAULT_PREFS;
  const v = value as Record<string, unknown>;
  return {
    product: v.product !== false,
    progress: v.progress !== false,
    marketing: v.marketing === true,
  };
}

function formatMoney(minor: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  }).format(minor / 100);
}

function formatDate(seconds: number) {
  return new Date(seconds * 1000).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/* ------------------------------ primitives ------------------------------ */

function PageHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-6 border-b border-white/10 pb-4">
      <h1 className="text-lg font-bold text-[#f5f5f7]">{title}</h1>
      <p className="mt-1 text-sm text-[#9aa0b4]">{subtitle}</p>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
        checked ? "bg-[#4a9eff]" : "bg-white/20"
      }`}
    >
      <span
        className={`absolute left-0 top-1 size-5 rounded-full bg-white transition-transform ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

/* ------------------------------ Appearance ------------------------------ */

export function AppearanceProfilePage() {
  return (
    <div>
      <PageHeading
        title="Appearance & notifications"
        subtitle="Theme and email preferences for ElevateU."
      />
      <ThemeSection />
      <div className="mt-8">
        <EmailPrefsSection />
      </div>
    </div>
  );
}

function ThemeSection() {
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  useEffect(() => {
    const saved = document.documentElement.dataset.theme;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved === "light") setTheme("light");
  }, []);

  function apply(next: "light" | "dark") {
    setTheme(next);
    // Instant switch for this page…
    document.documentElement.setAttribute("data-theme", next);
    // …and persist in a cookie so SSR applies it on future loads (no flash).
    // eslint-disable-next-line react-hooks/immutability
    document.cookie = `elevateu-theme=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <div>
      <p className="text-sm font-semibold text-[#f5f5f7]">Theme</p>
      <p className="mb-3 text-xs text-[#9aa0b4]">
        Choose how ElevateU looks on this device.
      </p>
      <div className="inline-flex rounded-full border border-white/10 bg-white/5 p-1">
        {(
          [
            { id: "dark", label: "Dark", icon: Moon },
            { id: "light", label: "Light", icon: Sun },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => apply(id)}
            aria-pressed={theme === id}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              theme === id
                ? "bg-[#4a9eff] text-white"
                : "text-[#9aa0b4] hover:text-[#f5f5f7]"
            }`}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function EmailPrefsSection() {
  const { user } = useUser();
  const initial = parsePrefs(user?.publicMetadata?.emailPrefs);
  const [prefs, setPrefs] = useState(initial);
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const dirty =
    prefs.product !== initial.product ||
    prefs.progress !== initial.progress ||
    prefs.marketing !== initial.marketing;

  function set(key: keyof EmailPrefs, value: boolean) {
    setSaved(false);
    setPrefs((p) => ({ ...p, [key]: value }));
  }

  function save() {
    startTransition(async () => {
      const res = await updateEmailPrefs(prefs);
      if (res.ok) {
        setSaved(true);
        await user?.reload();
      }
    });
  }

  const rows: { key: keyof EmailPrefs; label: string; hint: string }[] = [
    {
      key: "product",
      label: "Product updates",
      hint: "New subjects, features and important account notices.",
    },
    {
      key: "progress",
      label: "Progress & reminders",
      hint: "Study streaks, XP milestones and revision nudges.",
    },
    {
      key: "marketing",
      label: "Offers & promotions",
      hint: "Occasional discounts and membership deals.",
    },
  ];

  return (
    <div>
      <p className="text-sm font-semibold text-[#f5f5f7]">Email notifications</p>
      <p className="mb-4 text-xs text-[#9aa0b4]">
        Pick which emails you&apos;d like to receive.
      </p>
      <div className="space-y-4">
        {rows.map((row) => (
          <div key={row.key} className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#f5f5f7]">{row.label}</p>
              <p className="text-xs text-[#9aa0b4]">{row.hint}</p>
            </div>
            <Toggle
              checked={prefs[row.key]}
              onChange={(v) => set(row.key, v)}
              label={row.label}
            />
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={!dirty || pending}
          className="inline-flex min-h-10 items-center justify-center rounded-full bg-[#4a9eff] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4a9eff]/90 disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save preferences"}
        </button>
        {saved && !dirty && (
          <span className="text-sm text-[#4a9eff]">Saved ✓</span>
        )}
      </div>
    </div>
  );
}

/* ------------------------------ Membership ------------------------------ */

const TIER_ICON: Record<MembershipTier, typeof Sparkles> = {
  free: Sparkles,
  novice: UserIcon,
  master: Crown,
};

// Shared client cache so Membership + Billing pages don't each hit Stripe.
function useBilling() {
  const [billing, setBilling] = useState<BillingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    getBillingSnapshot()
      .then((b) => active && setBilling(b))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);
  return { billing, loading };
}

export function MembershipProfilePage() {
  const { user } = useUser();
  const tier = membershipFromMetadata(user?.publicMetadata).tier;
  const { billing, loading } = useBilling();
  const sub = billing?.subscription ?? null;
  const Icon = TIER_ICON[tier];
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState("");

  function openPortal() {
    setNotice("");
    startTransition(async () => {
      const res = await createBillingPortalSession();
      if (res.ok && res.url) window.location.href = res.url;
      else setNotice(res.message ?? "Couldn't open billing.");
    });
  }

  const renews = sub?.currentPeriodEnd ? formatDate(sub.currentPeriodEnd) : null;

  return (
    <div>
      <PageHeading
        title="Membership"
        subtitle="Your current plan and billing."
      />
      <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-full bg-[#4a9eff]/15 text-[#4a9eff]">
              <Icon className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-[#9aa0b4]">
                Current plan
              </p>
              <p className="text-lg font-bold text-[#f5f5f7]">
                {TIER_LABELS[tier]}
              </p>
            </div>
          </div>
          {sub?.amount != null && sub.interval && (
            <div className="text-right">
              <p className="text-lg font-bold text-[#f5f5f7]">
                {formatMoney(sub.amount, sub.currency)}
              </p>
              <p className="text-xs text-[#9aa0b4]">
                per {sub.interval === "year" ? "year" : "month"}
              </p>
            </div>
          )}
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-[#9aa0b4]">Loading billing…</p>
        ) : sub ? (
          <p className="mt-4 text-sm text-[#9aa0b4]">
            {sub.status === "trialing" && !sub.cancelAtPeriodEnd
              ? `Free trial${renews ? ` until ${renews}, then your first payment` : ""}. Downloads and exports unlock once your plan starts.`
              : sub.cancelAtPeriodEnd
              ? `Your plan is set to cancel${renews ? ` on ${renews}` : ""}. You'll keep access until then.`
              : renews
                ? `Renews on ${renews}.`
                : `Status: ${sub.status}.`}
          </p>
        ) : (
          tier === "free" && (
            <p className="mt-4 text-sm text-[#9aa0b4]">
              You&apos;re on the free plan. Upgrade to unlock all revision notes,
              topical questions, flashcards and more.
            </p>
          )
        )}

        {notice && (
          <p className="mt-4 rounded-xl border border-[#ffd700]/30 bg-[#ffd700]/5 px-4 py-3 text-sm text-[#9aa0b4]">
            {notice}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/memberships"
            className="inline-flex min-h-10 items-center justify-center rounded-full bg-[#4a9eff] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4a9eff]/90"
          >
            {tier === "master" ? "Compare plans" : "Upgrade plan"}
          </Link>
          {sub && (
            <button
              type="button"
              onClick={openPortal}
              disabled={pending}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-white/20 px-5 py-2 text-sm font-semibold text-[#f5f5f7] transition-colors hover:bg-white/5 disabled:opacity-50"
            >
              {pending ? "Opening…" : "Manage billing"}
              <ExternalLink className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {sub && (
          <p className="mt-3 text-xs text-[#9aa0b4]">
            Change your billing cycle, update your card or cancel from the secure
            Stripe billing portal.
          </p>
        )}
      </div>
    </div>
  );
}

/* --------------------------- Payment history --------------------------- */

export function BillingProfilePage() {
  const { billing, loading } = useBilling();
  const invoices = billing?.invoices ?? [];

  return (
    <div>
      <PageHeading
        title="Payment history"
        subtitle="Your past ElevateU invoices."
      />
      {loading ? (
        <p className="text-sm text-[#9aa0b4]">Loading payments…</p>
      ) : invoices.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-white/5 py-8 text-center">
          <CreditCard className="size-8 text-[#9aa0b4]" aria-hidden="true" />
          <p className="mt-3 max-w-xs text-sm text-[#9aa0b4]">
            No payments yet. Your invoices will appear here once you start a paid
            membership.
          </p>
          <Link
            href="/memberships"
            className="mt-5 inline-flex min-h-10 items-center rounded-full bg-[#4a9eff] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4a9eff]/90"
          >
            View memberships
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-[#9aa0b4]">
                <th className="py-2 pr-4 font-medium">Date</th>
                <th className="py-2 pr-4 font-medium">Amount</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-0 text-right font-medium">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 pr-4 text-[#f5f5f7]">
                    {formatDate(inv.created)}
                  </td>
                  <td className="py-3 pr-4 text-[#f5f5f7]">
                    {formatMoney(inv.amountPaid, inv.currency)}
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={inv.status} />
                  </td>
                  <td className="py-3 pr-0 text-right">
                    {inv.url ? (
                      <a
                        href={inv.url}
                        className="inline-flex items-center gap-1 text-[#4a9eff] hover:underline"
                      >
                        View
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-[#9aa0b4]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string | null }) {
  const paid = status === "paid";
  const label = status
    ? status.charAt(0).toUpperCase() + status.slice(1)
    : "Unknown";
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
        paid
          ? "bg-emerald-500/15 text-emerald-400"
          : "bg-[#ffd700]/15 text-[#ffd700]"
      }`}
    >
      {label}
    </span>
  );
}
