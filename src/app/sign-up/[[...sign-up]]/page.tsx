import { SignUp } from "@clerk/nextjs";
import { AuthNotConfigured } from "@/components/auth/AuthNotConfigured";
import { isClerkConfigured } from "@/lib/clerk";

export default function SignUpPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      {isClerkConfigured ? (
        <SignUp />
      ) : (
        <AuthNotConfigured title="Sign up for ElevateU" />
      )}
    </div>
  );
}
