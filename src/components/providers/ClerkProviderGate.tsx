import { ClerkProvider } from "@clerk/nextjs";
import { isClerkConfigured } from "@/lib/clerk";

export function ClerkProviderGate({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isClerkConfigured) return <>{children}</>;

  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: "#4a9eff",
          colorBackground: "#000030",
          borderRadius: "0.75rem",
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}
