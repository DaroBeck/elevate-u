import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The study-sheet PDFs read their fonts and logo from disk at request time.
  outputFileTracingIncludes: {
    "/api/fsmq-course-preview/slides/\\[deck\\]": ["./public/branding/logo.png"],
    "/api/topic-practice/fsmq/\\[skill\\]/\\[kind\\]": ["./src/lib/studySheets/fonts/*.ttf", "./public/branding/logo.png"],
    "/api/topic-practice/renderer": ["./node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "./node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs"],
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
