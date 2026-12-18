import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabaseEnv, supabasePublicKey, supabaseUrl } from "./env";

const PLAYER_SECTIONS = new Set(["garden", "welcome", "act", "encounter", "spirit", "spirits", "trees", "settings"]);

/** Refreshes the player's auth cookies on every request. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!hasSupabaseEnv()) return response;

  const supabase = createServerClient(supabaseUrl(), supabasePublicKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Keep this call directly after createServerClient: it refreshes an expired session.
  const { data } = await supabase.auth.getClaims();

  // Player-only areas: send signed-out visitors to sign-in before anything renders.
  const [, lang, section] = request.nextUrl.pathname.split("/");
  if (!data?.claims && section && PLAYER_SECTIONS.has(section)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${lang}/login`;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }
  return response;
}
