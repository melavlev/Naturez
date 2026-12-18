import { redirect } from "next/navigation";
import { PoweredByTreeGrow } from "@/components/PoweredByTreeGrow";
import { getProfile } from "@/lib/auth";
import { getDictionary, getLocale } from "../dictionaries";
import { WelcomeFlow } from "./WelcomeFlow";

/** Depends on who is signed in, so it renders per request. */
export const instant = false;

export default async function Welcome({ searchParams }: PageProps<"/[lang]/welcome">) {
  const [dict, locale, params, profile] = await Promise.all([
    getDictionary(),
    getLocale(),
    searchParams,
    getProfile(),
  ]);
  if (!profile) redirect(`/${locale}/login`);
  if (profile.onboarded_at) redirect(`/${locale}/garden`);
  const invite = typeof params.invite === "string" ? params.invite : undefined;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-8 pt-4">
      <header className="flex items-center justify-between">
        <span className="font-display text-2xl">Naturez</span>
        <PoweredByTreeGrow poweredBy={dict.brand.poweredBy} logoAlt={dict.brand.logoAlt} />
      </header>
      <WelcomeFlow lang={locale} t={dict.welcome} invite={invite} />
    </main>
  );
}
