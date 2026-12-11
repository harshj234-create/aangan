import { PageHead } from "@/components/I18n";
import { VerificationQueue } from "@/components/VerificationQueue";
import { loadShops } from "@/lib/data";

export default async function VerificationPage() {
  const shops = await loadShops();
  return (
    <>
      <PageHead kicker="kickerVerify" title="titleVerify" body="bodyVerify" />
      <div className="mt-8">
        <VerificationQueue shops={shops} />
      </div>
    </>
  );
}
