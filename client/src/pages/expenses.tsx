import { useState } from "react";
import {
  useExpenses,
  useCreateExpense,
  useDeleteExpense,
} from "@/hooks/use-finance";
import { LayoutShell } from "@/components/layout-shell";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertExpenseSchema } from "@shared/schema";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  Film,
  Coffee,
  HeartPulse,
  Home,
  TrendingUp,
  ShoppingBag,
  Car,
  MoreHorizontal,
  HomeIcon,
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

const formSchema = insertExpenseSchema.omit({ description: true }).extend({
  amount: z.coerce.number().min(0.01, "Amount must be positive"),
  date: z.coerce.date(),
});

// ✅ MUST MATCH your actual category values saved in DB
const CATEGORIES = [
  {
    value: "Business",
    label: "Business",
    icon: Briefcase,
    color: "text-indigo-600",
    bg: "bg-indigo-100",
  },
  {
    value: "Entertainment",
    label: "Entertainment",
    icon: Film,
    color: "text-purple-600",
    bg: "bg-purple-100",
  },
  {
    value: "Food",
    label: "Food",
    icon: Coffee,
    color: "text-orange-600",
    bg: "bg-orange-100",
  },
  {
    value: "Healthcare",
    label: "Healthcare",
    icon: HeartPulse,
    color: "text-red-600",
    bg: "bg-red-100",
  },
  {
    value: "House Bill/Utility Bill",
    label: "House Bill/Utility Bill",
    icon: Home,
    color: "text-amber-700",
    bg: "bg-amber-100",
  },
  {
    value: "Investment",
    label: "Investment",
    icon: TrendingUp,
    color: "text-emerald-600",
    bg: "bg-emerald-100",
  },
  {
    value: "Rent",
    label: "Rent",
    icon: HomeIcon,
    color: "text-sky-600",
    bg: "bg-sky-100",
  },
  {
    value: "Shopping",
    label: "Shopping",
    icon: ShoppingBag,
    color: "text-pink-600",
    bg: "bg-pink-100",
  },
  {
    value: "Transport",
    label: "Transport",
    icon: Car,
    color: "text-blue-600",
    bg: "bg-blue-100",
  },
  {
    value: "Other",
    label: "Other",
    icon: MoreHorizontal,
    color: "text-gray-600",
    bg: "bg-gray-100",
  },
];

