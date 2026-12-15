import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest, type NextFetchEvent } from "next/server";
import { canopyPreviewIssuer } from "@/lib/canopyPreviewAuthConfig";
import { staffInboxPreviewHeader, staffInboxPreviewPath } from "@/lib/staffInboxPreviewConfig";
import { staffAdminModePath } from "@/lib/staffAdminMode";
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
  if (canopyPreviewIssuer()) {
    const path=request.nextUrl.pathname;
    if (["/api/canopy", "/api/canopy/study", "/api/study-sync", "/api/staff-preview-session"].includes(path)) return NextResponse.next();
    if (["/staff", "/staff/resource-coverage", "/staff/resource-changes", staffAdminModePath, staffInboxPreviewPath].includes(path) || path.startsWith(staffInboxPreviewPath + "/")) {
      const headers=new Headers(request.headers);
      headers.set(staffInboxPreviewHeader,"1");
      return NextResponse.next({request:{headers}});
    }
  }
  return middleware(request, event);
}

export const config = {
  matcher: [
    "/((?!_next|.*\\.(?:html?|css|js|jsx|ts|tsx|json|svg|png|jpe?g|gif|webp|ico|woff2?)).*)",
    "/(api|trpc)(.*)",
  ],
};
