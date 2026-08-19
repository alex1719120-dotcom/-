import express from "express";
import cors from "cors";
import { z } from "zod";
import { db } from "./db";

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

const projectSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional().default(""),
  allocated_budget: z.number().nonnegative(),
  status: z.enum(["active", "completed", "on_hold"]).optional().default("active"),
});

const transactionSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.number().positive("Amount must be greater than 0"),
  category: z.string().optional().default("General"),
  description: z.string().optional().default(""),
  date: z.string().min(1, "Date is required"),
});

function withTotals(project: any) {
  const totals = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
         COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense
       FROM transactions WHERE project_id = ?`
    )
    .get(project.id) as { total_income: number; total_expense: number };

  const remaining = project.allocated_budget + totals.total_income - totals.total_expense;

  return { ...project, ...totals, remaining };
}

// --- Projects ---

app.get("/api/projects", (_req, res) => {
  const projects = db.prepare(`SELECT * FROM projects ORDER BY created_at DESC`).all();
  res.json(projects.map(withTotals));
});

app.get("/api/projects/:id", (req, res) => {
  const project = db.prepare(`SELECT * FROM projects WHERE id = ?`).get(req.params.id);
  if (!project) return res.status(404).json({ error: "Project not found" });
  res.json(withTotals(project));
});

app.post("/api/projects", (req, res) => {
  const parsed = projectSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { name, description, allocated_budget, status } = parsed.data;
  const result = db
    .prepare(
      `INSERT INTO projects (name, description, allocated_budget, status) VALUES (?, ?, ?, ?)`
    )
    .run(name, description, allocated_budget, status);
  const project = db.prepare(`SELECT * FROM projects WHERE id = ?`).get(result.lastInsertRowid);
  res.status(201).json(withTotals(project));
});

app.put("/api/projects/:id", (req, res) => {
  const existing = db.prepare(`SELECT * FROM projects WHERE id = ?`).get(req.params.id);
  if (!existing) return res.status(404).json({ error: "Project not found" });

  const parsed = projectSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const merged = { ...(existing as any), ...parsed.data };
  db.prepare(
    `UPDATE projects SET name = ?, description = ?, allocated_budget = ?, status = ? WHERE id = ?`
  ).run(merged.name, merged.description, merged.allocated_budget, merged.status, req.params.id);
  const project = db.prepare(`SELECT * FROM projects WHERE id = ?`).get(req.params.id);
  res.json(withTotals(project));
});

app.delete("/api/projects/:id", (req, res) => {
  const existing = db.prepare(`SELECT * FROM projects WHERE id = ?`).get(req.params.id);
  if (!existing) return res.status(404).json({ error: "Project not found" });
  db.prepare(`DELETE FROM projects WHERE id = ?`).run(req.params.id);
  res.status(204).send();
});

// --- Transactions ---

app.get("/api/projects/:id/transactions", (req, res) => {
  const project = db.prepare(`SELECT * FROM projects WHERE id = ?`).get(req.params.id);
  if (!project) return res.status(404).json({ error: "Project not found" });
  const transactions = db
    .prepare(`SELECT * FROM transactions WHERE project_id = ? ORDER BY date DESC, id DESC`)
    .all(req.params.id);
  res.json(transactions);
});

app.post("/api/projects/:id/transactions", (req, res) => {
  const project = db.prepare(`SELECT * FROM projects WHERE id = ?`).get(req.params.id);
  if (!project) return res.status(404).json({ error: "Project not found" });

  const parsed = transactionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { type, amount, category, description, date } = parsed.data;
  const result = db
    .prepare(
      `INSERT INTO transactions (project_id, type, amount, category, description, date) VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(req.params.id, type, amount, category, description, date);
  const transaction = db.prepare(`SELECT * FROM transactions WHERE id = ?`).get(result.lastInsertRowid);
  res.status(201).json(transaction);
});

app.delete("/api/transactions/:id", (req, res) => {
  const existing = db.prepare(`SELECT * FROM transactions WHERE id = ?`).get(req.params.id);
  if (!existing) return res.status(404).json({ error: "Transaction not found" });
  db.prepare(`DELETE FROM transactions WHERE id = ?`).run(req.params.id);
  res.status(204).send();
});

// --- Dashboard summary ---

app.get("/api/summary", (_req, res) => {
  const projects = (db.prepare(`SELECT * FROM projects`).all() as any[]).map(withTotals);
  const summary = projects.reduce(
    (acc, p) => {
      acc.total_allocated += p.allocated_budget;
      acc.total_income += p.total_income;
      acc.total_expense += p.total_expense;
      acc.total_remaining += p.remaining;
      return acc;
    },
    { total_allocated: 0, total_income: 0, total_expense: 0, total_remaining: 0 }
  );
  res.json({ ...summary, project_count: projects.length });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
