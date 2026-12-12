import Link from "next/link";
import { Panel } from "@/components/Panel";
import { PoweredByTreeGrow } from "@/components/PoweredByTreeGrow";
import { getDictionary, getLocale } from "./dictionaries";

export default async function Home() {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);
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

      <div className="mt-auto flex items-center justify-end gap-3">
        <Link href={`/${other}`} className="min-h-11 content-center px-2 font-bold underline">
          {dict.locale.switchTo}
        </Link>
      </div>
    </main>
  );
}
