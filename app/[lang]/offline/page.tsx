import { Panel } from "@/components/Panel";
import { PoweredByTreeGrow } from "@/components/PoweredByTreeGrow";
import { getDictionary } from "../dictionaries";

export default async function Offline() {
  const dict = await getDictionary();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-4">
      <Panel tone className="p-6">
        <h1 className="font-display text-3xl">{dict.offline.title}</h1>
        <p className="mt-2 text-lg">{dict.offline.body}</p>
      </Panel>
      <PoweredByTreeGrow poweredBy={dict.brand.poweredBy} logoAlt={dict.brand.logoAlt} />
    </main>
  );
}
