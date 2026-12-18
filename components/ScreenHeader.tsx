import Link from "next/link";
import { PoweredByTreeGrow } from "./PoweredByTreeGrow";

/** Top bar of every main screen: name, optional back link, and Powered by TreeGrow. */
export function ScreenHeader({
  poweredBy,
  logoAlt,
  back,
  onDark = false,
}: {
  poweredBy: string;
  logoAlt: string;
  back?: { href: string; label: string };
  onDark?: boolean;
}) {
  return (
    <header className="flex items-center justify-between gap-2">
      {back ? (
        <Link href={back.href} className="inline-flex min-h-11 items-center gap-1 font-bold underline">
          <span aria-hidden="true" className="rtl:rotate-180">
            ←
          </span>
          {back.label}
        </Link>
      ) : (
        <span className="font-display text-2xl">Naturez</span>
      )}
      <PoweredByTreeGrow poweredBy={poweredBy} logoAlt={logoAlt} onDark={onDark} />
    </header>
  );
}
