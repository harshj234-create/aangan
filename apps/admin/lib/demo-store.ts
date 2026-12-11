import type { BulkRow, ShopRow, SocietyRow } from "./types";

type DemoState = {
  shops: ShopRow[];
  bulk: BulkRow[];
  societies: SocietyRow[];
};

const g = globalThis as typeof globalThis & { __aanganDemo?: DemoState };

function seed(): DemoState {
  return {
    shops: [
      {
        id: "shop_meera",
        name: "Meera's tiffins",
        owner_name: "Meera Joshi",
        area: "Indirapuram",
        category: "meals",
        fssai: "22719000009991",
        level: "basic",
        selfie_url: null,
        workspace_url: null,
        id_checked: false,
        bank_checked: false,
        bank_name: "HDFC — Meera Joshi",
      },
      {
        id: "shop_kavita",
        name: "Kavita stitching",
        owner_name: "Kavita Rao",
        area: "Vaishali",
        category: "stitching",
        fssai: null,
        level: "pending",
        selfie_url: null,
        workspace_url: null,
        id_checked: true,
        bank_checked: false,
        bank_name: "SBI — Kavita Rao",
      },
      {
        id: "shop_anita",
        name: "Anita's Kitchen",
        owner_name: "Anita Sharma",
        area: "Indirapuram",
        category: "cakes",
        fssai: "22719000001234",
        level: "verified",
        selfie_url: null,
        workspace_url: null,
        id_checked: true,
        bank_checked: false,
        bank_name: "ICICI — Anita Sharma",
      },
    ],
    bulk: [
      {
        id: "be_1",
        org: "Shipra Suncity RWA",
        qty: "80 tiffins / week",
        needed_by: "2026-12-10",
        note: "Veg only, Monday–Friday lunch.",
        area: "Indirapuram",
        status: "new",
        makers: [],
      },
      {
        id: "be_2",
        org: "Noida office park",
        qty: "40 hampers",
        needed_by: "2026-12-20",
        note: "Diwali boxes, no alcohol.",
        area: "Noida",
        status: "proposal",
        makers: [
          { shop_id: "shop_anita", name: "Anita's Kitchen", qty: 20 },
          { shop_id: "shop_pooja", name: "Pooja Gift Studio", qty: 20 },
        ],
      },
    ],
    societies: [
      {
        id: "soc_1",
        name: "Shipra Suncity",
        cluster: "Indirapuram",
        towers: "A–H",
        members: 420,
        ambassador: "Ritu M.",
        featured_shop_ids: ["shop_anita"],
      },
      {
        id: "soc_2",
        name: "Mahagun Moderne",
        cluster: "Vaishali",
        towers: "1–6",
        members: 280,
        ambassador: null,
        featured_shop_ids: [],
      },
    ],
  };
}

export function demoState(): DemoState {
  if (!g.__aanganDemo) g.__aanganDemo = seed();
  return g.__aanganDemo;
}
