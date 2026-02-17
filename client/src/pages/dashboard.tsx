import { useIncomes, useExpenses } from "@/hooks/use-finance";
import { LayoutShell } from "@/components/layout-shell";
import { StatsCard } from "@/components/stats-card";
import {
  Wallet,
  TrendingDown,
  TrendingUp,
  PieChart as PieIcon,
} from "lucide-react";

import {
  ResponsiveContainer,
  Tooltip,
  PieChart as RePieChart,
  Pie,
  Legend,
  Cell,
} from "recharts";

import { format, parseISO } from "date-fns";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: incomes, isLoading: loadingIncomes } = useIncomes();
  const { data: expenses, isLoading: loadingExpenses } = useExpenses();

  if (loadingIncomes || loadingExpenses) {
    return (
      <LayoutShell>
        <div className="space-y-8">
          <Skeleton className="h-10 w-48 rounded-xl" />
          <div className="grid gap-4 md:grid-cols-3">
            <Skeleton className="h-32 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
          </div>
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </LayoutShell>
    );
  }

  const totalIncome =
    incomes?.reduce((sum, item) => sum + Number(item.amount), 0) || 0;
  const totalExpense =
    expenses?.reduce((sum, item) => sum + Number(item.amount), 0) || 0;
  const balance = totalIncome - totalExpense;

  // Prepare chart data - aggregating by date (kept for future use)
  const chartMap = new Map<
    string,
    { date: string; income: number; expense: number }
  >();

  incomes?.forEach((inc) => {
    const date = format(parseISO(inc.date as unknown as string), "yyyy-MM-dd");
    if (!chartMap.has(date))
      chartMap.set(date, { date, income: 0, expense: 0 });
    chartMap.get(date)!.income += Number(inc.amount);
  });

  expenses?.forEach((exp) => {
    const date = format(parseISO(exp.date as unknown as string), "yyyy-MM-dd");
    if (!chartMap.has(date))
      chartMap.set(date, { date, income: 0, expense: 0 });
    chartMap.get(date)!.expense += Number(exp.amount);
  });

  const chartData = Array.from(chartMap.values())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((item) => ({
      ...item,
      displayDate: format(parseISO(item.date), "MMM dd"),
    }));

  return (
    <LayoutShell>
      <div>
        <h2 className="text-3xl font-display font-bold text-foreground">
          Dashboard
        </h2>
        <p className="text-muted-foreground mt-1">
          Financial overview at a glance
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatsCard
          title="Total Income"
          value={`₹ ${totalIncome.toFixed(2)}`}
          icon={<TrendingUp className="w-6 h-6 text-emerald-500" />}
          gradient="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5"
          className="border-l-4 border-l-emerald-500"
        />
        <StatsCard
          title="Total Expense"
          value={`₹ ${totalExpense.toFixed(2)}`}
          icon={<TrendingDown className="w-6 h-6 text-rose-500" />}
          gradient="bg-gradient-to-br from-rose-500/10 to-rose-500/5"
          className="border-l-4 border-l-rose-500"
        />
        <StatsCard
          title="Total Balance"
          value={`₹ ${balance.toFixed(2)}`}
          icon={<Wallet className="w-6 h-6 text-primary" />}
          gradient="bg-gradient-to-br from-primary/10 to-primary/5"
          className="border-l-4 border-l-primary"
        />
      </div>

      {/* Overview (Pie) + Recent Activity */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-1 border-none shadow-lg shadow-black/5 rounded-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieIcon className="w-5 h-5 text-primary" />
              Overview
            </CardTitle>
            <CardDescription>Income vs Expense summary</CardDescription>
          </CardHeader>

          <CardContent>
            <div className="h-[300px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RePieChart>
                  <Tooltip
                    content={({ payload }) => {
                      if (!payload || !payload.length) return null;

                      return (
                        <div
                          style={{
                            borderRadius: "12px",
                            border: "none",
                            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                            background: "white",
                            padding: "10px 14px",
                          }}
                        >
                          ₹ {payload[0].value}
                        </div>
                      );
                    }}
                  />

                  <Legend verticalAlign="bottom" height={36} />
                  <Pie
                    data={[
                      { name: "Income", value: totalIncome },
                      { name: "Expense", value: totalExpense },
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    <Cell fill="#10b981" />
                    <Cell fill="#ef4444" />
                  </Pie>
                </RePieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2 border-none shadow-lg shadow-black/5 rounded-2xl">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest transactions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {[...(incomes || []), ...(expenses || [])]
                .sort(
                  (a, b) =>
                    new Date(b.date as unknown as string).getTime() -
                    new Date(a.date as unknown as string).getTime(),
                )
                .slice(0, 5)
                .map((item, i) => {
                  const isExpense = "category" in item;
                  return (
                    <div
                      key={`${(item as any).id}-${i}`}
                      className="flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`
                            w-10 h-10 rounded-full flex items-center justify-center 
                            ${
                              isExpense
                                ? "bg-rose-100 text-rose-600"
                                : "bg-emerald-100 text-emerald-600"
                            }
                          `}
                        >
                          {isExpense ? (
                            <TrendingDown className="w-5 h-5" />
                          ) : (
                            <TrendingUp className="w-5 h-5" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-semibold">
                            {(item as any).description}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format(
                              parseISO(item.date as unknown as string),
                              "MMM dd, yyyy",
                            )}
                          </p>
                        </div>
                      </div>
                      <div
                        className={`font-bold ${
                          isExpense ? "text-rose-500" : "text-emerald-500"
                        }`}
                      >
                        {isExpense ? "-" : "+"} ₹{" "}
                        {Number((item as any).amount).toFixed(2)}
                      </div>
                    </div>
                  );
                })}

              {!incomes?.length && !expenses?.length && (
                <div className="text-center py-8 text-muted-foreground">
                  No recent activity
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </LayoutShell>
  );
}
