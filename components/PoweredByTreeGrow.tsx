import Image from "next/image";

type Props = {
  poweredBy: string;
  logoAlt: string;
  /** Light pill behind the logo, for dark screens */
  onDark?: boolean;
  className?: string;
};

/** Shown on every main screen and every share card (CLAUDE.md, rule 6). */
export function PoweredByTreeGrow({ poweredBy, logoAlt, onDark = false, className = "" }: Props) {
  return (
    <div
      dir="ltr"
      className={`inline-flex items-center gap-2 ${onDark ? "rounded-full bg-white px-3 py-1" : ""} ${className}`}
    >
      <span className="text-[10px] tracking-wide text-treegrow-navy">
        {poweredBy}
      </span>
      <Image
        src="/brand/treegrow-logo.png"
        alt={logoAlt}
        width={900}
        height={412}
        className="h-6 w-auto"
        priority
      />
    </div>
  );
}
