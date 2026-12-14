import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest, type NextFetchEvent } from "next/server";
import { canopyPreviewIssuer } from "@/lib/canopyPreviewAuthConfig";
import { isClerkConfigured } from "@/lib/clerk";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/staff(.*)",
]);

const middleware = isClerkConfigured
  ? clerkMiddleware(async (auth, req) => {
      if (isProtectedRoute(req)) await auth.protect();
    })
  : () => NextResponse.next();

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  // This exact preview API route verifies Clerk session tokens independently.
  if (["/api/canopy", "/api/canopy/study", "/api/study-sync"].includes(request.nextUrl.pathname) && canopyPreviewIssuer()) return NextResponse.next();
  return middleware(request, event);
}

export const config = {
  matcher: [
    "/((?!_next|.*\\.(?:html?|css|js|jsx|ts|tsx|json|svg|png|jpe?g|gif|webp|ico|woff2?)).*)",
    "/(api|trpc)(.*)",
  ],
};
