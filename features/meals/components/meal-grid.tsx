"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { updateMealAction } from "@/actions/meals";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MEAL_OPTIONS } from "@/lib/constants";
import { entryKey, getMealCellClass } from "@/lib/date-utils";
import type { MealValue, MonthGridData, SessionUser } from "@/types";

type GridRow = {
  date: string;
  displayDate: string;
  total: number;
  [memberId: string]: string | number;
};

type Props = {
  initialData: MonthGridData;
  user: SessionUser;
  year: number;
  month: number;
  onMonthChange: (year: number, month: number) => void;
};

function useDebounce<T extends (...args: Parameters<T>) => void>(fn: T, delay: number) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fnRef = useRef(fn);

  useEffect(() => {
    fnRef.current = fn;
  }, [fn]);

  return useCallback(
    (...args: Parameters<T>) => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => fnRef.current(...args), delay);
    },
    [delay],
  );
}

function MealCell({
  memberId,
  date,
  value,
  editable,
  onChange,
  cellId,
  onFocusCell,
}: {
  memberId: string;
  date: string;
  value: MealValue;
  editable: boolean;
  onChange: (memberId: string, date: string, meal: MealValue) => void;
  cellId: string;
  onFocusCell: (cellId: string) => void;
}) {
  if (!editable) {
    return (
      <div className={`flex h-9 items-center justify-center text-sm ${getMealCellClass(value)}`}>
        {value}
      </div>
    );
  }

  return (
    <Select
      value={String(value)}
      onValueChange={(v) => onChange(memberId, date, Number(v) as MealValue)}
    >
      <SelectTrigger
        id={cellId}
        data-cell-id={cellId}
        className={`h-9 border-0 shadow-none focus:ring-2 ${getMealCellClass(value)}`}
        onFocus={() => onFocusCell(cellId)}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {MEAL_OPTIONS.map((opt) => (
          <SelectItem key={opt.value} value={String(opt.value)}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function MealGrid({ initialData, user, year, month, onMonthChange }: Props) {
  const [gridData, setGridData] = useState(initialData);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setGridData(initialData);
  }, [initialData]);

  const mutation = useMutation({
    mutationFn: updateMealAction,
    onSuccess: (result) => {
      if (result.success && result.data) {
        setGridData(result.data);
        toast.success("Saved");
      } else if (!result.success) {
        toast.error(result.error);
        setGridData(initialData);
      }
    },
    onError: () => {
      toast.error("Failed to save");
      setGridData(initialData);
    },
  });

  const debouncedSave = useDebounce(
    (memberId: string, date: string, meal: MealValue) => {
      mutation.mutate({ memberId, date, meal });
    },
    300,
  );

  const handleChange = useCallback(
    (memberId: string, date: string, meal: MealValue) => {
      setGridData((prev) => {
        const key = entryKey(memberId, date);
        const newEntries = { ...prev.entries, [key]: meal };

        const rowTotals = { ...prev.rowTotals };
        let oldRowTotal = 0;
        for (const m of prev.members) {
          const k = entryKey(m.id, date);
          oldRowTotal += newEntries[k] ?? prev.entries[k] ?? 0;
        }
        rowTotals[date] = oldRowTotal;

        const memberTotals = { ...prev.memberTotals };
        let memberTotal = 0;
        for (const d of prev.dates) {
          const k = entryKey(memberId, d);
          memberTotal += newEntries[k] ?? prev.entries[k] ?? 0;
        }
        memberTotals[memberId] = memberTotal;

        const grandTotal = Object.values(memberTotals).reduce((s, v) => s + v, 0);

        for (const d of prev.dates) {
          let rt = 0;
          for (const m of prev.members) {
            const k = entryKey(m.id, d);
            rt += newEntries[k] ?? prev.entries[k] ?? 0;
          }
          rowTotals[d] = rt;
        }

        return {
          ...prev,
          entries: newEntries,
          rowTotals,
          memberTotals,
          grandTotal,
        };
      });

      debouncedSave(memberId, date, meal);
    },
    [debouncedSave],
  );

  const canEdit = (memberId: string) =>
    user.role === "ADMIN" || user.memberId === memberId;

  const rows: GridRow[] = useMemo(
    () =>
      gridData.dates.map((date) => {
        const row: GridRow = {
          date,
          displayDate: new Date(date + "T00:00:00").toLocaleDateString("en-US", {
            weekday: "short",
            day: "numeric",
            month: "short",
          }),
          total: gridData.rowTotals[date] ?? 0,
        };
        for (const member of gridData.members) {
          row[member.id] = gridData.entries[entryKey(member.id, date)] ?? 0;
        }
        return row;
      }),
    [gridData],
  );

  const columns: ColumnDef<GridRow>[] = useMemo(() => {
    const cols: ColumnDef<GridRow>[] = [
      {
        id: "date",
        accessorKey: "displayDate",
        header: "Date",
        cell: ({ row }) => (
          <div className="whitespace-nowrap px-2 text-sm font-medium">{row.original.displayDate}</div>
        ),
        size: 120,
      },
    ];

    for (const member of gridData.members) {
      cols.push({
        id: member.id,
        accessorKey: member.id,
        header: () => (
          <div className="text-center text-xs font-semibold">
            {member.name}
            {!member.isActive && (
              <span className="ml-1 text-muted-foreground">(inactive)</span>
            )}
          </div>
        ),
        cell: ({ row }) => {
          const date = row.original.date;
          const value = (row.original[member.id] as MealValue) ?? 0;
          const cellId = `cell-${member.id}-${date}`;
          return (
            <MealCell
              memberId={member.id}
              date={date}
              value={value}
              editable={canEdit(member.id)}
              onChange={handleChange}
              cellId={cellId}
              onFocusCell={() => {}}
            />
          );
        },
        size: 100,
      });
    }

    cols.push({
      id: "total",
      accessorKey: "total",
      header: () => <div className="text-center font-semibold">Total</div>,
      cell: ({ row }) => (
        <div className="flex h-9 items-center justify-center bg-muted/50 text-sm font-semibold">
          {row.original.total}
        </div>
      ),
      size: 70,
    });

    return cols;
  }, [gridData.members, handleChange, user]);

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const active = document.activeElement as HTMLElement;
    const cellId = active?.dataset?.cellId;
    if (!cellId || !tableRef.current) return;

    const allCells = Array.from(
      tableRef.current.querySelectorAll<HTMLElement>("[data-cell-id]"),
    );
    const idx = allCells.findIndex((el) => el.dataset.cellId === cellId);
    if (idx === -1) return;

    const memberCount = gridData.members.length;
    let nextIdx = idx;

    switch (e.key) {
      case "ArrowRight":
      case "Tab":
        if (!e.shiftKey) nextIdx = Math.min(idx + 1, allCells.length - 1);
        else nextIdx = Math.max(idx - 1, 0);
        e.preventDefault();
        break;
      case "ArrowLeft":
        nextIdx = Math.max(idx - 1, 0);
        e.preventDefault();
        break;
      case "ArrowDown":
        nextIdx = Math.min(idx + memberCount, allCells.length - 1);
        e.preventDefault();
        break;
      case "ArrowUp":
        nextIdx = Math.max(idx - memberCount, 0);
        e.preventDefault();
        break;
      default:
        return;
    }

    allCells[nextIdx]?.focus();
  }, [gridData.members.length]);

  useEffect(() => {
    const el = tableRef.current;
    if (!el) return;
    el.addEventListener("keydown", handleKeyDown);
    return () => el.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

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
    onMonthChange(newYear, newMonth);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => goMonth(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="min-w-[180px] text-center text-lg font-semibold">{monthName}</h2>
          <Button variant="outline" size="icon" onClick={() => goMonth(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        {mutation.isPending && (
          <span className="text-sm text-muted-foreground">Saving...</span>
        )}
      </div>

      <div ref={tableRef} className="overflow-auto rounded-lg border" style={{ maxHeight: "calc(100vh - 320px)" }}>
        <table className="w-full min-w-max border-collapse text-sm">
          <thead className="sticky top-0 z-20 bg-muted">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header, i) => (
                  <th
                    key={header.id}
                    className={`border-b border-r px-1 py-2 text-left ${
                      i === 0 ? "sticky left-0 z-30 bg-muted" : ""
                    } ${header.id === "total" ? "sticky right-0 z-30 bg-muted" : ""}`}
                    style={{ minWidth: header.getSize() }}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="hover:bg-muted/30">
                {row.getVisibleCells().map((cell, i) => (
                  <td
                    key={cell.id}
                    className={`border-b border-r p-0 ${
                      i === 0 ? "sticky left-0 z-10 bg-background" : ""
                    } ${cell.column.id === "total" ? "sticky right-0 z-10 bg-background" : ""}`}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-lg border bg-card p-4">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Monthly Total
        </h3>
        <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
          {gridData.members.map((member) => (
            <div key={member.id} className="flex justify-between rounded-md border px-3 py-2 text-sm">
              <span>{member.name}</span>
              <span className="font-semibold">{gridData.memberTotals[member.id] ?? 0}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between border-t pt-4">
          <span className="text-lg font-bold">Grand Total</span>
          <span className="text-2xl font-bold">{gridData.grandTotal}</span>
        </div>
      </div>
    </div>
  );
}
