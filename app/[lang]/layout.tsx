import type { Metadata, Viewport } from "next";
import { directionOf, locales } from "@/lib/i18n";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { getDictionary, getLocale } from "./dictionaries";
import "@fontsource/suez-one/hebrew-400.css";
import "@fontsource/suez-one/latin-400.css";
import "@fontsource/assistant/hebrew-400.css";
import "@fontsource/assistant/hebrew-700.css";
import "@fontsource/assistant/latin-400.css";
import "@fontsource/assistant/latin-700.css";
import "@fontsource/karantina/hebrew-700.css";
import "@fontsource/karantina/latin-700.css";
import "../globals.css";

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return {
    title: dict.meta.title,
    description: dict.meta.description,
    applicationName: "Naturez",
    appleWebApp: { capable: true, title: "Naturez", statusBarStyle: "default" },
    icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
  };
}

export const viewport: Viewport = {
  themeColor: "#141414",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      dir={directionOf(locale)}
    >
      <body className="paper-grain bg-paper text-ink antialiased">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
