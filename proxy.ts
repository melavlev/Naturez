import { NextResponse, type NextRequest } from "next/server";
import { locales, pickLocale } from "@/lib/i18n";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  if (!hasLocale) {
    const locale = pickLocale(request.headers.get("accept-language"));
    request.nextUrl.pathname = `/${locale}${pathname}`;
    return NextResponse.redirect(request.nextUrl);
  }
  return updateSession(request);
}

export const config = {
  // Skip Next internals, metadata files and anything with a file extension.
  matcher: ["/((?!_next|api|manifest.webmanifest|sw.js|icons|brand|favicon.ico|.*\\..*).*)"],
};
