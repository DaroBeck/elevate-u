import { SignIn } from "@clerk/nextjs";
import { AuthNotConfigured } from "@/components/auth/AuthNotConfigured";
import { isClerkConfigured } from "@/lib/clerk";

export default function SignInPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      {isClerkConfigured ? (
        <SignIn />
      ) : (
        <AuthNotConfigured title="Sign in to ElevateU" />
      )}
    </div>
  );
}
