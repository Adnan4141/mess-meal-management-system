"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Copy, Loader2, Plus, Trash2 } from "lucide-react";
import {
  createBazaarAction,
  getLatestBazaarTemplateAction,
  updateBazaarAction,
} from "@/actions/bazaar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BAZAAR_UNITS, PAYMENT_METHODS } from "@/lib/bazaar-constants";
import { getTodayKey } from "@/lib/date-utils";
import type {
  BazaarCategory,
  BazaarDetail,
  BazaarFormLine,
} from "@/types/bazaar";

type Member = { id: string; name: string };

function buildLinesFromCategories(categories: BazaarCategory[]): BazaarFormLine[] {
  return categories.map((cat) => ({
    categoryId: cat.id,
    categoryName: cat.name,
    categorySlug: cat.slug,
    defaultUnit: cat.defaultUnit,
    customName: "",
    quantity: "",
    unit: cat.defaultUnit,
    unitPrice: "",
  }));
}

function mergeDetailIntoLines(
  categories: BazaarCategory[],
  detail: BazaarDetail,
): BazaarFormLine[] {
  const base = buildLinesFromCategories(categories);
  const itemMap = new Map(detail.items.map((i) => [i.categoryId, i]));

  return base.map((line) => {
    const existing = itemMap.get(line.categoryId);
    if (!existing) return line;
    return {
      ...line,
      customName: existing.customName ?? "",
      quantity: String(existing.quantity),
      unit: existing.unit,
      unitPrice: String(existing.unitPrice),
    };
  });
}

function computeGrandTotal(lines: BazaarFormLine[]): number {
  return lines.reduce((sum, line) => {
    const qty = parseFloat(line.quantity);
    const price = parseFloat(line.unitPrice);
    if (!qty || !price || qty <= 0) return sum;
    return sum + Math.round(qty * price * 100) / 100;
  }, 0);
}

