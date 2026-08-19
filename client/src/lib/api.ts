export type ProjectStatus = "active" | "completed" | "on_hold";
export type TransactionType = "income" | "expense";

export interface Project {
  id: number;
  name: string;
  description: string;
  allocated_budget: number;
  status: ProjectStatus;
  created_at: string;
  total_income: number;
  total_expense: number;
  remaining: number;
}

export interface Transaction {
  id: number;
  project_id: number;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string;
  created_at: string;
}

export interface Summary {
  total_allocated: number;
  total_income: number;
  total_expense: number;
  total_remaining: number;
  project_count: number;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error ?? "Request failed");
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  getProjects: () => request<Project[]>("/projects"),
  getProject: (id: number) => request<Project>(`/projects/${id}`),
  createProject: (data: {
    name: string;
    description: string;
    allocated_budget: number;
    status?: ProjectStatus;
  }) => request<Project>("/projects", { method: "POST", body: JSON.stringify(data) }),
  updateProject: (
    id: number,
    data: Partial<{
      name: string;
      description: string;
      allocated_budget: number;
      status: ProjectStatus;
    }>
  ) => request<Project>(`/projects/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteProject: (id: number) => request<void>(`/projects/${id}`, { method: "DELETE" }),

  getTransactions: (projectId: number) =>
    request<Transaction[]>(`/projects/${projectId}/transactions`),
  createTransaction: (
    projectId: number,
    data: {
      type: TransactionType;
      amount: number;
      category: string;
      description: string;
      date: string;
    }
  ) =>
    request<Transaction>(`/projects/${projectId}/transactions`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deleteTransaction: (id: number) => request<void>(`/transactions/${id}`, { method: "DELETE" }),

  getSummary: () => request<Summary>("/summary"),
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}
