import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import axios from "axios";
import { subMonths, startOfMonth, format } from "date-fns";

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  setupAuth(app);

  // Middleware to check auth
  const requireAuth = (req: any, res: any, next: any) => {
    if (req.isAuthenticated()) return next();
    res.status(401).send("Unauthorized");
  };

  app.get(api.incomes.list.path, requireAuth, async (req, res) => {
    const incomes = await storage.getIncomes(req.user!.id);
    res.json(incomes);
  });

  app.post(api.incomes.create.path, requireAuth, async (req, res) => {
    const input = api.incomes.create.input.parse(req.body);
    const income = await storage.createIncome({
      ...input,
      userId: req.user!.id,
    });
    res.status(201).json(income);
  });

  app.delete(api.incomes.delete.path, requireAuth, async (req, res) => {
    await storage.deleteIncome(parseInt(req.params.id));
    res.sendStatus(204);
  });

  app.get(api.expenses.list.path, requireAuth, async (req, res) => {
    const expenses = await storage.getExpenses(req.user!.id);
    res.json(expenses);
  });

  app.post(api.expenses.create.path, requireAuth, async (req, res) => {
    const input = api.expenses.create.input.parse(req.body);
    const expense = await storage.createExpense({
      ...input,
      userId: req.user!.id,
    });
    res.status(201).json(expense);
  });

  app.delete(api.expenses.delete.path, requireAuth, async (req, res) => {
    await storage.deleteExpense(parseInt(req.params.id));
    res.sendStatus(204);
  });
  // Expense Prediction Route
  // helper: last 6 months totals (oldest -> latest)
  function getLast6MonthlyTotals(expenses: any[]) {
    const now = new Date();
    const months: string[] = [];

    // build keys oldest -> latest
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(startOfMonth(now), i);
      months.push(format(d, "yyyy-MM"));
    }

    const totals: Record<string, number> = {};
    months.forEach((m) => (totals[m] = 0));

    for (const exp of expenses) {
      const key = format(new Date(exp.date), "yyyy-MM");
      if (key in totals) totals[key] += Number(exp.amount);
    }

    return months.map((m) => totals[m]);
  }

  // Expense Prediction Route (REAL user data)
  // Expense Prediction Route
  app.post("/api/predict", requireAuth, async (req, res) => {
    try {
      const expenses = await storage.getExpenses(req.user!.id);

      // Calculate last 6 months totals
      const monthlyTotals: Record<string, number> = {};
      const now = new Date();

      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${d.getMonth()}`;
        monthlyTotals[key] = 0;
      }

      expenses.forEach((exp: any) => {
        const date = new Date(exp.date);
        const key = `${date.getFullYear()}-${date.getMonth()}`;
        if (monthlyTotals[key] !== undefined) {
          monthlyTotals[key] += Number(exp.amount);
        }
      });

      const last6 = Object.values(monthlyTotals);

      const month = new Date().getMonth() + 1;

      const response = await axios.post("http://127.0.0.1:5001/predict", {
        last6,
        month,
      });

      res.json(response.data);
    } catch (error) {
      console.error("ML API Error:", error);
      res.status(500).json({ error: "Prediction failed" });
    }
  });

  return httpServer;
}
