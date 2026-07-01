export const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "BKASH", label: "bKash" },
  { value: "NAGAD", label: "Nagad" },
  { value: "BANK", label: "Bank" },
  { value: "CREDIT", label: "Credit" },
] as const;

export type PaymentMethodValue = (typeof PAYMENT_METHODS)[number]["value"];

export const BAZAAR_UNITS = ["kg", "g", "L", "ml", "pcs", "pack", "hali"] as const;
