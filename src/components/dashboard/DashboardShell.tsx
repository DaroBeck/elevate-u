import Link from "next/link";

const placeholderCourses = [
  {
    title: "GCSE Biology Foundations",
    subtitle: "GCSE · Biology · AQA",
    progress: 0,
  },
  {
    title: "A Level Mathematics: Pure 1",
    subtitle: "A Level · Mathematics",
    progress: 0,
  },
  {
    title: "IGCSE Computer Science Basics",
    subtitle: "IGCSE · Computer Science",
    progress: 0,
  },
];

export function DashboardShell({
  name,
  email,
  imageUrl,
  subscriptionTier = "Free",
}: {
  name: string;
  email: string | null;
  imageUrl?: string | null;
  subscriptionTier?: string;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:py-16">
      <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-primary-light p-6">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt=""
            width={56}
            height={56}
            className="size-14 shrink-0 rounded-full"
          />
        ) : (
          <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-bold text-white">
            {name.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-lg font-bold text-foreground">{name}</p>
          {email && (
            <p className="truncate text-sm text-secondary">{email}</p>
          )}
        </div>
        <span className="ml-auto shrink-0 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
          {subscriptionTier} plan
        </span>
      </div>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-foreground">Your courses</h2>
          <Link
            href="/gcse"
            className="text-sm font-semibold text-accent hover:text-accent/80"
          >
            Browse courses &rarr;
          </Link>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {placeholderCourses.map((course) => (
            <div
              key={course.title}
              className="rounded-2xl border border-white/10 bg-white/5 p-5"
            >
              <p className="text-sm font-bold text-foreground">
                {course.title}
              </p>
              <p className="mt-1 text-xs text-secondary">{course.subtitle}</p>
              <div className="mt-4 h-1.5 rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${course.progress}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-secondary">
                {course.progress}% complete
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
