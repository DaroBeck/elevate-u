import type { MetadataRoute } from "next";
import { isPreviewDeployment, publicSiteOrigin } from "@/lib/siteDiscovery";

export default function robots(): MetadataRoute.Robots {
  if (isPreviewDeployment()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/staff", "/dashboard", "/settings", "/sign-in", "/sign-up", "/onboarding", "/search", "/hub", "/my-subjects", "/mistake-bank", "/*?*"],
    },
    sitemap: `${publicSiteOrigin}/sitemap.xml`,
  };
}
