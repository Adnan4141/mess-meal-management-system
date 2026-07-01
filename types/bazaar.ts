export type BazaarCategory = {
  id: string;
  name: string;
  slug: string;
  defaultUnit: string;
  sortOrder: number;
};

export type BazaarListItem = {
  id: string;
  bazaarDate: string;
  shopName: string;
  invoiceNumber: string | null;
  paymentMethod: string;
  notes: string | null;
  grandTotal: number;
  purchasedBy: { id: string; name: string };
  itemCount: number;
};

export type BazaarItemRow = {
  id?: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  customName: string | null;
  quantity: number;
  unit: string;
  unitPrice: number;
  lineTotal: number;
  defaultUnit: string;
};

export type BazaarDetail = {
  id: string;
  bazaarDate: string;
  shopName: string;
  invoiceNumber: string | null;
  paymentMethod: string;
  notes: string | null;
  grandTotal: number;
  purchasedBy: { id: string; name: string };
  items: BazaarItemRow[];
};

export type BazaarMonthSummary = {
  grandTotal: number;
  bazaarCount: number;
  categoryTotals: { name: string; slug: string; total: number }[];
};

export type BazaarFormLine = {
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  defaultUnit: string;
  customName: string;
  quantity: string;
  unit: string;
  unitPrice: string;
};
