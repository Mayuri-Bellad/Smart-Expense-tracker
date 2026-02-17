import { useState } from "react";
import {
  useIncomes,
  useCreateIncome,
  useDeleteIncome,
} from "@/hooks/use-finance";
import { LayoutShell } from "@/components/layout-shell";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertIncomeSchema } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  Download,
  Plus,
  Trash2,
  CalendarIcon,
  Loader2,
  Briefcase,
  TrendingUp,
  Laptop,
  Home,
  Banknote,
  Gift,
  MoreHorizontal,
  GraduationCap,
} from "lucide-react";

import { cn } from "@/lib/utils";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const INCOME_SOURCES = [
  {
    value: "Salary",
    label: "Salary",
    icon: Briefcase,
    color: "text-blue-600",
    bg: "bg-blue-100",
  },
  {
    value: "Business",
    label: "Business",
    icon: TrendingUp,
    color: "text-emerald-600",
    bg: "bg-emerald-100",
  },
  {
    value: "Freelancing",
    label: "Freelancing",
    icon: Laptop,
    color: "text-indigo-600",
    bg: "bg-indigo-100",
  },
  {
    value: "Rental Income",
    label: "Rental Income",
    icon: Home,
    color: "text-amber-700",
    bg: "bg-amber-100",
  },
  {
    value: "Investment",
    label: "Investment",
    icon: TrendingUp,
    color: "text-green-600",
    bg: "bg-green-100",
  },
  {
    value: "Interest",
    label: "Interest",
    icon: Banknote,
    color: "text-teal-600",
    bg: "bg-teal-100",
  },
  {
    value: "Scholarship",
    label: "Scholarship",
    icon: GraduationCap,
    color: "text-purple-600",
    bg: "bg-purple-100",
  },
  {
    value: "Bonus/Gift",
    label: "Bonus / Gift",
    icon: Gift,
    color: "text-pink-600",
    bg: "bg-pink-100",
  },
  {
    value: "Other",
    label: "Other",
    icon: MoreHorizontal,
    color: "text-gray-600",
    bg: "bg-gray-100",
  },
];

// Frontend validation schema
const formSchema = insertIncomeSchema.extend({
  amount: z.coerce.number().min(0.01, "Amount must be positive"),
  date: z.coerce.date(),
});

