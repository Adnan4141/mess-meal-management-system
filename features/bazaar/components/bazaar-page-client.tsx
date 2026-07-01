"use client";

import { useCallback, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteBazaarAction } from "@/actions/bazaar";
import { BazaarFormDialog } from "@/features/bazaar/components/bazaar-form-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PAYMENT_METHODS } from "@/lib/bazaar-constants";
import type {
  BazaarCategory,
  BazaarDetail,
  BazaarListItem,
  BazaarMonthSummary,
} from "@/types/bazaar";

type Member = { id: string; name: string };

function formatBdt(amount: number): string {
  return `৳${amount.toLocaleString("en-BD", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function paymentLabel(method: string): string {
  return PAYMENT_METHODS.find((p) => p.value === method)?.label ?? method;
}

type Props = {
  bazaars: BazaarListItem[];
  summary: BazaarMonthSummary;
  categories: BazaarCategory[];
  members: Member[];
  year: number;
  month: number;
};

export function BazaarPageClient({ bazaars, summary, categories, members, year, month }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [formOpen, setFormOpen] = useState(false);
  const [editDetail, setEditDetail] = useState<BazaarDetail | null>(null);

  const monthName = new Date(year, month - 1).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });

  const goMonth = (delta: number) => {
    let newMonth = month + delta;
    let newYear = year;
    if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    } else if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    }
    const params = new URLSearchParams(searchParams.toString());
    params.set("year", String(newYear));
    params.set("month", String(newMonth));
    router.push(`/bazaar?${params.toString()}`);
  };

  const handleNew = () => {
    setEditDetail(null);
    setFormOpen(true);
  };

  const handleEdit = async (id: string) => {
    const { getBazaarDetailAction } = await import("@/actions/bazaar");
    const detail = await getBazaarDetailAction(id);
    if (!detail) {
      toast.error("Could not load bazaar entry");
      return;
    }
    setEditDetail(detail);
    setFormOpen(true);
  };

  const handleDelete = (id: string) => {
    if (!confirm("Delete this bazaar entry?")) return;
    startTransition(async () => {
      const result = await deleteBazaarAction(id);
      if (result.success) {
        toast.success("Bazaar deleted");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  };

  const onSuccess = useCallback(() => {
    router.refresh();
  }, [router]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => goMonth(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="min-w-[180px] text-center text-lg font-semibold">{monthName}</h2>
          <Button variant="outline" size="icon" onClick={() => goMonth(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <Button onClick={handleNew}>
          <Plus className="mr-2 h-4 w-4" />
          New Bazaar
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Monthly Spend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{formatBdt(summary.grandTotal)}</p>
            <p className="text-xs text-muted-foreground">{summary.bazaarCount} entries</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Top Categories
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summary.categoryTotals.length === 0 ? (
              <p className="text-sm text-muted-foreground">No data this month</p>
            ) : (
              <div className="space-y-1">
                {summary.categoryTotals.slice(0, 4).map((cat) => (
                  <div key={cat.slug} className="flex justify-between text-sm">
                    <span>{cat.name}</span>
                    <span className="font-medium">{formatBdt(cat.total)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {bazaars.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-lg font-medium">No bazaar entries this month</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Tap &quot;New Bazaar&quot; to record your first purchase
            </p>
            <Button className="mt-4" onClick={handleNew}>
              <Plus className="mr-2 h-4 w-4" />
              New Bazaar
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Date</th>
                <th className="px-4 py-3 text-left font-medium">Purchased By</th>
                <th className="px-4 py-3 text-left font-medium">Shop</th>
                <th className="px-4 py-3 text-left font-medium">Payment</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {bazaars.map((b) => (
                <tr key={b.id} className="border-t hover:bg-muted/30">
                  <td className="px-4 py-3">
                    {new Date(b.bazaarDate + "T00:00:00").toLocaleDateString("en-US", {
                      day: "numeric",
                      month: "short",
                    })}
                  </td>
                  <td className="px-4 py-3">{b.purchasedBy.name}</td>
                  <td className="px-4 py-3">{b.shopName}</td>
                  <td className="px-4 py-3">{paymentLabel(b.paymentMethod)}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    {formatBdt(b.grandTotal)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleEdit(b.id)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => handleDelete(b.id)}
                        disabled={pending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <BazaarFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        categories={categories}
        members={members}
        editDetail={editDetail}
        onSuccess={onSuccess}
      />
    </div>
  );
}
