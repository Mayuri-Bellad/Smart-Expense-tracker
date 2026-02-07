import { useIncomes, useExpenses } from "@/hooks/use-finance";
import { LayoutShell } from "@/components/layout-shell";
import { StatsCard } from "@/components/stats-card";
import { Wallet, TrendingDown, TrendingUp, PieChart } from "lucide-react";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar 
} from "recharts";
import { format, parseISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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

  const totalIncome = incomes?.reduce((sum, item) => sum + Number(item.amount), 0) || 0;
  const totalExpense = expenses?.reduce((sum, item) => sum + Number(item.amount), 0) || 0;
  const balance = totalIncome - totalExpense;

  // Prepare chart data - aggregating by date
  const chartMap = new Map();
  
  incomes?.forEach(inc => {
    const date = format(parseISO(inc.date as unknown as string), 'yyyy-MM-dd');
    if (!chartMap.has(date)) chartMap.set(date, { date, income: 0, expense: 0 });
    chartMap.get(date).income += Number(inc.amount);
  });

  expenses?.forEach(exp => {
    const date = format(parseISO(exp.date as unknown as string), 'yyyy-MM-dd');
    if (!chartMap.has(date)) chartMap.set(date, { date, income: 0, expense: 0 });
    chartMap.get(date).expense += Number(exp.amount);
  });

  const chartData = Array.from(chartMap.values())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map(item => ({
      ...item,
      displayDate: format(parseISO(item.date), 'MMM dd')
    }));

  return (
    <LayoutShell>
      <div>
        <h2 className="text-3xl font-display font-bold text-foreground">Dashboard</h2>
        <p className="text-muted-foreground mt-1">Financial overview at a glance</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatsCard
          title="Total Income"
          value={`$${totalIncome.toFixed(2)}`}
          icon={<TrendingUp className="w-6 h-6 text-emerald-500" />}
          gradient="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5"
          className="border-l-4 border-l-emerald-500"
        />
        <StatsCard
          title="Total Expense"
          value={`$${totalExpense.toFixed(2)}`}
          icon={<TrendingDown className="w-6 h-6 text-rose-500" />}
          gradient="bg-gradient-to-br from-rose-500/10 to-rose-500/5"
          className="border-l-4 border-l-rose-500"
        />
        <StatsCard
          title="Total Balance"
          value={`$${balance.toFixed(2)}`}
          icon={<Wallet className="w-6 h-6 text-primary" />}
          gradient="bg-gradient-to-br from-primary/10 to-primary/5"
          className="border-l-4 border-l-primary"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-7">
        <Card className="md:col-span-4 border-none shadow-lg shadow-black/5 rounded-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="w-5 h-5 text-primary" />
              Overview
            </CardTitle>
            <CardDescription>Income vs Expense trends over time</CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="displayDate" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Area type="monotone" dataKey="income" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorIncome)" />
                  <Area type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={3} fillOpacity={1} fill="url(#colorExpense)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-3 border-none shadow-lg shadow-black/5 rounded-2xl">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest transactions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {[...(incomes || []), ...(expenses || [])]
                .sort((a, b) => new Date(b.date as unknown as string).getTime() - new Date(a.date as unknown as string).getTime())
                .slice(0, 5)
                .map((item, i) => {
                  const isExpense = 'category' in item;
                  return (
                    <div key={`${item.id}-${i}`} className="flex items-center justify-between group">
                       <div className="flex items-center gap-3">
                         <div className={`
                           w-10 h-10 rounded-full flex items-center justify-center 
                           ${isExpense ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}
                         `}>
                           {isExpense ? <TrendingDown className="w-5 h-5" /> : <TrendingUp className="w-5 h-5" />}
                         </div>
                         <div>
                           <p className="text-sm font-semibold">{item.description}</p>
                           <p className="text-xs text-muted-foreground">{format(parseISO(item.date as unknown as string), 'MMM dd, yyyy')}</p>
                         </div>
                       </div>
                       <div className={`font-bold ${isExpense ? 'text-rose-500' : 'text-emerald-500'}`}>
                         {isExpense ? '-' : '+'}${Number(item.amount).toFixed(2)}
                       </div>
                    </div>
                  )
                })}
                {(!incomes?.length && !expenses?.length) && (
                  <div className="text-center py-8 text-muted-foreground">No recent activity</div>
                )}
            </div>
          </CardContent>
        </Card>
      </div>
    </LayoutShell>
  );
}
