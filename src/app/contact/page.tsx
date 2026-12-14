import { Clock, Mail, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import { ChatWidget } from "@/components/contact/ChatWidget";
import { ContactForm } from "@/components/contact/ContactForm";

export const metadata: Metadata = {
  title: "Contact Us | ElevateU",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:py-20">
      <div className="text-center">
        <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Get in touch
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-secondary sm:text-base">
          Missing something, spotted a bug, or just want to say hi? Send us
          a message or chat with us below — we read everything.
        </p>
      </div>

      <div className="mt-10 grid gap-3 sm:grid-cols-3">
        <a
          href="mailto:hello@elevateu.example"
          className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 transition-colors hover:border-accent/60 hover:bg-white/10"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent/15">
            <Mail className="size-4 text-accent" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground">Email</p>
            <p className="truncate text-xs text-secondary">hello@elevateu.example</p>
          </div>
        </a>
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent/15">
            <Clock className="size-4 text-accent" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground">Response time</p>
            <p className="text-xs text-secondary">Usually within 1 business day</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent/15">
            <MessageCircle className="size-4 text-accent" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground">Live chat</p>
            <p className="text-xs text-secondary">Message us below</p>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <ContactForm />
        <div className="min-h-[26rem]">
          <ChatWidget />
        </div>
      </div>
    </div>
  );
}
