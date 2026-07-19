import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
