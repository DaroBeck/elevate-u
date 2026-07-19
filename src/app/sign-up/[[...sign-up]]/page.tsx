import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { AuthNotConfigured } from "@/components/auth/AuthNotConfigured";
import { isClerkConfigured } from "@/lib/clerk";

export default function SignUpPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16">
      {isClerkConfigured ? (
        <>
          <SignUp fallbackRedirectUrl="/onboarding" />
          <p className="max-w-sm text-center text-xs text-secondary">
            By signing up, you agree to our{" "}
            <Link href="/terms" className="text-accent hover:text-accent/80">
              Terms and Conditions
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-accent hover:text-accent/80">
              Privacy Policy
            </Link>
            .
          </p>
        </>
      ) : (
        <AuthNotConfigured title="Sign up for ElevateU" />
      )}
    </div>
  );
}
