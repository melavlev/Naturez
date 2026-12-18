"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { hasLocale } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { status: "idle" | "sent" | "error"; error?: "email" | "send" };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const lang = String(formData.get("lang") ?? "he");
  const locale = hasLocale(lang) ? lang : "he";
  const invite = String(formData.get("invite") ?? "").slice(0, 32);
  if (!EMAIL.test(email) || email.length > 254) return { status: "error", error: "email" };

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const callback = new URL(`${proto}://${host}/${locale}/auth/callback`);
  if (invite) callback.searchParams.set("invite", invite);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: callback.toString(), shouldCreateUser: true, data: { locale } },
  });
  if (error) return { status: "error", error: "send" };
  return { status: "sent" };
}

export async function signOut(formData: FormData) {
  const lang = String(formData.get("lang") ?? "he");
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(`/${hasLocale(lang) ? lang : "he"}`);
}
