import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatCurrency, type Project, type Summary } from "../lib/api";
import StatusBadge from "../components/StatusBadge";
import SummaryCard from "../components/SummaryCard";
import NewProjectForm from "../components/NewProjectForm";

export default function Dashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projectsData, summaryData] = await Promise.all([api.getProjects(), api.getSummary()]);
      setProjects(projectsData);
      setSummary(summaryData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Track allocated budgets, income, expenses, and remaining funds across all school projects.
        </p>
      </div>

      {summary && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <SummaryCard label="Total Allocated" value={formatCurrency(summary.total_allocated)} />
          <SummaryCard label="Total Income" value={formatCurrency(summary.total_income)} tone="positive" />
          <SummaryCard label="Total Expenses" value={formatCurrency(summary.total_expense)} tone="negative" />
          <SummaryCard
            label="Total Remaining"
            value={formatCurrency(summary.total_remaining)}
            tone={summary.total_remaining >= 0 ? "positive" : "negative"}
          />
        </div>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Projects</h2>
        <NewProjectForm onCreated={load} />
      </div>

      {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      {loading && <p className="text-sm text-slate-500">Loading…</p>}

      {!loading && projects.length === 0 && !error && (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
          No projects yet. Create your first project to start tracking its budget.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => (
          <Link
            key={project.id}
            to={`/projects/${project.id}`}
            className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold">{project.name}</h3>
              <StatusBadge status={project.status} />
            </div>
            {project.description && (
              <p className="line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{project.description}</p>
            )}
            <div className="mt-1 grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Allocated</p>
                <p className="font-medium">{formatCurrency(project.allocated_budget)}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Remaining</p>
                <p
                  className={`font-medium ${
                    project.remaining >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {formatCurrency(project.remaining)}
                </p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
