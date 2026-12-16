import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The study-sheet PDFs read their fonts and logo from disk at request time.
  outputFileTracingIncludes: {
    "/api/revision-notes/renderer": ["./node_modules/pdfjs-dist/build/pdf.worker.min.mjs"],
    "/\\[level\\]/\\[subject\\]/\\[board\\]/sheets/\\[sheet\\]": ["./src/lib/studySheets/fonts/*.ttf", "./public/branding/logo.png"],
  },
  experimental: {
    serverActions: {
      // Staff upload past-paper PDFs (question paper + mark scheme +
      // examiner's report + extras) in one submission, which easily exceeds
      // the 1 MB default. Allow a generous total.
      bodySizeLimit: "50mb",
    },
  },
};

export default nextConfig;
