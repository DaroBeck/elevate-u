import { Sparkles } from "lucide-react";

export function ComingSoon({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 sm:py-28 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-accent/10">
        <Sparkles className="size-6 text-accent" aria-hidden="true" />
      </span>
      <h1 className="brand-underline mt-6 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        {title}
      </h1>
      <p className="mt-3 text-sm text-secondary sm:text-base">
        Coming soon.
      </p>
      {description && (
        <p className="mt-4 max-w-md text-sm text-secondary">{description}</p>
      )}
    </div>
  );
}
