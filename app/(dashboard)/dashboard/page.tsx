import { Suspense } from "react";
import Link from "next/link";
import { FileText, Settings, UtensilsCrossed, Users } from "lucide-react";
import { getDashboardStats } from "@/server/repositories/settings.repository";
import { getMealsPerMember, getMonthlyTrend } from "@/server/repositories/meal.repository";
import { getCurrentYearMonth } from "@/lib/date-utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardCharts } from "@/features/dashboard/components/dashboard-charts";

async function StatsCards() {
  const stats = await getDashboardStats();

  const cards = [
    { title: "Today's Meals", value: stats.todayTotal, desc: "Total meals today" },
    { title: "This Month", value: stats.monthTotal, desc: "Current month total" },
    { title: "Active Members", value: stats.activeMembers, desc: "Currently active" },
    { title: "Recent Updates", value: stats.recentUpdates.length, desc: "Latest changes" },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="pb-2">
            <CardDescription>{card.title}</CardDescription>
            <CardTitle className="text-3xl">{card.value}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">{card.desc}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

async function RecentActivity() {
  const stats = await getDashboardStats();

  if (stats.recentUpdates.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>No recent meal updates</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Meal Updates</CardTitle>
        <CardDescription>Latest changes from audit log</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {stats.recentUpdates.map((update) => (
            <div
              key={update.id}
              className="flex items-center justify-between rounded-lg border p-3 text-sm"
            >
              <div>
                <p className="font-medium">
                  {update.userEmail ?? "System"} — {update.action} {update.entity}
                </p>
                <p className="text-muted-foreground">
                  {update.newValue !== null ? `Value: ${update.newValue}` : "—"}
                </p>
              </div>
              <time className="text-xs text-muted-foreground">
                {new Date(update.createdAt).toLocaleString()}
              </time>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

async function ChartsSection() {
  const { year, month } = getCurrentYearMonth();
  const [mealsPerMember, monthlyTrend] = await Promise.all([
    getMealsPerMember(year, month),
    getMonthlyTrend(6),
  ]);

  return <DashboardCharts mealsPerMember={mealsPerMember} monthlyTrend={monthlyTrend} />;
}

export default function DashboardPage() {
  const { year, month } = getCurrentYearMonth();
  const quickActions = [
    { href: `/meals?year=${year}&month=${month}`, label: "Today's Meals", icon: UtensilsCrossed },
    { href: "/reports", label: "Monthly Report", icon: FileText },
    { href: "/members", label: "Members", icon: Users },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your mess meal statistics</p>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
        }
      >
        <StatsCards />
      </Suspense>

      <div className="grid gap-4 lg:grid-cols-2">
        <Suspense fallback={<Skeleton className="h-80" />}>
          <ChartsSection />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-80" />}>
          <RecentActivity />
        </Suspense>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex items-center gap-3 rounded-lg border p-4 transition-colors hover:bg-accent"
                >
                  <Icon className="h-5 w-5 text-muted-foreground" />
                  <span className="font-medium">{action.label}</span>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
