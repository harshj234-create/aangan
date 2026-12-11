import { PageHead } from "@/components/I18n";
import { SocietiesDesk } from "@/components/SocietiesDesk";
import { loadShops, loadSocieties } from "@/lib/data";

export default async function SocietiesPage() {
  const [societies, shops] = await Promise.all([loadSocieties(), loadShops()]);
  return (
    <>
      <PageHead kicker="kickerSoc" title="titleSoc" body="bodySoc" />
      <div className="mt-8">
        <SocietiesDesk societies={societies} shops={shops} />
      </div>
    </>
  );
}
