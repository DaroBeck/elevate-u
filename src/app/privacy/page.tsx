import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | ElevateU",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:py-20">
      <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="mt-4 text-sm leading-6 text-secondary sm:text-base">
        Our full privacy policy is coming soon. We only collect the data
        needed to run your account and never sell your information to third
        parties.
      </p>
    </div>
  );
}
