import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, formatCurrency, type Project, type Transaction } from "../lib/api";
import StatusBadge from "../components/StatusBadge";
import SummaryCard from "../components/SummaryCard";
import NewTransactionForm from "../components/NewTransactionForm";

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projectData, transactionsData] = await Promise.all([
        api.getProject(projectId),
        api.getTransactions(projectId),
      ]);
      setProject(projectData);
      setTransactions(transactionsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load project.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDeleteTransaction(txId: number) {
    if (!confirm("Delete this transaction?")) return;
    await api.deleteTransaction(txId);
    load();
  }

  async function handleDeleteProject() {
    if (!project) return;
    if (!confirm(`Delete project "${project.name}" and all its transactions?`)) return;
    await api.deleteProject(project.id);
    navigate("/");
  }

  if (loading) return <p className="text-sm text-slate-500">Loading…</p>;
  if (error) return <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>;
  if (!project) return null;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold">{project.name}</h1>
            <StatusBadge status={project.status} />
          </div>
          {project.description && (
            <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">{project.description}</p>
          )}
        </div>
        <button
          onClick={handleDeleteProject}
          className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950"
        >
          Delete project
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <SummaryCard label="Allocated Budget" value={formatCurrency(project.allocated_budget)} />
        <SummaryCard label="Income" value={formatCurrency(project.total_income)} tone="positive" />
        <SummaryCard label="Expenses" value={formatCurrency(project.total_expense)} tone="negative" />
        <SummaryCard
          label="Remaining"
          value={formatCurrency(project.remaining)}
          tone={project.remaining >= 0 ? "positive" : "negative"}
        />
      </div>

      <NewTransactionForm projectId={project.id} onCreated={load} />

      <div>
        <h2 className="mb-3 text-lg font-semibold">Transactions</h2>
        {transactions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
            No transactions yet. Add income or expenses above.
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-2 font-medium">Date</th>
                  <th className="px-4 py-2 font-medium">Type</th>
                  <th className="px-4 py-2 font-medium">Category</th>
                  <th className="px-4 py-2 font-medium">Note</th>
                  <th className="px-4 py-2 text-right font-medium">Amount</th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="bg-white dark:bg-slate-900">
                    <td className="px-4 py-2 whitespace-nowrap">{tx.date}</td>
                    <td className="px-4 py-2 capitalize">
                      <span
                        className={
                          tx.type === "income"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="px-4 py-2">{tx.category}</td>
                    <td className="px-4 py-2 text-slate-500 dark:text-slate-400">{tx.description || "—"}</td>
                    <td className="px-4 py-2 text-right font-medium whitespace-nowrap">
                      {tx.type === "income" ? "+" : "-"}
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        onClick={() => handleDeleteTransaction(tx.id)}
                        className="text-xs font-medium text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
