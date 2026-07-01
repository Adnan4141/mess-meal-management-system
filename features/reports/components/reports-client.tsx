"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type DailyReport = {
  date: string;
  entries: { member: { name: string }; meal: number }[];
  total: number;
};

type MonthlyReport = {
  year: number;
  month: number;
  members: { id: string; name: string; total: number }[];
  dailyTotals: Record<string, number>;
  grandTotal: number;
};

type MemberReport = {
  member: { name: string };
  daily: { date: string; meal: number }[];
  total: number;
  year: number;
  month: number;
};

type MemberOption = { id: string; name: string; isActive: boolean };

export function ReportsClient({
  dailyReport,
  monthlyReport,
  memberReport,
  members,
  filters,
}: {
  dailyReport: DailyReport | null;
  monthlyReport: MonthlyReport;
  memberReport: MemberReport | null;
  members: MemberOption[];
  filters: { year: number; month: number; date: string; memberId: string };
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set(key, value);
    router.push(`/reports?${params.toString()}`);
  };

  const exportUrl = (format: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("format", format);
    return `/api/export/report?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label>Year</Label>
              <Input
                type="number"
                value={filters.year}
                onChange={(e) => updateFilter("year", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Month</Label>
              <Input
                type="number"
                min={1}
                max={12}
                value={filters.month}
                onChange={(e) => updateFilter("month", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={filters.date}
                onChange={(e) => updateFilter("date", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Member</Label>
              <Select
                value={filters.memberId || "all"}
                onValueChange={(v) => updateFilter("memberId", v === "all" ? "" : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All members" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All members</SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href={exportUrl("csv")}>
                <Download className="mr-2 h-4 w-4" />
                Export CSV
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href={exportUrl("xlsx")}>
                <Download className="mr-2 h-4 w-4" />
                Export Excel
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href={exportUrl("pdf")}>
                <Download className="mr-2 h-4 w-4" />
                Export PDF
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="monthly">
        <TabsList>
          <TabsTrigger value="daily">Daily Report</TabsTrigger>
          <TabsTrigger value="monthly">Monthly Report</TabsTrigger>
          <TabsTrigger value="member">Member Report</TabsTrigger>
        </TabsList>

        <TabsContent value="daily">
          <Card>
            <CardHeader>
              <CardTitle>Daily Report — {filters.date}</CardTitle>
            </CardHeader>
            <CardContent>
              {dailyReport ? (
                <div className="space-y-2">
                  {dailyReport.entries.map((entry, i) => (
                    <div key={i} className="flex justify-between border-b py-2 text-sm">
                      <span>{entry.member.name}</span>
                      <span className="font-medium">{entry.meal}</span>
                    </div>
                  ))}
                  <div className="flex justify-between pt-4 font-bold">
                    <span>Total</span>
                    <span>{dailyReport.total}</span>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">No data for this date</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monthly">
          <Card>
            <CardHeader>
              <CardTitle>
                Monthly Report — {filters.month}/{filters.year}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {monthlyReport.members.map((m) => (
                  <div key={m.id} className="flex justify-between border-b py-2 text-sm">
                    <span>{m.name}</span>
                    <span className="font-medium">{m.total}</span>
                  </div>
                ))}
                <div className="flex justify-between pt-4 font-bold">
                  <span>Grand Total</span>
                  <span>{monthlyReport.grandTotal}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="member">
          <Card>
            <CardHeader>
              <CardTitle>
                Member Report
                {memberReport ? ` — ${memberReport.member.name}` : ""}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {memberReport ? (
                <div className="max-h-96 space-y-1 overflow-auto">
                  {memberReport.daily.map((d) => (
                    <div key={d.date} className="flex justify-between border-b py-1 text-sm">
                      <span>{d.date}</span>
                      <span className="font-medium">{d.meal}</span>
                    </div>
                  ))}
                  <div className="flex justify-between pt-4 font-bold">
                    <span>Total</span>
                    <span>{memberReport.total}</span>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">Select a member to view report</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
