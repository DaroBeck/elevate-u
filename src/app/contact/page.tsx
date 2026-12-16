import { Flag, Lightbulb } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import { ChatWidget } from "@/components/contact/ChatWidget";
import { ContactForm } from "@/components/contact/ContactForm";
import { isEmailConfigured } from "@/lib/email";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured } from "@/lib/prisma";

export const metadata: Metadata = { title: "Contact Us | ElevateU" };

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <h1 className="brand-underline text-3xl font-bold tracking-tight sm:text-4xl">Get in touch</h1>
      <p className="mt-3 text-secondary">You don’t need an ElevateU account to contact us or report a resource.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link href="/resource-report" className="flex min-h-16 items-center gap-3 rounded-xl border border-[var(--surface-border)] p-4 font-semibold hover:border-accent">
          <Flag className="size-4 shrink-0 text-accent" aria-hidden="true" /> Report a missing or broken resource
        </Link>
        <Link href="/suggestions" className="flex min-h-16 items-center gap-3 rounded-xl border border-[var(--surface-border)] p-4 font-semibold hover:border-accent">
          <Lightbulb className="size-4 shrink-0 text-accent" aria-hidden="true" /> Suggest a qualification or feature
        </Link>
      </div>
      <section className="mt-8" aria-labelledby="contact-message-title">
        <h2 id="contact-message-title" className="mb-3 text-lg font-bold">Send a message</h2>
        {isEmailConfigured ? <ContactForm /> : <p className="rounded-xl border border-[var(--surface-border)] p-4 text-sm text-secondary">
          General messages aren’t available right now. For a missing paper or a broken link, use the resource report above.
        </p>}
      </section>
      {isClerkConfigured && isDatabaseConfigured && <details className="mt-6 rounded-xl border border-[var(--surface-border)] p-4">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">Chat for signed-in users</summary>
        <div className="min-h-72"><ChatWidget /></div>
      </details>}
    </div>
  );
}
