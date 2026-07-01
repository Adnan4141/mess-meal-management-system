import { z } from "zod";
import { BAZAAR_UNITS, PAYMENT_METHODS } from "@/lib/bazaar-constants";

const paymentValues = PAYMENT_METHODS.map((p) => p.value) as [string, ...string[]];
const unitValues = [...BAZAAR_UNITS] as [string, ...string[]];

export const bazaarItemInputSchema = z.object({
  categoryId: z.string().min(1),
  customName: z.string().max(100).optional().or(z.literal("")),
  quantity: z.coerce.number().positive("Quantity must be greater than 0"),
  unit: z.enum(unitValues),
  unitPrice: z.coerce.number().nonnegative("Price cannot be negative"),
});

export const bazaarFormSchema = z.object({
  bazaarDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
  purchasedById: z.string().min(1, "Select who purchased"),
  shopName: z.string().min(1, "Shop name is required").max(150),
  invoiceNumber: z.string().max(100).optional().or(z.literal("")),
  paymentMethod: z.enum(paymentValues),
  notes: z.string().max(500).optional().or(z.literal("")),
  items: z.array(bazaarItemInputSchema).min(1, "Add at least one item"),
});

export type BazaarFormInput = z.infer<typeof bazaarFormSchema>;
export type BazaarItemInput = z.infer<typeof bazaarItemInputSchema>;
