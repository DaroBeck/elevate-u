import Link from "next/link";
import { BrandMark } from "@/components/header/Logo";
import { levelNav, secondaryMenu } from "@/lib/navigation";

// Nav labels are upper case for the header; the footer reads better in title case.
const footerLabel = (label: string) =>
  label.replace(/\b(LEVEL|NATIONAL|HIGHER|ADVANCED)\b/g, (w) => w[0] + w.slice(1).toLowerCase());

const companyLinks = secondaryMenu.filter((item) =>
  ["/about", "/contact", "/faq", "/support", "/suggestions", "/updates"].includes(
    item.href,
  ),
);

export function Footer() {
  return (
    <footer className="site-footer relative border-t border-[var(--surface-border)] bg-[var(--site-footer)] px-4 py-12 text-sm">
      <div className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-4">
        <div>
          <p className="flex items-center gap-2 text-lg font-bold text-foreground"><BrandMark compact /><span>Elevate<span className="text-[var(--site-brand-end)]">U</span></span></p>
          <p className="mt-2 max-w-xs text-secondary">
            Exam prep, courses and tuition for students working towards
            GCSE, IGCSE, O Level, AS and A Level, IB, AP and the Scottish
            qualifications.
          </p>
        </div>

        <div>
          <p className="font-semibold text-diploma">The Library</p>
          <ul className="mt-3 flex flex-col gap-2">
            <li><Link href="/library" className="font-semibold text-accent hover:underline">Browse all qualifications</Link></li>
            {levelNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-secondary hover:text-foreground"
                >
                  {footerLabel(item.label)}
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
              <Link href="/privacy" className="text-secondary hover:text-foreground">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="text-secondary hover:text-foreground">
                Terms of Service
              </Link>
            </li>
          </ul>

        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-6xl flex-col items-center gap-3 border-t border-[var(--surface-border)] pt-6 text-xs text-secondary sm:flex-row sm:justify-between">
        <p>&copy; {new Date().getFullYear()} ElevateU. All rights reserved.</p>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/resource-report" className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline">Report a resource</Link>
          <Link href="/contact" className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline">Contact us</Link>
        </div>
      </div>
    </footer>
  );
}
