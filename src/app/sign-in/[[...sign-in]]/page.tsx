import { SignIn } from "@clerk/nextjs";
import Link from "next/link";
import { AuthNotConfigured } from "@/components/auth/AuthNotConfigured";
import { isClerkConfigured } from "@/lib/clerk";

export default function SignInPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16">
      {isClerkConfigured ? (
        <>
          <SignIn />
          <p className="text-center text-xs text-secondary">
            Forgot your password?{" "}
            <Link
              href="/sign-in/reset-password"
              className="text-accent hover:text-accent/80"
            >
              Reset it here
            </Link>
          </p>
        </>
      ) : (
        <AuthNotConfigured title="Sign in to ElevateU" />
      )}
    </div>
  );
}
