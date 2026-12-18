import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { hasLocale } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";

/** Finishes email sign-in: accepts either a PKCE `code` or a `token_hash`, then routes the player on. */
export async function GET(request: NextRequest, ctx: RouteContext<"/[lang]/auth/callback">) {
  const { lang } = await ctx.params;
  const locale = hasLocale(lang) ? lang : "he";
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient();
  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  }
  if (!ok) return NextResponse.redirect(`${origin}/${locale}/login?error=link`);

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  const { data: profile } = userId
    ? await supabase.from("profiles").select("onboarded_at").eq("id", userId).maybeSingle()
    : { data: null };
  const next = profile?.onboarded_at ? "garden" : "welcome";
  const invite = searchParams.get("invite");
  const target = new URL(`${origin}/${locale}/${next}`);
  if (invite && next === "welcome") target.searchParams.set("invite", invite);
  return NextResponse.redirect(target);
}
