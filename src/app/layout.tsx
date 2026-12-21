import type { Metadata } from "next";
import { Suspense } from "react";
import { PlannedStudyDock } from "@/components/hub/PlannedStudyDock";
import { Caveat, Fraunces, Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import { Header } from "@/components/header/Header";
import { SiteHistoryControls } from "@/components/header/SiteHistoryControls";
import { SiteThemeProvider } from "@/components/layout/ThemePicker";
import { THEME_COOKIE, parseSiteTheme } from "@/lib/siteTheme";
import { ResourceUsageObserver } from "@/components/layout/ResourceUsageObserver";
import { nativeResourceUsageEnabled } from "@/lib/resourceUsage.server";
import { Footer } from "@/components/layout/Footer";
import { ClerkProviderGate } from "@/components/providers/ClerkProviderGate";
import { StudySyncBridge } from "@/components/study/StudySync";
import { studySyncEnabled } from "@/lib/canopyConfig";
import { isClerkConfigured } from "@/lib/clerk";
import { AccountStatusProvider } from "@/components/auth/AccountStatus";
import { StudyTimerRoot } from "@/components/studyTimer/StudyTimerRoot";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Serif for the academic rooms of the site: My Desk, the Library and the notebook.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["SOFT", "opsz"],
});

// Handwriting for what students write on question bank sheets; only loaded where it's used.
const caveat = Caveat({
  variable: "--font-hand",
  subsets: ["latin"],
  preload: false,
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
  // Read the same theme before paint and when hydrating the picker.
  const theme = parseSiteTheme((await cookies()).get(THEME_COOKIE)?.value);

  return (
    <html
      lang="en"
      data-theme={theme}
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-primary text-foreground">
        <SiteThemeProvider initial={theme}>
        <ClerkProviderGate>
          {studySyncEnabled() && <StudySyncBridge />}
          {nativeResourceUsageEnabled() && <Suspense fallback={null}><ResourceUsageObserver /></Suspense>}
          <a href="#main-content" className="sr-only z-[100] rounded-lg border border-[var(--surface-border)] bg-primary-light px-4 py-2 font-semibold text-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:outline-2 focus:outline-accent">
            Skip to main content
          </a>
          <AccountStatusProvider enabled={isClerkConfigured}>
          <Header authEnabled={isClerkConfigured} />
          <SiteHistoryControls />
          <main id="main-content" tabIndex={-1} className="flex-1 scroll-mt-32 focus:outline-none">{children}</main>
          <Footer />
          <Suspense fallback={null}><PlannedStudyDock /></Suspense>
          <StudyTimerRoot />
          </AccountStatusProvider>
        </ClerkProviderGate>
        </SiteThemeProvider>
      </body>
    </html>
  );
}
