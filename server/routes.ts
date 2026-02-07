import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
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
    const income = await storage.createIncome({ ...input, userId: req.user!.id });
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
    const expense = await storage.createExpense({ ...input, userId: req.user!.id });
    res.status(201).json(expense);
  });

  app.delete(api.expenses.delete.path, requireAuth, async (req, res) => {
    await storage.deleteExpense(parseInt(req.params.id));
    res.sendStatus(204);
  });

  return httpServer;
}
