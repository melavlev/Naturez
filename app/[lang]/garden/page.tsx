import Link from "next/link";
import { Panel } from "@/components/Panel";
import { PoweredByTreeGrow } from "@/components/PoweredByTreeGrow";
import { requirePlayer } from "@/lib/auth";
import { getDictionary, getLocale } from "../dictionaries";
import { signOut } from "../login/actions";

/** Depends on who is signed in, so it renders per request. */
export const instant = false;

function greetingKey(hour: number): "morning" | "noon" | "evening" | "night" {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "noon";
  if (hour >= 17 && hour < 22) return "evening";
  return "night";
}

/** S3 · the garden (home). Filled in with the active spirit in M4. */
export default async function Garden() {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);
  const profile = await requirePlayer(locale);
  const t = dict.garden;
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Jerusalem" }).format(
      new Date(),
    ),
  );

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-8 pt-4">
      <header className="flex items-center justify-between">
        <span className="font-display text-2xl">Naturez</span>
        <PoweredByTreeGrow poweredBy={dict.brand.poweredBy} logoAlt={dict.brand.logoAlt} />
      </header>

      <h1 className="font-display text-3xl">
        {t[greetingKey(hour)]}, {profile.display_name}
      </h1>

      <Panel tone className="p-5">
        <p className="font-display text-2xl">{t.noSpirit}</p>
        <p className="mt-2 text-lg">{t.noSpiritBody}</p>
      </Panel>

      <Link
        href={`/${locale}/act`}
        className="flex min-h-14 items-center justify-center bg-ink px-5 font-display text-xl text-paper shadow-[4px_4px_0_0_var(--color-spirit-shorshon)]"
      >
        + {t.act}
      </Link>

      <form action={signOut} className="mt-auto">
        <input type="hidden" name="lang" value={locale} />
        <button type="submit" className="min-h-11 px-2 font-bold underline">
          {t.signOut}
        </button>
      </form>
    </main>
  );
}