export default function ExpensesPage() {
  const { data: expenses, isLoading } = useExpenses();
  const createMutation = useCreateExpense();
  const deleteMutation = useDeleteExpense();
  const [open, setOpen] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      amount: "" as any,
      category: "",
      date: new Date(),
    },
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    const formattedData = {
      ...data,
      // ✅ backend still expects description, so we send category as description
      description: data.category,
      date: format(data.date, "yyyy-MM-dd"),
      amount: String(data.amount),
    };

    createMutation.mutate(formattedData, {
      onSuccess: () => {
        setOpen(false);
        form.reset({
          amount: "" as any,
          category: "",
          date: new Date(),
        });
      },
    });
  };

  const handleExport = () => {
    if (!expenses?.length) return;

    const headers = ["Date", "Category", "Amount"];
    const csvContent = [
      headers.join(","),
      ...expenses.map((e) => `${e.date},${e.category},${e.amount}`),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "expenses.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ✅ Aggregate expenses by date (sum all expenses of same day)
  const groupedByDay = (expenses ?? []).reduce(
    (acc, e) => {
      const key = format(new Date(e.date as string), "yyyy-MM-dd"); // stable key

      acc[key] = (acc[key] ?? 0) + Number(e.amount);
      return acc;
    },
    {} as Record<string, number>,
  );

  // ✅ Convert to chart array + sort by date
  const dailyTotals = Object.entries(groupedByDay)
    .map(([dateKey, total]) => ({
      dateKey,
      name: format(new Date(dateKey), "MMM dd"),
      amount: total,
    }))
    .sort(
      (a, b) => new Date(a.dateKey).getTime() - new Date(b.dateKey).getTime(),
    );

  // ✅ Show only last 10 days on chart (optional)
  const chartData = dailyTotals.slice(-10);

  const getCategoryIcon = (catValue: string) => {
    const cat =
      CATEGORIES.find((c) => c.value === catValue) ||
      CATEGORIES[CATEGORIES.length - 1];
    const Icon = cat.icon;
    return (
      <div className={`p-2 rounded-lg ${cat.bg} ${cat.color}`}>
        <Icon className="w-4 h-4" />
      </div>
    );
  };

  return (
    <LayoutShell>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-foreground">
            Expenses
          </h2>
          <p className="text-muted-foreground mt-1">Manage your spending</p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={!expenses?.length}
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-500 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20">
                <Plus className="w-4 h-4 mr-2" />
                Add Expense
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add Expense</DialogTitle>
                <DialogDescription>Record a new expense.</DialogDescription>
              </DialogHeader>

              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-4"
                >
                  {/* ✅ Category dropdown WITH ICONS */}
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger className="bg-white border border-input shadow-sm">
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                          </FormControl>

                          <SelectContent className="bg-white border shadow-md">
                            {CATEGORIES.map((cat) => {
                              const Icon = cat.icon;
                              return (
                                <SelectItem key={cat.value} value={cat.value}>
                                  <div className="flex items-center gap-2">
                                    <div
                                      className={`p-1.5 rounded-md ${cat.bg} ${cat.color}`}
                                    >
                                      <Icon className="w-4 h-4" />
                                    </div>
                                    {cat.label}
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
                    className="w-full bg-rose-600 hover:bg-rose-700"
                    disabled={createMutation.isPending}
                  >
                    {createMutation.isPending ? "Adding..." : "Save Expense"}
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
              <CardTitle>Spending Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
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
                      stroke="#f43f5e"
                      strokeWidth={3}
                      dot={{ r: 4, fill: "#f43f5e" }}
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
                  <TableHead>Category</TableHead>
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
                ) : expenses?.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="h-24 text-center text-muted-foreground"
                    >
                      No expenses recorded. Good job?
                    </TableCell>
                  </TableRow>
                ) : (
                  expenses?.map((expense) => (
                    <TableRow
                      key={expense.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <TableCell>{getCategoryIcon(expense.category)}</TableCell>

                      <TableCell className="font-medium text-muted-foreground">
                        {format(
                          new Date(expense.date as string),
                          "MMM dd, yyyy",
                        )}
                      </TableCell>

                      <TableCell className="font-semibold text-foreground">
                        {expense.category}
                      </TableCell>

                      <TableCell className="text-right font-bold text-rose-600">
                        -₹ {Number(expense.amount).toFixed(2)}
                      </TableCell>

                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => deleteMutation.mutate(expense.id)}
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
          <Card className="bg-blue-700 hover:bg-blue-700 text-white shadow-md shadow-blue-700/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-rose-100 font-medium text-sm">
                Total Expenses
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold font-display">
                ₹{" "}
                {expenses
                  ?.reduce((sum, e) => sum + Number(e.amount), 0)
                  .toFixed(2) || "0.00"}
              </div>
              <p className="text-rose-100 text-sm mt-2 opacity-80">
                Lifetime spending
              </p>
            </CardContent>
          </Card>

          <Card className="border-none shadow-lg shadow-black/5 rounded-2xl">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Top Spending
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {expenses?.slice(0, 5).map((exp) => (
                  <div
                    key={exp.id}
                    className="flex justify-between items-center text-sm"
                  >
                    <div className="flex items-center gap-2 truncate">
                      {getCategoryIcon(exp.category)}
                      <span className="truncate max-w-[140px]">
                        {exp.category}
                      </span>
                    </div>
                    <span className="font-bold text-rose-600">
                      -₹ {Number(exp.amount).toFixed(2)}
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
