import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import { Header } from "@/components/header/Header";
import { SiteHistoryControls } from "@/components/header/SiteHistoryControls";
import { Footer } from "@/components/layout/Footer";
import { ClerkProviderGate } from "@/components/providers/ClerkProviderGate";
import { StudySyncBridge } from "@/components/study/StudySync";
import { studySyncEnabled } from "@/lib/canopyConfig";
import { isClerkConfigured } from "@/lib/clerk";
import { AccountStatusProvider } from "@/components/auth/AccountStatus";
import "./globals.css";

// Theme is stored in a cookie so it can be applied during SSR — no flash, no
// client init script, no hydration mismatch. The Appearance control writes it.
const THEME_COOKIE = "elevateu-theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ElevateU | Exam Prep, Courses & Tuition",
  description:
    "ElevateU helps students preparing for GCSE, IGCSE, O Level, AS, A Level and IB with exam-board-aligned notes, past papers, courses and 1-on-1 tuition.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const theme = (await cookies()).get(THEME_COOKIE)?.value;
  const dataTheme = theme === "light" || theme === "dark" ? theme : undefined;

  return (
    <html
      lang="en"
      data-theme={dataTheme}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-primary text-foreground">
        <ClerkProviderGate>
          {studySyncEnabled() && <StudySyncBridge />}
          <a href="#main-content" className="sr-only z-[100] rounded-lg border border-[var(--surface-border)] bg-primary-light px-4 py-2 font-semibold text-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:outline-2 focus:outline-accent">
            Skip to main content
          </a>
          <AccountStatusProvider enabled={isClerkConfigured}>
          <Header authEnabled={isClerkConfigured} />
          <SiteHistoryControls />
          <main id="main-content" tabIndex={-1} className="flex-1 scroll-mt-32 focus:outline-none">{children}</main>
          <Footer />
          </AccountStatusProvider>
        </ClerkProviderGate>
      </body>
    </html>
  );
}
