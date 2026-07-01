import { Prisma } from "@prisma/client";
import { prisma } from "@/db/prisma";
import { getMonthDates, parseDateKey } from "@/lib/date-utils";
import type {
  BazaarDetail,
  BazaarListItem,
  BazaarMonthSummary,
  BazaarCategory,
} from "@/types/bazaar";

function toNumber(value: Prisma.Decimal | number): number {
  return typeof value === "number" ? value : value.toNumber();
}

export async function getItemCategories(): Promise<BazaarCategory[]> {
  return prisma.itemCategory.findMany({ orderBy: { sortOrder: "asc" } });
}

export async function getBazaarsByMonth(year: number, month: number): Promise<BazaarListItem[]> {
  const dates = getMonthDates(year, month);
  const startDate = parseDateKey(dates[0]);
  const endDate = parseDateKey(dates[dates.length - 1]);

  const bazaars = await prisma.bazaar.findMany({
    where: { bazaarDate: { gte: startDate, lte: endDate } },
    orderBy: { bazaarDate: "desc" },
    include: {
      purchasedBy: { select: { id: true, name: true } },
      _count: { select: { items: true } },
    },
  });

  return bazaars.map((b) => ({
    id: b.id,
    bazaarDate: b.bazaarDate.toISOString().split("T")[0],
    shopName: b.shopName,
    invoiceNumber: b.invoiceNumber,
    paymentMethod: b.paymentMethod,
    notes: b.notes,
    grandTotal: toNumber(b.grandTotal),
    purchasedBy: b.purchasedBy,
    itemCount: b._count.items,
  }));
}

export async function getBazaarMonthSummary(
  year: number,
  month: number,
): Promise<BazaarMonthSummary> {
  const dates = getMonthDates(year, month);
  const startDate = parseDateKey(dates[0]);
  const endDate = parseDateKey(dates[dates.length - 1]);

  const [bazaars, items] = await Promise.all([
    prisma.bazaar.findMany({
      where: { bazaarDate: { gte: startDate, lte: endDate } },
      select: { grandTotal: true },
    }),
    prisma.bazaarItem.findMany({
      where: { bazaar: { bazaarDate: { gte: startDate, lte: endDate } } },
      include: { category: { select: { name: true, slug: true } } },
    }),
  ]);

  const categoryMap = new Map<string, { name: string; slug: string; total: number }>();
  for (const item of items) {
    const key = item.categoryId;
    const existing = categoryMap.get(key) ?? {
      name: item.category.name,
      slug: item.category.slug,
      total: 0,
    };
    existing.total += toNumber(item.lineTotal);
    categoryMap.set(key, existing);
  }

  return {
    grandTotal: bazaars.reduce((sum, b) => sum + toNumber(b.grandTotal), 0),
    bazaarCount: bazaars.length,
    categoryTotals: Array.from(categoryMap.values()).sort((a, b) => b.total - a.total),
  };
}

export async function getBazaarById(id: string): Promise<BazaarDetail | null> {
  const bazaar = await prisma.bazaar.findUnique({
    where: { id },
    include: {
      purchasedBy: { select: { id: true, name: true } },
      items: {
        include: { category: true },
        orderBy: { category: { sortOrder: "asc" } },
      },
    },
  });

  if (!bazaar) return null;

  return {
    id: bazaar.id,
    bazaarDate: bazaar.bazaarDate.toISOString().split("T")[0],
    shopName: bazaar.shopName,
    invoiceNumber: bazaar.invoiceNumber,
    paymentMethod: bazaar.paymentMethod,
    notes: bazaar.notes,
    grandTotal: toNumber(bazaar.grandTotal),
    purchasedBy: bazaar.purchasedBy,
    items: bazaar.items.map((item) => ({
      id: item.id,
      categoryId: item.categoryId,
      categoryName: item.category.name,
      categorySlug: item.category.slug,
      customName: item.customName,
      quantity: toNumber(item.quantity),
      unit: item.unit,
      unitPrice: toNumber(item.unitPrice),
      lineTotal: toNumber(item.lineTotal),
      defaultUnit: item.category.defaultUnit,
    })),
  };
}

export async function getLatestBazaar(): Promise<BazaarDetail | null> {
  const latest = await prisma.bazaar.findFirst({
    orderBy: { bazaarDate: "desc" },
    select: { id: true },
  });
  if (!latest) return null;
  return getBazaarById(latest.id);
}

type BazaarItemInput = {
  categoryId: string;
  customName?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
};

type BazaarInput = {
  bazaarDate: string;
  purchasedById: string;
  shopName: string;
  invoiceNumber?: string;
  paymentMethod: string;
  notes?: string;
  items: BazaarItemInput[];
};

function computeLineTotal(quantity: number, unitPrice: number): number {
  return Math.round(quantity * unitPrice * 100) / 100;
}

export async function createBazaar(data: BazaarInput) {
  const grandTotal = data.items.reduce(
    (sum, item) => sum + computeLineTotal(item.quantity, item.unitPrice),
    0,
  );

  return prisma.bazaar.create({
    data: {
      bazaarDate: parseDateKey(data.bazaarDate),
      purchasedById: data.purchasedById,
      shopName: data.shopName.trim(),
      invoiceNumber: data.invoiceNumber?.trim() || null,
      paymentMethod: data.paymentMethod as "CASH" | "BKASH" | "NAGAD" | "BANK" | "CREDIT",
      notes: data.notes?.trim() || null,
      grandTotal,
      items: {
        create: data.items.map((item) => ({
          categoryId: item.categoryId,
          customName: item.customName?.trim() || null,
          quantity: item.quantity,
          unit: item.unit,
          unitPrice: item.unitPrice,
          lineTotal: computeLineTotal(item.quantity, item.unitPrice),
        })),
      },
    },
  });
}

export async function updateBazaar(id: string, data: BazaarInput) {
  const grandTotal = data.items.reduce(
    (sum, item) => sum + computeLineTotal(item.quantity, item.unitPrice),
    0,
  );

  return prisma.$transaction(async (tx) => {
    await tx.bazaarItem.deleteMany({ where: { bazaarId: id } });
    return tx.bazaar.update({
      where: { id },
      data: {
        bazaarDate: parseDateKey(data.bazaarDate),
        purchasedById: data.purchasedById,
        shopName: data.shopName.trim(),
        invoiceNumber: data.invoiceNumber?.trim() || null,
        paymentMethod: data.paymentMethod as "CASH" | "BKASH" | "NAGAD" | "BANK" | "CREDIT",
        notes: data.notes?.trim() || null,
        grandTotal,
        items: {
          create: data.items.map((item) => ({
            categoryId: item.categoryId,
            customName: item.customName?.trim() || null,
            quantity: item.quantity,
            unit: item.unit,
            unitPrice: item.unitPrice,
            lineTotal: computeLineTotal(item.quantity, item.unitPrice),
          })),
        },
      },
    });
  });
}

export async function deleteBazaar(id: string) {
  return prisma.bazaar.delete({ where: { id } });
}

export async function getActiveMembersForBazaar() {
  return prisma.member.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true },
  });
}
