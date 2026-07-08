import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Header } from "@/components/header/Header";
import { Footer } from "@/components/layout/Footer";
import { ClerkProviderGate } from "@/components/providers/ClerkProviderGate";
import { isClerkConfigured } from "@/lib/clerk";
import "./globals.css";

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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-primary text-foreground">
        <ClerkProviderGate>
          <Header authEnabled={isClerkConfigured} />
          <main className="flex-1">{children}</main>
          <Footer />
        </ClerkProviderGate>
      </body>
    </html>
  );
}