export default function IncomesPage() {
  const { data: incomes, isLoading } = useIncomes();
  const createMutation = useCreateIncome();
  const deleteMutation = useDeleteIncome();
  const [open, setOpen] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      description: "",
      amount: "" as any,
      date: new Date(),
    },
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    const formattedData = {
      ...data,
      date: format(data.date, "yyyy-MM-dd"),
      amount: String(data.amount),
    };

    createMutation.mutate(formattedData, {
      onSuccess: () => {
        setOpen(false);
        form.reset({
          description: "",
          amount: "" as any,
          date: new Date(),
        });
      },
    });
  };

  const handleExport = () => {
    if (!incomes?.length) return;

    const headers = ["Date", "Description", "Amount"];
    const csvContent = [
      headers.join(","),
      ...incomes.map((i) => `${i.date},"${i.description}",${i.amount}`),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "incomes.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ✅ Aggregate incomes by date (sum all incomes of same day)
  const groupedIncomeByDay = (incomes ?? []).reduce(
    (acc, inc) => {
      const key = format(new Date(inc.date as string), "yyyy-MM-dd");
      acc[key] = (acc[key] ?? 0) + Number(inc.amount);
      return acc;
    },
    {} as Record<string, number>,
  );

  // ✅ Convert to chart array + sort by date
  const incomeDailyTotals = Object.entries(groupedIncomeByDay)
    .map(([dateKey, total]) => ({
      dateKey,
      name: format(new Date(dateKey), "MMM dd"),
      amount: total,
    }))
    .sort(
      (a, b) => new Date(a.dateKey).getTime() - new Date(b.dateKey).getTime(),
    );

  // ✅ Show only last 10 days
  const incomeChartData = incomeDailyTotals.slice(-10);

  // ✅ Icon helper (income type)
  const getIncomeIcon = (value: string) => {
    const src =
      INCOME_SOURCES.find((s) => s.value === value) ||
      INCOME_SOURCES[INCOME_SOURCES.length - 1];

    const Icon = src.icon;

    return (
      <div className={`p-2 rounded-lg ${src.bg} ${src.color}`}>
        <Icon className="w-4 h-4" />
      </div>
    );
  };

  return (
    <LayoutShell>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-foreground">
            Incomes
          </h2>
          <p className="text-muted-foreground mt-1">
            Track your revenue sources
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={!incomes?.length}
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/20">
                <Plus className="w-4 h-4 mr-2" />
                Add Income
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add Income</DialogTitle>
                <DialogDescription>
                  Record a new income source.
                </DialogDescription>
              </DialogHeader>

              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-4"
                >
                  {/* ✅ Income type dropdown WITH ICONS */}
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Income Type</FormLabel>

                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger className="bg-white border border-input shadow-sm">
                              <SelectValue placeholder="Select income type" />
                            </SelectTrigger>
                          </FormControl>

                          <SelectContent className="bg-white border shadow-md">
                            {INCOME_SOURCES.map((src) => {
                              const Icon = src.icon;
                              return (
                                <SelectItem key={src.value} value={src.value}>
                                  <div className="flex items-center gap-2">
                                    <div
                                      className={`p-1.5 rounded-md ${src.bg} ${src.color}`}
                                    >
                                      <Icon className="w-4 h-4" />
                                    </div>
                                    {src.label}
                                  </div>
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>

                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Amount</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Date</FormLabel>

                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={"outline"}
                                className={cn(
                                  "w-full pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground",
                                )}
                              >
                                {field.value ? (
                                  format(field.value, "PPP")
                                ) : (
                                  <span>Pick a date</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>

                          <PopoverContent
                            className="bg-white border border-input shadow-sm"
                            align="start"
                          >
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date) =>
                                date > new Date() ||
                                date < new Date("1900-01-01")
                              }
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>

                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                    disabled={createMutation.isPending}
                  >
                    {createMutation.isPending ? "Adding..." : "Save Income"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Chart */}
          <Card className="border-none shadow-lg shadow-black/5 rounded-2xl">
            <CardHeader>
              <CardTitle>Recent Income Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={incomeChartData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#f1f5f9"
                    />

                    <XAxis
                      dataKey="name"
                      stroke="#090a0c"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />

                    <YAxis
                      stroke="#090a0c"
                      width={75}
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => `₹ ${val}`}
                    />

                    <Tooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "none",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                      }}
                    />

                    <Line
                      type="monotone"
                      dataKey="amount"
                      stroke="#10b981"
                      strokeWidth={3}
                      dot={{ r: 4, fill: "#10b981" }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-border/50 shadow-sm overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-[50px]"></TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                    </TableCell>
                  </TableRow>
                ) : incomes?.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="h-24 text-center text-muted-foreground"
                    >
                      No income records found. Add one to get started!
                    </TableCell>
                  </TableRow>
                ) : (
                  incomes?.map((income) => (
                    <TableRow
                      key={income.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      {/* ✅ Income type icon */}
                      <TableCell>{getIncomeIcon(income.description)}</TableCell>

                      {/* ✅ Calendar icon beside date */}
                      <TableCell className="font-medium text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <CalendarIcon className="w-4 h-4 opacity-60" />
                          {format(
                            new Date(income.date as string),
                            "MMM dd, yyyy",
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="font-semibold text-foreground">
                        {income.description}
                      </TableCell>

                      <TableCell className="text-right font-bold text-emerald-600">
                        +₹ {Number(income.amount).toFixed(2)}
                      </TableCell>

                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => deleteMutation.mutate(income.id)}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Side Stats */}
        <div className="space-y-4">
          <Card className="bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-emerald-100 font-medium text-sm">
                Total Income
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold font-display">
                ₹{" "}
                {incomes
                  ?.reduce((sum, i) => sum + Number(i.amount), 0)
                  .toFixed(2) || "0.00"}
              </div>
              <p className="text-emerald-100 text-sm mt-2 opacity-80">
                Lifetime earnings
              </p>
            </CardContent>
          </Card>

          <Card className="border-none shadow-lg shadow-black/5 rounded-2xl">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Recent Transactions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {(incomes ?? []).slice(0, 5).map((inc) => (
                  <div
                    key={inc.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {/* ✅ icon */}
                      {getIncomeIcon(inc.description)}

                      <div className="min-w-0">
                        <div className="font-semibold text-foreground truncate">
                          {inc.description}
                        </div>

                        {/* ✅ calendar icon beside date */}
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <CalendarIcon className="w-3.5 h-3.5 opacity-60" />
                          <span className="truncate">
                            {format(
                              new Date(inc.date as string),
                              "MMM dd, yyyy",
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span className="font-bold text-emerald-600 whitespace-nowrap">
                      +₹ {Number(inc.amount).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </LayoutShell>
  );
}
