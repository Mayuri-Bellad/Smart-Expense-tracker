import { useState } from "react";
import { useExpenses, useCreateExpense, useDeleteExpense } from "@/hooks/use-finance";
import { LayoutShell } from "@/components/layout-shell";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertExpenseSchema } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { 
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger 
} from "@/components/ui/dialog";
import { 
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage 
} from "@/components/ui/form";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import { Download, Plus, Trash2, CalendarIcon, Loader2, Coffee, Car, Home, Film, HeartPulse, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const formSchema = insertExpenseSchema.extend({
  amount: z.coerce.number().min(0.01, "Amount must be positive"),
  date: z.coerce.date(),
});

const CATEGORIES = [
  { value: "Food", label: "Food & Dining", icon: Coffee, color: "text-orange-500", bg: "bg-orange-100" },
  { value: "Transport", label: "Transportation", icon: Car, color: "text-blue-500", bg: "bg-blue-100" },
  { value: "Utilities", label: "Utilities", icon: Home, color: "text-yellow-500", bg: "bg-yellow-100" },
  { value: "Entertainment", label: "Entertainment", icon: Film, color: "text-purple-500", bg: "bg-purple-100" },
  { value: "Health", label: "Health & Fitness", icon: HeartPulse, color: "text-red-500", bg: "bg-red-100" },
  { value: "Other", label: "Other", icon: MoreHorizontal, color: "text-gray-500", bg: "bg-gray-100" },
];

export default function ExpensesPage() {
  const { data: expenses, isLoading } = useExpenses();
  const createMutation = useCreateExpense();
  const deleteMutation = useDeleteExpense();
  const [open, setOpen] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      description: "",
      amount: "" as any,
      category: "",
      date: new Date(),
    },
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    const formattedData = {
        ...data,
        date: format(data.date, 'yyyy-MM-dd'),
        amount: String(data.amount)
    };
    
    createMutation.mutate(formattedData, {
      onSuccess: () => {
        setOpen(false);
        form.reset();
      }
    });
  };

  const handleExport = () => {
    if (!expenses?.length) return;
    
    const headers = ["Date", "Category", "Description", "Amount"];
    const csvContent = [
      headers.join(","),
      ...expenses.map(e => `${e.date},${e.category},"${e.description}",${e.amount}`)
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "expenses.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const recentExpenses = expenses?.slice(0, 10).reverse() || [];
  const chartData = recentExpenses.map(item => ({
    name: format(new Date(item.date as string), 'MMM dd'),
    amount: Number(item.amount)
  }));

  const getCategoryIcon = (catValue: string) => {
    const cat = CATEGORIES.find(c => c.value === catValue) || CATEGORIES[5];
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
          <h2 className="text-3xl font-display font-bold text-foreground">Expenses</h2>
          <p className="text-muted-foreground mt-1">Manage your spending</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport} disabled={!expenses?.length}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/20">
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
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Input placeholder="Grocery shopping" {...field} />
                        </FormControl>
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
                          <Input type="number" step="0.01" placeholder="0.00" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {CATEGORIES.map((cat) => (
                              <SelectItem key={cat.value} value={cat.value}>
                                {cat.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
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
                                  !field.value && "text-muted-foreground"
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
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date) =>
                                date > new Date() || date < new Date("1900-01-01")
                              }
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full bg-rose-600 hover:bg-rose-700" disabled={createMutation.isPending}>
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
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`}/>
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                      />
                      <Line type="monotone" dataKey="amount" stroke="#f43f5e" strokeWidth={3} dot={{r: 4, fill: '#f43f5e'}} activeDot={{r: 6}} />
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
                 ) : expenses?.length === 0 ? (
                   <TableRow>
                     <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                       No expenses recorded. Good job?
                     </TableCell>
                   </TableRow>
                 ) : (
                   expenses?.map((expense) => (
                     <TableRow key={expense.id} className="hover:bg-muted/30 transition-colors">
                       <TableCell>{getCategoryIcon(expense.category)}</TableCell>
                       <TableCell className="font-medium text-muted-foreground">
                         {format(new Date(expense.date as string), "MMM dd, yyyy")}
                       </TableCell>
                       <TableCell className="font-semibold text-foreground">
                         <div className="flex flex-col">
                           <span>{expense.description}</span>
                           <span className="text-xs text-muted-foreground font-normal md:hidden">{expense.category}</span>
                         </div>
                       </TableCell>
                       <TableCell className="text-right font-bold text-rose-600">
                         -${Number(expense.amount).toFixed(2)}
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
           <Card className="bg-rose-600 text-white border-none shadow-xl shadow-rose-600/20 rounded-2xl">
             <CardHeader className="pb-2">
               <CardTitle className="text-rose-100 font-medium text-sm">Total Expenses</CardTitle>
             </CardHeader>
             <CardContent>
               <div className="text-4xl font-bold font-display">
                 ${expenses?.reduce((sum, e) => sum + Number(e.amount), 0).toFixed(2) || "0.00"}
               </div>
               <p className="text-rose-100 text-sm mt-2 opacity-80">Lifetime spending</p>
             </CardContent>
           </Card>
           
           <Card className="border-none shadow-lg shadow-black/5 rounded-2xl">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">Top Spending</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {expenses?.slice(0, 5).map((exp) => (
                    <div key={exp.id} className="flex justify-between items-center text-sm">
                      <div className="flex items-center gap-2 truncate">
                        {getCategoryIcon(exp.category)}
                        <span className="truncate max-w-[80px]">{exp.description}</span>
                      </div>
                      <span className="font-bold text-rose-600">-${Number(exp.amount).toFixed(2)}</span>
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
