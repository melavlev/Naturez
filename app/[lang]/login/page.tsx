import { redirect } from "next/navigation";
import { Panel } from "@/components/Panel";
import { PoweredByTreeGrow } from "@/components/PoweredByTreeGrow";
import { getProfile } from "@/lib/auth";
import { getDictionary, getLocale } from "../dictionaries";
import { LoginForm } from "./LoginForm";

/** Depends on who is signed in, so it renders per request. */
export const instant = false;

export default async function Login({ searchParams }: PageProps<"/[lang]/login">) {
  const [dict, locale, params, profile] = await Promise.all([
    getDictionary(),
    getLocale(),
    searchParams,
    getProfile(),
  ]);
  if (profile) redirect(`/${locale}/${profile.onboarded_at ? "garden" : "welcome"}`);
  const t = dict.login;
  const invite = typeof params.invite === "string" ? params.invite : undefined;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-8 pt-4">
      <header className="flex items-center justify-between">
        <span className="font-display text-2xl">Naturez</span>
        <PoweredByTreeGrow poweredBy={dict.brand.poweredBy} logoAlt={dict.brand.logoAlt} />
      </header>
      <Panel tone className="p-5">
        <h1 className="font-display text-4xl">{t.title}</h1>
        <p className="mt-2 text-lg">{t.lead}</p>
      </Panel>
      {params.error ? (
        <p role="alert" className="border-[2.5px] border-ink bg-gold/40 p-3 font-bold">
          {t.errorLink}
        </p>
      ) : null}
      <Panel className="p-5">
        <LoginForm lang={locale} t={t} invite={invite} />
      </Panel>
      <p className="mt-auto text-sm leading-relaxed">{t.privacy}</p>
    </main>
  );
}
