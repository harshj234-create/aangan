import { BulkKanban } from "@/components/BulkKanban";
import { PageHead } from "@/components/I18n";
import { loadBulk, loadShops } from "@/lib/data";

export default async function BulkPage() {
  const [bulk, shops] = await Promise.all([loadBulk(), loadShops()]);
  return (
    <>
      <PageHead kicker="kickerBulk" title="titleBulk" body="bodyBulk" />
      <div className="mt-8">
        <BulkKanban bulk={bulk} shops={shops} />
      </div>
    </>
  );
}