function formatBdt(amount: number): string {
  return `৳${amount.toLocaleString("en-BD", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: BazaarCategory[];
  members: Member[];
  editDetail?: BazaarDetail | null;
  onSuccess: () => void;
};

type FormBodyProps = {
  categories: BazaarCategory[];
  members: Member[];
  editDetail?: BazaarDetail | null;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
};

function BazaarFormBody({
  categories,
  members,
  editDetail,
  onOpenChange,
  onSuccess,
}: FormBodyProps) {
  const [pending, startTransition] = useTransition();
  const [bazaarDate, setBazaarDate] = useState(editDetail?.bazaarDate ?? getTodayKey());
  const [purchasedById, setPurchasedById] = useState(
    editDetail?.purchasedBy.id ?? members[0]?.id ?? "",
  );
  const [shopName, setShopName] = useState(editDetail?.shopName ?? "");
  const [invoiceNumber, setInvoiceNumber] = useState(editDetail?.invoiceNumber ?? "");
  const [paymentMethod, setPaymentMethod] = useState<string>(editDetail?.paymentMethod ?? "CASH");
  const [notes, setNotes] = useState(editDetail?.notes ?? "");
  const [lines, setLines] = useState<BazaarFormLine[]>(() =>
    editDetail
      ? mergeDetailIntoLines(categories, editDetail)
      : buildLinesFromCategories(categories),
  );
  const [extraOthers, setExtraOthers] = useState<BazaarFormLine[]>([]);

  const isEdit = !!editDetail;

  const allLines = useMemo(() => {
    const standard = lines.filter((l) => l.categorySlug !== "others");
    const othersLine = lines.find((l) => l.categorySlug === "others");
    return othersLine ? [...standard, othersLine, ...extraOthers] : [...standard, ...extraOthers];
  }, [lines, extraOthers]);

  const grandTotal = useMemo(() => computeGrandTotal(allLines), [allLines]);

  const updateLine = (categoryId: string, patch: Partial<BazaarFormLine>, isExtra = false) => {
    const setter = isExtra ? setExtraOthers : setLines;
    setter((prev) =>
      prev.map((line) => (line.categoryId === categoryId ? { ...line, ...patch } : line)),
    );
  };

  const addExtraOthers = () => {
    const others = categories.find((c) => c.slug === "others");
    if (!others) return;
    setExtraOthers((prev) => [
      ...prev,
      {
        categoryId: `${others.id}-extra-${prev.length}`,
        categoryName: "Others",
        categorySlug: "others",
        defaultUnit: others.defaultUnit,
        customName: "",
        quantity: "",
        unit: others.defaultUnit,
        unitPrice: "",
      },
    ]);
  };

  const removeExtraOthers = (categoryId: string) => {
    setExtraOthers((prev) => prev.filter((l) => l.categoryId !== categoryId));
  };

  const handleCopyLast = () => {
    startTransition(async () => {
      const latest = await getLatestBazaarTemplateAction();
      if (!latest) {
        toast.error("No previous bazaar entry to copy");
        return;
      }
      setShopName(latest.shopName);
      setPaymentMethod(latest.paymentMethod);
      setPurchasedById(latest.purchasedBy.id);
      setLines(mergeDetailIntoLines(categories, latest));
      setExtraOthers([]);
      toast.success("Copied from last bazaar — update quantities & prices");
    });
  };

  const handleSubmit = () => {
    const othersCategory = categories.find((c) => c.slug === "others");
    const filledItems = allLines
      .filter((line) => {
        const qty = parseFloat(line.quantity);
        const price = parseFloat(line.unitPrice);
        return qty > 0 && price >= 0;
      })
      .map((line) => {
        const isOthers =
          line.categorySlug === "others" || line.categoryId.startsWith(othersCategory?.id ?? "");
        const realCategoryId = isOthers ? (othersCategory?.id ?? line.categoryId) : line.categoryId;
        return {
          categoryId: realCategoryId.split("-extra-")[0],
          customName: isOthers ? line.customName : undefined,
          quantity: parseFloat(line.quantity),
          unit: line.unit,
          unitPrice: parseFloat(line.unitPrice),
        };
      });

    if (filledItems.length === 0) {
      toast.error("Add at least one item with quantity and price");
      return;
    }

    const payload = {
      bazaarDate,
      purchasedById,
      shopName,
      invoiceNumber,
      paymentMethod,
      notes,
      items: filledItems,
    };

    startTransition(async () => {
      const result = isEdit
        ? await updateBazaarAction(editDetail!.id, payload)
        : await createBazaarAction(payload);

      if (result.success) {
        toast.success(isEdit ? "Bazaar updated" : `Bazaar saved — ${formatBdt(grandTotal)}`);
        onOpenChange(false);
        onSuccess();
      } else {
        toast.error(result.error);
      }
    });
  };

  const renderLine = (line: BazaarFormLine, isExtra = false) => {
    const qty = parseFloat(line.quantity) || 0;
    const price = parseFloat(line.unitPrice) || 0;
    const lineTotal = qty > 0 && price >= 0 ? Math.round(qty * price * 100) / 100 : 0;
    const isOthers = line.categorySlug === "others";

    return (
      <tr key={line.categoryId} className="border-b">
        <td className="px-2 py-1.5 text-sm font-medium">
          <div className="flex items-center gap-1">
            {line.categoryName}
            {isExtra && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => removeExtraOthers(line.categoryId)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
          </div>
          {isOthers && (
            <Input
              placeholder="Item name"
              value={line.customName}
              onChange={(e) => updateLine(line.categoryId, { customName: e.target.value }, isExtra)}
              className="mt-1 h-7 text-xs"
            />
          )}
        </td>
        <td className="px-1 py-1.5">
          <Input
            type="number"
            min={0}
            step="any"
            placeholder="0"
            value={line.quantity}
            onChange={(e) => updateLine(line.categoryId, { quantity: e.target.value }, isExtra)}
            className="h-8 text-center"
          />
        </td>
        <td className="px-1 py-1.5">
          <Select
            value={line.unit}
            onValueChange={(v) => updateLine(line.categoryId, { unit: v }, isExtra)}
          >
            <SelectTrigger className="h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BAZAAR_UNITS.map((u) => (
                <SelectItem key={u} value={u}>
                  {u}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </td>
        <td className="px-1 py-1.5">
          <Input
            type="number"
            min={0}
            step="any"
            placeholder="0"
            value={line.unitPrice}
            onChange={(e) => updateLine(line.categoryId, { unitPrice: e.target.value }, isExtra)}
            className="h-8 text-center"
          />
        </td>
        <td className="px-2 py-1.5 text-right text-sm font-semibold tabular-nums">
          {lineTotal > 0 ? formatBdt(lineTotal) : "—"}
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input
                type="date"
                value={bazaarDate}
                onChange={(e) => setBazaarDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Purchased By</Label>
              <Select value={purchasedById} onValueChange={setPurchasedById}>
                <SelectTrigger>
                  <SelectValue placeholder="Select member" />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Shop Name</Label>
              <Input
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="Karwan Bazar"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Payment</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Invoice # (optional)</Label>
              <Input
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="INV-001"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Notes (optional)</Label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any notes..."
              />
            </div>
          </div>

          {!isEdit && (
            <Button type="button" variant="outline" size="sm" onClick={handleCopyLast} disabled={pending}>
              <Copy className="mr-2 h-4 w-4" />
              Copy from last bazaar
            </Button>
          )}

          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="px-2 py-2 text-left font-medium">Item</th>
                  <th className="px-1 py-2 text-center font-medium w-20">Qty</th>
                  <th className="px-1 py-2 text-center font-medium w-20">Unit</th>
                  <th className="px-1 py-2 text-center font-medium w-24">Price</th>
                  <th className="px-2 py-2 text-right font-medium w-24">Total</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => renderLine(line))}
                {extraOthers.map((line) => renderLine(line, true))}
              </tbody>
            </table>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={addExtraOthers}>
            <Plus className="mr-2 h-4 w-4" />
            Add more Others
          </Button>

          <div className="flex items-center justify-between border-t pt-4">
            <span className="text-lg font-bold">Grand Total</span>
            <span className="text-2xl font-bold tabular-nums">{formatBdt(grandTotal)}</span>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSubmit} disabled={pending}>
              {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? "Update Bazaar" : "Save Bazaar"}
            </Button>
          </div>
    </div>
  );
}

export function BazaarFormDialog({
  open,
  onOpenChange,
  categories,
  members,
  editDetail,
  onSuccess,
}: Props) {
  const isEdit = !!editDetail;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Bazaar" : "New Bazaar Entry"}</DialogTitle>
          <DialogDescription>
            Fill only the items you bought — blank rows are skipped on save.
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <BazaarFormBody
            key={editDetail?.id ?? "new"}
            categories={categories}
            members={members}
            editDetail={editDetail}
            onOpenChange={onOpenChange}
            onSuccess={onSuccess}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
