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
          colorPrimary: "#4a9eff",
          colorBackground: "#0b0b1a",
          colorInput: "#131347",
          colorInputForeground: "#f5f5f7",
          colorForeground: "#f5f5f7",
          colorMutedForeground: "#cccccc",
          borderRadius: "0.75rem",
        },
        elements: {
          rootBox: "w-full max-w-sm",
          card: "rounded-3xl border border-white/10 bg-[#0b0b1a] shadow-2xl shadow-black/40",
          headerTitle: "text-foreground",
          headerSubtitle: "text-secondary",
          socialButtonsBlockButton:
            "border border-white/15 hover:bg-white/5 text-foreground",
          socialButtonsBlockButtonText: "text-white",
          dividerLine: "bg-white/10",
          dividerText: "text-secondary",
          formFieldLabel: "text-foreground",
          formFieldInput:
            "border border-white/15 bg-primary-light text-foreground focus:border-accent",
          formButtonPrimary:
            "bg-white text-primary hover:bg-white/90 normal-case",
          footer: "bg-transparent",
          footerActionText: "text-secondary",
          footerActionLink: "text-accent hover:text-accent/80",
          identityPreviewText: "text-foreground",
          identityPreviewEditButtonIcon: "text-accent",

          // <UserButton /> popover (avatar menu — "Manage account", "Sign
          // out", etc.). The card is always dark (#0b0b1a), so its text must
          // use FIXED light colors — not text-foreground, which flips to a
          // dark value in light mode and becomes unreadable on the dark card.
          userButtonPopoverRootBox: "text-[#f5f5f7]",
          userButtonPopoverCard:
            "rounded-2xl border border-white/10 bg-[#0b0b1a] shadow-2xl shadow-black/40",
          userButtonPopoverMain: "bg-transparent",
          userButtonPopoverActionButton:
            "text-[#f5f5f7] hover:bg-white/10 data-[color=danger]:text-[#f5f5f7]",
          userButtonPopoverActionButtonText: "text-[#f5f5f7]",
          userButtonPopoverActionButtonIcon: "text-[#9aa0b4]",
          userButtonPopoverFooter: "bg-transparent",
          userPreviewMainIdentifierText: "text-[#f5f5f7]",
          userPreviewSecondaryIdentifier: "text-[#aab0c4]",
        },
      }}
    >
      {accountSyncEnabled() && <AccountSync />}
      {children}
    </ClerkProvider>
  );
}
