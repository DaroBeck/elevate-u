import { ClerkProvider } from "@clerk/nextjs";
import { enUS } from "@clerk/localizations";
import { AccountSync } from "@/components/sync/AccountSync";
import { accountSyncEnabled } from "@/lib/accountSyncConfig";
import { isClerkConfigured } from "@/lib/clerk";

// Only the strings we explicitly want to differ from Clerk's defaults —
// everything else falls back to enUS untouched.
const localization = {
  ...enUS,
  signIn: {
    ...enUS.signIn,
    start: {
      ...enUS.signIn!.start,
      actionText: "Not a member?",
      actionLink: "Sign up",
    },
  },
};

export function ClerkProviderGate({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isClerkConfigured) return <>{children}</>;

  return (
    <ClerkProvider
      localization={localization}
      appearance={{
        options: {
          logoImageUrl: "/branding/logo.png",
          logoPlacement: "inside",
          socialButtonsVariant: "blockButton",
        },
        variables: {
          colorPrimary: "var(--site-action)",
          colorBackground: "var(--color-primary-light)",
          colorInput: "var(--color-primary)",
          colorInputForeground: "var(--foreground)",
          colorForeground: "var(--foreground)",
          colorMutedForeground: "var(--color-secondary)",
          borderRadius: "0.75rem",
        },
        elements: {
          rootBox: "w-full max-w-sm",
          card: "rounded-3xl border border-[var(--surface-border)] bg-primary-light shadow-2xl shadow-black/40",
          headerTitle: "text-foreground",
          headerSubtitle: "text-secondary",
          socialButtonsBlockButton:
            "border border-[var(--surface-border-strong)] hover:bg-[var(--surface)] text-foreground",
          socialButtonsBlockButtonText: "text-foreground",
          dividerLine: "bg-[var(--surface-border)]",
          dividerText: "text-secondary",
          formFieldLabel: "text-foreground",
          formFieldInput:
            "border border-[var(--surface-border-strong)] bg-primary-light text-foreground focus:border-accent",
          formButtonPrimary:
            "bg-[var(--site-action)] text-white hover:opacity-90 normal-case",
          footer: "bg-transparent",
          footerActionText: "text-secondary",
          footerActionLink: "text-accent hover:text-accent/80",
          identityPreviewText: "text-foreground",
          identityPreviewEditButtonIcon: "text-accent",

          userButtonPopoverRootBox: "text-foreground",
          userButtonPopoverCard:
            "rounded-2xl border border-[var(--surface-border)] bg-primary-light shadow-2xl shadow-black/40",
          userButtonPopoverMain: "bg-transparent",
          userButtonPopoverActionButton:
            "text-foreground hover:bg-[var(--surface-strong)] data-[color=danger]:text-foreground",
          userButtonPopoverActionButtonText: "text-foreground",
          userButtonPopoverActionButtonIcon: "text-secondary",
          userButtonPopoverFooter: "bg-transparent",
          userPreviewMainIdentifierText: "text-foreground",
          userPreviewSecondaryIdentifier: "text-secondary",
        },
      }}
    >
      {accountSyncEnabled() && <AccountSync />}
      {children}
    </ClerkProvider>
  );
}
