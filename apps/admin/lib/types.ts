export type VerifyLevel = "none" | "basic" | "pending" | "verified";

export type ShopRow = {
  id: string;
  name: string;
  owner_name: string;
  area: string;
  category: string;
  fssai: string | null;
  level: VerifyLevel;
  selfie_url: string | null;
  workspace_url: string | null;
  id_checked: boolean;
  bank_checked: boolean;
  bank_name: string | null;
};

export type BulkStatus = "new" | "proposal" | "approved" | "production" | "delivered" | "invoiced";

export type BulkMaker = { shop_id: string; name: string; qty: number };

export type BulkRow = {
  id: string;
  org: string;
  qty: string;
  needed_by: string | null;
  note: string;
  area: string;
  status: BulkStatus;
  makers: BulkMaker[];
};

export type SocietyRow = {
  id: string;
  name: string;
  cluster: string;
  towers: string;
  members: number;
  ambassador: string | null;
  featured_shop_ids: string[];
};

export const BULK_COLUMNS: { id: BulkStatus; label: string }[] = [
  { id: "new", label: "New enquiry" },
  { id: "proposal", label: "Proposal sent" },
  { id: "approved", label: "Approved" },
  { id: "production", label: "In production" },
  { id: "delivered", label: "Delivered" },
  { id: "invoiced", label: "Invoiced" },
];

export const CLUSTERS = ["Indirapuram", "Vaishali", "Noida", "Greater Noida West"] as const;
