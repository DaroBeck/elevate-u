import { Briefcase, Camera, MessageCircle, Music2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { levelNav, secondaryMenu } from "@/lib/navigation";

const companyLinks = secondaryMenu.filter((item) =>
  ["/about", "/contact", "/faq", "/support", "/suggestions", "/news"].includes(
    item.href,
  ),
);

// Placeholder icons — lucide-react no longer ships brand/logo glyphs, so
// these stand in for Instagram/TikTok/LinkedIn/Reddit until real brand
// icons or account links are ready.
const socialLinks: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Instagram", href: "https://instagram.com", icon: Camera },
  { label: "TikTok", href: "https://tiktok.com", icon: Music2 },
  { label: "LinkedIn", href: "https://linkedin.com", icon: Briefcase },
  { label: "Reddit", href: "https://reddit.com", icon: MessageCircle },
];

export function Footer() {
  return (
    <footer className="relative bg-plum px-4 py-12 text-sm">
      <div aria-hidden="true" className="brand-stripe absolute inset-x-0 top-0" />
      <div className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-4">
        <div>
          <p className="text-lg font-bold text-foreground">Elevate<span className="text-brain">U</span></p>
          <p className="mt-2 max-w-xs text-secondary">
            Exam prep, courses and tuition for students working towards
            GCSE, IGCSE, O Level, AS, A Level and IB.
          </p>
        </div>

        <div>
          <p className="font-semibold text-diploma">Levels</p>
          <ul className="mt-3 flex flex-col gap-2">
            {levelNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-secondary hover:text-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="font-semibold text-diploma">Company</p>
          <ul className="mt-3 flex flex-col gap-2">
            {companyLinks.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-secondary hover:text-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="font-semibold text-diploma">Legal</p>
          <ul className="mt-3 flex flex-col gap-2">
            <li>
              <Link href="/legal" className="text-secondary hover:text-foreground">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/legal" className="text-secondary hover:text-foreground">
                Terms of Service
              </Link>
            </li>
          </ul>

          <p className="mt-6 font-semibold text-foreground">Follow us</p>
          <ul className="mt-3 flex gap-2">
            {socialLinks.map(({ label, href, icon: Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex size-9 items-center justify-center rounded-full border border-white/15 text-secondary transition-colors hover:border-brain hover:text-brain"
                >
                  <Icon className="size-4" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-6xl flex-col items-center gap-3 border-t border-white/10 pt-6 text-xs text-secondary sm:flex-row sm:justify-between">
        <p>&copy; {new Date().getFullYear()} ElevateU. All rights reserved.</p>
        <Link
          href="/contact"
          className="font-semibold text-accent hover:text-accent/80"
        >
          Missing Something? Let us know →
        </Link>
      </div>
    </footer>
  );
}
