import { useState } from "react";
import { useIncomes, useCreateIncome, useDeleteIncome } from "@/hooks/use-finance";
import { LayoutShell } from "@/components/layout-shell";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertIncomeSchema } from "@shared/schema";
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
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import { Download, Plus, Trash2, CalendarIcon, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
    // Format date as string YYYY-MM-DD for backend
    const formattedData = {
        ...data,
        date: format(data.date, 'yyyy-MM-dd'),
        amount: String(data.amount) // Ensure string for numeric field
    };
    
    createMutation.mutate(formattedData, {
      onSuccess: () => {
        setOpen(false);
        form.reset();
      }
    });
  };

  const handleExport = () => {
    if (!incomes?.length) return;
    
    const headers = ["Date", "Description", "Amount"];
    const csvContent = [
      headers.join(","),
      ...incomes.map(i => `${i.date},"${i.description}",${i.amount}`)
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "incomes.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Chart Data Preparation
  const recentIncomes = incomes?.slice(0, 7).reverse() || [];
  const chartData = recentIncomes.map(item => ({
    name: format(new Date(item.date as string), 'MMM dd'),
    amount: Number(item.amount)
  }));

  return (
    <LayoutShell>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-foreground">Incomes</h2>
          <p className="text-muted-foreground mt-1">Track your revenue sources</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport} disabled={!incomes?.length}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20">
                <Plus className="w-4 h-4 mr-2" />
                Add Income
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add Income</DialogTitle>
                <DialogDescription>Record a new income source.</DialogDescription>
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
                          <Input placeholder="Salary, Freelance, etc." {...field} />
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
                  <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={createMutation.isPending}>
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
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`}/>
                      <Tooltip 
                        cursor={{fill: '#f0fdf4'}}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                      />
                      <Bar dataKey="amount" fill="#10b981" radius={[4, 4, 0, 0]} barSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
             </CardContent>
           </Card>

           {/* Table */}
           <div className="bg-white rounded-2xl border border-border/50 shadow-sm overflow-hidden">
             <Table>
               <TableHeader className="bg-muted/50">
                 <TableRow>
                   <TableHead>Date</TableHead>
                   <TableHead>Description</TableHead>
                   <TableHead className="text-right">Amount</TableHead>
                   <TableHead className="w-[50px]"></TableHead>
                 </TableRow>
               </TableHeader>
               <TableBody>
                 {isLoading ? (
                   <TableRow>
                     <TableCell colSpan={4} className="h-24 text-center">
                       <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                     </TableCell>
                   </TableRow>
                 ) : incomes?.length === 0 ? (
                   <TableRow>
                     <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                       No income records found. Add one to get started!
                     </TableCell>
                   </TableRow>
                 ) : (
                   incomes?.map((income) => (
                     <TableRow key={income.id} className="hover:bg-muted/30 transition-colors">
                       <TableCell className="font-medium text-muted-foreground">
                         {format(new Date(income.date as string), "MMM dd, yyyy")}
                       </TableCell>
                       <TableCell className="font-semibold text-foreground">{income.description}</TableCell>
                       <TableCell className="text-right font-bold text-emerald-600">
                         +${Number(income.amount).toFixed(2)}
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
           <Card className="bg-emerald-600 text-white border-none shadow-xl shadow-emerald-600/20 rounded-2xl">
             <CardHeader className="pb-2">
               <CardTitle className="text-emerald-100 font-medium text-sm">Total Income</CardTitle>
             </CardHeader>
             <CardContent>
               <div className="text-4xl font-bold font-display">
                 ${incomes?.reduce((sum, i) => sum + Number(i.amount), 0).toFixed(2) || "0.00"}
               </div>
               <p className="text-emerald-100 text-sm mt-2 opacity-80">Lifetime earnings</p>
             </CardContent>
           </Card>
           
           <Card className="border-none shadow-lg shadow-black/5 rounded-2xl">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">Recent Transactions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {incomes?.slice(0, 5).map((inc) => (
                    <div key={inc.id} className="flex justify-between items-center text-sm">
                      <span className="truncate max-w-[120px]">{inc.description}</span>
                      <span className="font-bold text-emerald-600">+${Number(inc.amount).toFixed(2)}</span>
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
