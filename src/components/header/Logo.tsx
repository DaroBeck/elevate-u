import Image from "next/image";
import Link from "next/link";

export function Logo() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2 shrink-0 ml-4 sm:ml-6 lg:ml-0"
      aria-label="ElevateU home"
    >
      <Image
        src="/branding/logo.png"
        alt="ElevateU logo"
        width={64}
        height={54}
        priority
        className="h-14 w-auto sm:h-16 lg:h-14 xl:h-16"
      />
      <span className="text-xl sm:text-2xl lg:text-xl xl:text-2xl font-bold tracking-tight text-foreground">
        Elevate<span className="text-brain">U</span>
      </span>
    </Link>
  );
}
