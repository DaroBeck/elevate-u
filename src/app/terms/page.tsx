import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions | ElevateU",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:py-20">
      <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Terms and Conditions
      </h1>
      <p className="mt-4 text-sm leading-6 text-secondary sm:text-base">
        Our full terms and conditions are coming soon. By using ElevateU you
        agree to use the platform fairly and not to share or redistribute
        paid content.
      </p>
    </div>
  );
}
