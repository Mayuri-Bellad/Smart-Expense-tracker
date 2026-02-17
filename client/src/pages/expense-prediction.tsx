import { apiRequest } from "@/lib/queryClient";
import { useExpenses } from "@/hooks/use-finance";
import { LayoutShell } from "@/components/layout-shell";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import {
  BrainCircuit,
  TrendingUp,
  AlertCircle,
  Calendar,
  PieChart,
  Lightbulb,
} from "lucide-react";
import { format, startOfMonth, subMonths } from "date-fns";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import * as React from "react";

export default function ExpensePrediction() {
  const { data: expenses, isLoading } = useExpenses();

  // Python ML prediction result (auto-load)
  const [pyPrediction, setPyPrediction] = React.useState<number | null>(null);
  const [pyError, setPyError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;

    async function loadPythonPrediction() {
      try {
        // TEMP: 8 features (must match your trained model)
        // Replace later with real user inputs/profile values if needed
        const features = [1, 2, 50000, 5, 1, 1, 0, 10000];

        const res = await apiRequest("POST", "/api/predict");

        const data = await res.json();

        if (!cancelled) {
          setPyPrediction(Number(data.prediction));
          setPyError(null);
        }
      } catch (e: any) {
        if (!cancelled) {
          setPyError(e?.message ?? "Python prediction failed");
          setPyPrediction(null);
        }
      }
    }

    loadPythonPrediction();

    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <LayoutShell>
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <div className="grid gap-6 md:grid-cols-2">
            <Skeleton className="h-48" />
            <Skeleton className="h-48" />
          </div>
          <Skeleton className="h-64" />
        </div>
      </LayoutShell>
    );
  }

  // Predicting next month based on last 6 months of expense totals (fallback)
  const getMonthlyTotals = () => {
    if (!expenses) return [];

    const monthlyData: Record<string, number> = {};
    const now = new Date();

    for (let i = 0; i < 6; i++) {
      const monthDate = subMonths(startOfMonth(now), i);
      const key = format(monthDate, "yyyy-MM");
      monthlyData[key] = 0;
    }

    expenses.forEach((exp) => {
      const date = new Date(exp.date);
      const key = format(date, "yyyy-MM");
      if (Object.prototype.hasOwnProperty.call(monthlyData, key)) {
        monthlyData[key] += Number(exp.amount);
      }
    });

    return Object.entries(monthlyData)
      .map(([month, total]) => ({ month, total }))
      .sort((a, b) => a.month.localeCompare(b.month));
  };

  const NON_NEGOTIABLE_CATEGORIES = ["Rent"];

  const getCategoryAnalysis = () => {
    if (!expenses || expenses.length === 0) return null;

    // ✅ only negotiable expenses for analysis
    const negotiableExpenses = expenses.filter(
      (exp) => !NON_NEGOTIABLE_CATEGORIES.includes(exp.category),
    );

    if (negotiableExpenses.length === 0) return null;

    const categoryTotals: Record<string, number> = {};
    let totalSpending = 0;

    negotiableExpenses.forEach((exp) => {
      categoryTotals[exp.category] =
        (categoryTotals[exp.category] || 0) + Number(exp.amount);
      totalSpending += Number(exp.amount);
    });

    const sortedCategories = Object.entries(categoryTotals)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: totalSpending === 0 ? 0 : (amount / totalSpending) * 100,
      }))
      .sort((a, b) => b.amount - a.amount);

    return {
      topCategory: sortedCategories[0],
      categories: sortedCategories,
    };
  };

  const data = getMonthlyTotals();
  const categoryAnalysis = getCategoryAnalysis();

  // Simple Linear Regression fallback: y = mx + b
  const predictNextMonth = () => {
    if (data.length < 2) return null;

    const n = data.length;
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumX2 = 0;

    data.forEach((d, i) => {
      sumX += i;
      sumY += d.total;
      sumXY += i * d.total;
      sumX2 += i * i;
    });

    const denom = n * sumX2 - sumX * sumX;
    if (denom === 0) return null;

    const m = (n * sumXY - sumX * sumY) / denom;
    const b = (sumY - m * sumX) / n;

    return Math.max(0, m * n + b);
  };

  const predictedAmount = predictNextMonth();
  const nextMonth = format(
    startOfMonth(new Date().setMonth(new Date().getMonth() + 1)),
    "MMMM yyyy",
  );

  const getFixedSpend = (categoryName: string) => {
    if (!expenses) return 0;
    return expenses
      .filter((e) => e.category === categoryName)
      .reduce((sum, e) => sum + Number(e.amount), 0);
  };

  const getAvgMonthlySpend = (categoryName: string, months = 6) => {
    if (!expenses || expenses.length === 0) return 0;

    const now = new Date();

    // Build last N months keys like "2026-02"
    const monthKeys = Array.from({ length: months }, (_, i) =>
      format(subMonths(startOfMonth(now), i), "yyyy-MM"),
    );

    const monthlyTotals: Record<string, number> = {};
    monthKeys.forEach((k) => (monthlyTotals[k] = 0));

    expenses.forEach((e) => {
      const key = format(new Date(e.date), "yyyy-MM");
      if (monthKeys.includes(key) && e.category === categoryName) {
        monthlyTotals[key] += Number(e.amount);
      }
    });

    const values = Object.values(monthlyTotals);
    const total = values.reduce((a, b) => a + b, 0);

    // Average across months window (including months with 0)
    return total / months;
  };

  const getSuggestions = () => {
    const suggestions: string[] = [];

    // Fixed/non-negotiable message (Rent)
    const rentSpend = getFixedSpend("Rent");
    if (rentSpend > 0) {
      suggestions.push(
        `Rent is a fixed cost. Focus on reducing controllable categories instead.`,
      );
    }

    if (!categoryAnalysis) {
      // If no negotiable categories exist yet
      suggestions.push("Add more expenses to get personalized saving tips.");
      suggestions.push(
        "Try setting a weekly budget for Food, Shopping and Travel.",
      );
      return suggestions;
    }

    const { topCategory } = categoryAnalysis;

    // Category-based tips (controllable)
    if (topCategory.category === "Food" || topCategory.category === "Dining") {
      suggestions.push(
        "Try cooking at home 3–4 days a week to reduce food spending.",
      );
      suggestions.push("Plan groceries for the week and avoid impulse snacks.");
    } else if (topCategory.category === "Entertainment") {
      suggestions.push(
        "Cancel or pause subscriptions you haven’t used in 30 days.",
      );
      suggestions.push("Set an entertainment limit per week and track it.");
    } else if (topCategory.category === "Transport") {
      suggestions.push(
        "Use public transport/carpool 1–2 days a week if possible.",
      );
      suggestions.push("Plan routes to reduce fuel usage and extra trips.");
    } else if (topCategory.category === "Shopping") {
      suggestions.push(
        "Use the 24-hour rule before buying non-essential items.",
      );
      suggestions.push("Set a monthly shopping cap and track it weekly.");
    } else {
      suggestions.push(
        `${topCategory.category} is your highest controllable category. Set a strict weekly budget for it.`,
      );
      suggestions.push(
        "Track small purchases in this category to find leak points.",
      );
    }

    // Trend-based tip
    if (predictedAmount && predictedAmount > data[data.length - 1]?.total) {
      suggestions.push(
        "Your spending trend is increasing. Try avoiding non-essential purchases this week.",
      );
    }

    // Safety net: if only 1-2 suggestions, add one universal tip
    if (suggestions.length < 3) {
      suggestions.push(
        "Try saving first: move 5–10% income to savings right after you get paid.",
      );
    }

    return suggestions;
  };

  const suggestions = getSuggestions();

  // Display value: Prefer Python model, fallback to local regression
  const displayForecast =
    pyPrediction !== null
      ? pyPrediction
      : predictedAmount !== null
        ? predictedAmount
        : null;

  return (
    <LayoutShell>
      <div>
        <h2 className="text-3xl font-display font-bold text-foreground">
          Expense Prediction
        </h2>
        <p className="text-muted-foreground mt-1">
          ML-based forecasting using your spending history
        </p>

        {pyError && (
          <p className="mt-2 text-sm text-muted-foreground">
            Using local forecast (Python ML unavailable).
          </p>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="hover-elevate border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-primary" />
              Monthly Forecast
            </CardTitle>
            <CardDescription>
              Predicted spending for {nextMonth}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-6">
              <span className="text-sm font-medium text-muted-foreground mb-1">
                Estimated Total
              </span>
              <div className="text-5xl font-bold text-primary">
                {displayForecast !== null
                  ? `₹ ${displayForecast.toFixed(2)}`
                  : "N/A"}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-500" />
              Spending Trend
            </CardTitle>
            <CardDescription>
              Based on last {data.length} months
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.map((d) => (
                <div
                  key={d.month}
                  className="flex justify-between items-center border-b pb-2 last:border-0"
                >
                  <span className="text-sm font-medium">
                    {format(new Date(d.month), "MMM yyyy")}
                  </span>
                  <span className="font-semibold">₹ {d.total.toFixed(2)}</span>
                </div>
              ))}
              {data.length < 3 && (
                <Alert variant="destructive" className="mt-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Need more data</AlertTitle>
                  <AlertDescription>
                    We need at least 3 months of history for more accurate
                    predictions.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="hover-elevate">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5 text-blue-500" />
              Category Analysis
            </CardTitle>
            <CardDescription>Where your money goes</CardDescription>
            <CardDescription>Excludes fixed costs like Rent</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {categoryAnalysis?.categories.slice(0, 5).map((cat) => (
                <div key={cat.category} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{cat.category}</span>
                    <span className="text-muted-foreground">
                      ₹ {cat.amount.toFixed(2)} ({cat.percentage.toFixed(1)}%)
                    </span>
                  </div>
                  <Progress value={cat.percentage} className="h-2" />
                </div>
              ))}
              {!categoryAnalysis && (
                <p className="text-sm text-muted-foreground text-center">
                  No category data available yet.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="hover-elevate border-emerald-100 bg-emerald-50/30 dark:border-emerald-900/20 dark:bg-emerald-900/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-emerald-600" />
              Smart Suggestions
            </CardTitle>
            <CardDescription>Personalized tips to save money</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {suggestions.map((suggestion, i) => (
                <li
                  key={i}
                  className="flex gap-2 text-sm leading-relaxed text-foreground"
                >
                  <div className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  {suggestion}
                </li>
              ))}
              {suggestions.length === 0 && (
                <li className="text-sm text-muted-foreground italic text-center">
                  Start tracking your expenses to get personalized saving tips.
                </li>
              )}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Alert className="bg-muted/50 border-none shadow-sm">
        <Calendar className="h-4 w-4" />
        <AlertTitle>How this works</AlertTitle>
        <AlertDescription>
          This prediction uses a linear regression fallback and a Python ML
          microservice. The Python service provides the primary forecast when
          available, and the app falls back to trend-based forecasting if
          needed.
        </AlertDescription>
      </Alert>
    </LayoutShell>
  );
}
