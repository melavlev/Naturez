import Link from "next/link";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { Panel } from "@/components/Panel";
import { PoweredByTreeGrow } from "@/components/PoweredByTreeGrow";
import { getDictionary, getLocale } from "./dictionaries";

/** Depends on who is signed in, so it renders per request. */
export const instant = false;

export default async function Home() {
  const [dict, locale, profile] = await Promise.all([getDictionary(), getLocale(), getProfile()]);
  if (profile) redirect(`/${locale}/${profile.onboarded_at ? "garden" : "welcome"}`);
  const other = locale === "he" ? "en" : "he";

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-8 pt-4">
      <header className="flex items-center justify-between">
        <span className="font-display text-2xl">Naturez</span>
        <PoweredByTreeGrow poweredBy={dict.brand.poweredBy} logoAlt={dict.brand.logoAlt} />
      </header>

      <Panel tone className="p-5">
        <p className="text-sm font-bold">{dict.home.kicker}</p>
        <h1 className="mt-1 font-display text-4xl leading-tight">{dict.home.title}</h1>
        <p
          aria-hidden="true"
          className="mt-4 inline-block -rotate-6 font-sfx text-6xl font-bold leading-none"
        >
          {dict.home.sound}
        </p>
      </Panel>

      <Panel className="p-5">
        <p className="text-lg leading-relaxed">{dict.home.body}</p>
      </Panel>

      <div className="mt-auto flex items-center justify-between gap-3">
        <Link
          href={`/${locale}/login`}
          className="inline-flex min-h-12 items-center bg-ink px-6 font-display text-xl text-paper shadow-[4px_4px_0_0_var(--color-spirit-shorshon)]"
        >
          {dict.home.start}
        </Link>
        <Link href={`/${other}`} className="min-h-11 content-center px-2 font-bold underline">
          {dict.locale.switchTo}
        </Link>
      </div>
    </main>
  );
}
