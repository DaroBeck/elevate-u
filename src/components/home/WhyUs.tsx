import { Award, HeartHandshake, CheckCircle, RefreshCw } from "lucide-react";
import type { LucideIcon } from "lucide-react";

type Reason = {
  icon: LucideIcon;
  label: string;
};

const reasons: Reason[] = [
  { icon: HeartHandshake, label: "Hardworking Team" },
  { icon: RefreshCw, label: "Frequent Updates and Additions" },
  { icon: Award, label: "Experts in Their Field" },
  { icon: CheckCircle, label: "Complete Courses" },
];

export function WhyUs() {
  return (
    <section className="px-4 py-16 sm:py-20" aria-labelledby="why-us-heading">
      <div className="mx-auto max-w-5xl">
        <h2
          id="why-us-heading"
          className="brand-underline text-center text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
        >
          Why Us
        </h2>
        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {reasons.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex flex-col items-center gap-3 rounded-full border border-white/10 bg-white/5 px-4 py-8 text-center"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-brain/15">
                <Icon className="size-6 text-brain" aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold text-foreground">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
