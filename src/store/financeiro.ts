import { create } from 'zustand';
import type { TemperatureLevel } from '@/lib/financeiro';
import { getTemperatureByValue } from '@/lib/financeiro';
import { parseTags } from '@/lib/tags';

// ─── Tab Types ─────────────────────────────────────────────────────────
export type TabType =
  | 'dashboard'
  | 'lancamentos'
  | 'receitas'
  | 'despesas'
  | 'dividas'
  | 'plano-quitacao'
  | 'investimentos'
  | 'orcamentos'
  | 'assinaturas'
  | 'audio'
  | 'inbox'
  | 'relatorios'
  | 'importar'
  | 'configuracoes';

// ─── Data Types ────────────────────────────────────────────────────────
export interface Transaction {
  id: string;
  type: string;
  description: string;
  amount: number;
  date: string;
  dueDate: string | null;
  paidAt: string | null;
  categoryId: string | null;
  accountId: string | null;
  paymentMethod: string;
  status: string;
  source: string;
  temperature: string;
  notes: string | null;
  tags: string[];
  isEssential: boolean;
  isRecurring: boolean;
  debtPaymentId: string | null;
  createdAt: string;
  updatedAt: string;
  category?: Category;
}

export interface Category {
  id: string;
  name: string;
  type: string;
  icon: string;
  color: string;
  isEssential: boolean;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Account {
  id: string;
  name: string;
  type: string;
  institution: string;
  initialBalance: number;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface Debt {
  id: string;
  creditor: string;
  description: string;
  originalAmount: number;
  currentBalance: number;
  installmentCount: number;
  installmentAmount: number;
  minimumPayment: number;
  monthlyInterestRate: number;
  annualInterestRate: number;
  dueDay: number;
  nextDueDate: string | null;
  status: string;
  priority: string;
  negotiable: boolean;
  debtType: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  payments: DebtPayment[];
}

export interface DebtPayment {
  id: string;
  debtId: string;
  amount: number;
  date: string;
  status: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Goal {
  id: string;
  name: string;
  type: string;
  targetAmount: number;
  currentAmount: number;
  monthlyTarget: number;
  deadline: string | null;
  priority: string;
  status: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  contributions: GoalContribution[];
}

export interface GoalContribution {
  id: string;
  goalId: string;
  amount: number;
  date: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  month: number;
  year: number;
  categoryId: string;
  plannedAmount: number;
  createdAt: string;
  updatedAt: string;
  category?: Category;
}

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  frequency: string;
  nextChargeDate: string | null;
  paymentMethod: string;
  categoryId: string | null;
  isEssential: boolean;
  status: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AudioNote {
  id: string;
  transcript: string;
  parsedIntent: string;
  confidence: number;
  status: string;
  linkedType: string | null;
  linkedId: string | null;
  audioBlob: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardData {
  totalIncome: number;
  totalExpenses: number;
  totalPaidExpenses: number;
  totalPendingExpenses: number;
  totalDebtBalance: number;
  totalDebtPayments: number;
  totalInvested: number;
  freeBalance: number;
  projectedBalance: number;
  possibleSavings: number;
  topExpenseCategory: string;
  topExpenseAmount: number;
  expenseByCategory: { category: string; amount: number; color: string }[];
  incomeByMonth: { month: number; year: number; total: number }[];
  expensesByMonth: { month: number; year: number; total: number }[];
  upcomingDue: { description: string; amount: number; dueDate: string; type: string }[];
  financialRisk: TemperatureLevel;
}

// ─── Store State ───────────────────────────────────────────────────────
interface FinanceiroState {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  selectedMonth: number;
  selectedYear: number;
  setSelectedMonth: (m: number) => void;
  setSelectedYear: (y: number) => void;

  // Data
  transactions: Transaction[];
  categories: Category[];
  accounts: Account[];
  debts: Debt[];
  goals: Goal[];
  budgets: Budget[];
  subscriptions: Subscription[];
  audioNotes: AudioNote[];
  dashboard: DashboardData | null;

  loading: Record<string, boolean>;
  error: Record<string, string | null>;

  // Dashboard
  fetchDashboard: () => Promise<void>;

  // Transactions
  fetchTransactions: () => Promise<void>;
  addTransaction: (data: Partial<Transaction>) => Promise<void>;
  updateTransaction: (id: string, data: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;

  // Categories
  fetchCategories: () => Promise<void>;
  seedCategories: () => Promise<void>;

  // Accounts
  fetchAccounts: () => Promise<void>;

  // Debts
  fetchDebts: () => Promise<void>;
  addDebt: (data: Partial<Debt>) => Promise<void>;
  updateDebt: (id: string, data: Partial<Debt>) => Promise<void>;
  deleteDebt: (id: string) => Promise<void>;
  addDebtPayment: (debtId: string, data: Partial<DebtPayment>) => Promise<void>;

  // Goals
  fetchGoals: () => Promise<void>;
  addGoal: (data: Partial<Goal>) => Promise<void>;
  updateGoal: (id: string, data: Partial<Goal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  addGoalContribution: (goalId: string, data: Partial<GoalContribution>) => Promise<void>;

  // Budgets
  fetchBudgets: () => Promise<void>;
  addBudget: (data: Partial<Budget>) => Promise<void>;
  updateBudget: (id: string, data: Partial<Budget>) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;

  // Subscriptions
  fetchSubscriptions: () => Promise<void>;
  addSubscription: (data: Partial<Subscription>) => Promise<void>;
  updateSubscription: (id: string, data: Partial<Subscription>) => Promise<void>;
  deleteSubscription: (id: string) => Promise<void>;

  // Audio Notes
  fetchAudioNotes: () => Promise<void>;
  addAudioNote: (data: Partial<AudioNote>) => Promise<void>;
  updateAudioNote: (id: string, data: Partial<AudioNote>) => Promise<void>;
  deleteAudioNote: (id: string) => Promise<void>;

  // Import
  importTransactions: (data: { transactions: Partial<Transaction>[] }) => Promise<void>;

  // Backup
  exportBackup: () => Promise<string>;
  importBackup: (json: string) => Promise<void>;
}

export const useFinanceiroStore = create<FinanceiroState>((set, get) => ({
  activeTab: 'dashboard',
  setActiveTab: (tab) => set({ activeTab: tab }),
  selectedMonth: new Date().getMonth() + 1,
  selectedYear: new Date().getFullYear(),
  setSelectedMonth: (m) => set({ selectedMonth: m }),
  setSelectedYear: (y) => set({ selectedYear: y }),

  transactions: [],
  categories: [],
  accounts: [],
  debts: [],
  goals: [],
  budgets: [],
  subscriptions: [],
  audioNotes: [],
  dashboard: null,

  loading: {},
  error: {},

  // ─── Dashboard ─────────────────────────────────────────────────────
  fetchDashboard: async () => {
    set((s) => ({ loading: { ...s.loading, dashboard: true } }));
    try {
      const { selectedMonth, selectedYear } = get();
      const res = await fetch(`/api/dashboard?month=${selectedMonth}&year=${selectedYear}`);
      if (!res.ok) throw new Error('Erro ao buscar dashboard');
      const data = await res.json();
      set({ dashboard: data, loading: { ...get().loading, dashboard: false }, error: { ...get().error, dashboard: null } });
    } catch (e) {
      set((s) => ({ loading: { ...s.loading, dashboard: false }, error: { ...s.error, dashboard: (e as Error).message } }));
    }
  },

  // ─── Transactions ──────────────────────────────────────────────────
  fetchTransactions: async () => {
    set((s) => ({ loading: { ...s.loading, transactions: true } }));
    try {
      const { selectedMonth, selectedYear } = get();
      const res = await fetch(`/api/transactions?month=${selectedMonth}&year=${selectedYear}`);
      if (!res.ok) throw new Error('Erro ao buscar lançamentos');
      const data = await res.json();
      // Parse tags for SQLite/PostgreSQL compatibility
      const parsed = data.map((t: any) => ({ ...t, tags: parseTags(t.tags) }));
      set({ transactions: parsed, loading: { ...get().loading, transactions: false }, error: { ...get().error, transactions: null } });
    } catch (e) {
      set((s) => ({ loading: { ...s.loading, transactions: false }, error: { ...s.error, transactions: (e as Error).message } }));
    }
  },

  addTransaction: async (data) => {
    try {
      const temp = getTemperatureByValue(data.amount || 0);
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, temperature: temp }),
      });
      if (!res.ok) throw new Error('Erro ao adicionar lançamento');
      await get().fetchTransactions();
      await get().fetchDashboard();
    } catch (e) {
      set((s) => ({ error: { ...s.error, transactions: (e as Error).message } }));
    }
  },

  updateTransaction: async (id, data) => {
    try {
      const res = await fetch(`/api/transactions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Erro ao atualizar lançamento');
      await get().fetchTransactions();
      await get().fetchDashboard();
    } catch (e) {
      set((s) => ({ error: { ...s.error, transactions: (e as Error).message } }));
    }
  },

  deleteTransaction: async (id) => {
    try {
      const res = await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Erro ao excluir lançamento');
      await get().fetchTransactions();
      await get().fetchDashboard();
    } catch (e) {
      set((s) => ({ error: { ...s.error, transactions: (e as Error).message } }));
    }
  },

  // ─── Categories ────────────────────────────────────────────────────
  fetchCategories: async () => {
    try {
      const res = await fetch('/api/categories');
      if (!res.ok) throw new Error('Erro ao buscar categorias');
      const data = await res.json();
      set({ categories: data, error: { ...get().error, categories: null } });
    } catch (e) {
      set((s) => ({ error: { ...s.error, categories: (e as Error).message } }));
    }
  },

  seedCategories: async () => {
    try {
      const res = await fetch('/api/categories/seed', { method: 'POST' });
      if (!res.ok) throw new Error('Erro ao criar categorias');
      await get().fetchCategories();
    } catch (e) {
      set((s) => ({ error: { ...s.error, categories: (e as Error).message } }));
    }
  },

  // ─── Accounts ──────────────────────────────────────────────────────
  fetchAccounts: async () => {
    try {
      const res = await fetch('/api/accounts');
      if (!res.ok) throw new Error('Erro ao buscar contas');
      const data = await res.json();
      set({ accounts: data, error: { ...get().error, accounts: null } });
    } catch (e) {
      set((s) => ({ error: { ...s.error, accounts: (e as Error).message } }));
    }
  },

  // ─── Debts ─────────────────────────────────────────────────────────
  fetchDebts: async () => {
    set((s) => ({ loading: { ...s.loading, debts: true } }));
    try {
      const res = await fetch('/api/dividas');
      if (!res.ok) throw new Error('Erro ao buscar dívidas');
      const data = await res.json();
      set({ debts: data, loading: { ...get().loading, debts: false }, error: { ...get().error, debts: null } });
    } catch (e) {
      set((s) => ({ loading: { ...s.loading, debts: false }, error: { ...s.error, debts: (e as Error).message } }));
    }
  },

  addDebt: async (data) => {
    try {
      const res = await fetch('/api/dividas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Erro ao adicionar dívida');
      await get().fetchDebts();
      await get().fetchDashboard();
    } catch (e) {
      set((s) => ({ error: { ...s.error, debts: (e as Error).message } }));
    }
  },

  updateDebt: async (id, data) => {
    try {
      const res = await fetch(`/api/dividas/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Erro ao atualizar dívida');
      await get().fetchDebts();
      await get().fetchDashboard();
    } catch (e) {
      set((s) => ({ error: { ...s.error, debts: (e as Error).message } }));
    }
  },

  deleteDebt: async (id) => {
    try {
      const res = await fetch(`/api/dividas/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Erro ao excluir dívida');
      await get().fetchDebts();
      await get().fetchDashboard();
    } catch (e) {
      set((s) => ({ error: { ...s.error, debts: (e as Error).message } }));
    }
  },

  addDebtPayment: async (debtId, data) => {
    try {
      const res = await fetch(`/api/dividas/${debtId}/pagamentos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Erro ao adicionar pagamento');
      await get().fetchDebts();
      await get().fetchDashboard();
    } catch (e) {
      set((s) => ({ error: { ...s.error, debts: (e as Error).message } }));
    }
  },

  // ─── Goals ─────────────────────────────────────────────────────────
  fetchGoals: async () => {
    set((s) => ({ loading: { ...s.loading, goals: true } }));
    try {
      const res = await fetch('/api/goals');
      if (!res.ok) throw new Error('Erro ao buscar metas');
      const data = await res.json();
      set({ goals: data, loading: { ...get().loading, goals: false }, error: { ...get().error, goals: null } });
    } catch (e) {
      set((s) => ({ loading: { ...s.loading, goals: false }, error: { ...s.error, goals: (e as Error).message } }));
    }
  },

  addGoal: async (data) => {
    try {
      const res = await fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Erro ao adicionar meta');
      await get().fetchGoals();
    } catch (e) {
      set((s) => ({ error: { ...s.error, goals: (e as Error).message } }));
    }
  },

  updateGoal: async (id, data) => {
    try {
      const res = await fetch(`/api/goals/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Erro ao atualizar meta');
      await get().fetchGoals();
    } catch (e) {
      set((s) => ({ error: { ...s.error, goals: (e as Error).message } }));
    }
  },

  deleteGoal: async (id) => {
    try {
      const res = await fetch(`/api/goals/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Erro ao excluir meta');
      await get().fetchGoals();
    } catch (e) {
      set((s) => ({ error: { ...s.error, goals: (e as Error).message } }));
    }
  },

  addGoalContribution: async (goalId, data) => {
    try {
      const res = await fetch(`/api/goals/${goalId}/contributions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Erro ao adicionar aporte');
      await get().fetchGoals();
      await get().fetchDashboard();
    } catch (e) {
      set((s) => ({ error: { ...s.error, goals: (e as Error).message } }));
    }
  },

  // ─── Budgets ───────────────────────────────────────────────────────
  fetchBudgets: async () => {
    set((s) => ({ loading: { ...s.loading, budgets: true } }));
    try {
      const { selectedMonth, selectedYear } = get();
      const res = await fetch(`/api/budgets?month=${selectedMonth}&year=${selectedYear}`);
      if (!res.ok) throw new Error('Erro ao buscar orçamentos');
      const data = await res.json();
      set({ budgets: data, loading: { ...get().loading, budgets: false }, error: { ...get().error, budgets: null } });
    } catch (e) {
      set((s) => ({ loading: { ...s.loading, budgets: false }, error: { ...s.error, budgets: (e as Error).message } }));
    }
  },

  addBudget: async (data) => {
    try {
      const res = await fetch('/api/budgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Erro ao adicionar orçamento');
      await get().fetchBudgets();
    } catch (e) {
      set((s) => ({ error: { ...s.error, budgets: (e as Error).message } }));
    }
  },

  updateBudget: async (id, data) => {
    try {
      const res = await fetch(`/api/budgets/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Erro ao atualizar orçamento');
      await get().fetchBudgets();
    } catch (e) {
      set((s) => ({ error: { ...s.error, budgets: (e as Error).message } }));
    }
  },

  deleteBudget: async (id) => {
    try {
      const res = await fetch(`/api/budgets/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Erro ao excluir orçamento');
      await get().fetchBudgets();
    } catch (e) {
      set((s) => ({ error: { ...s.error, budgets: (e as Error).message } }));
    }
  },

  // ─── Subscriptions ─────────────────────────────────────────────────
  fetchSubscriptions: async () => {
    set((s) => ({ loading: { ...s.loading, subscriptions: true } }));
    try {
      const res = await fetch('/api/subscriptions');
      if (!res.ok) throw new Error('Erro ao buscar assinaturas');
      const data = await res.json();
      set({ subscriptions: data, loading: { ...get().loading, subscriptions: false }, error: { ...get().error, subscriptions: null } });
    } catch (e) {
      set((s) => ({ loading: { ...s.loading, subscriptions: false }, error: { ...s.error, subscriptions: (e as Error).message } }));
    }
  },

  addSubscription: async (data) => {
    try {
      const res = await fetch('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Erro ao adicionar assinatura');
      await get().fetchSubscriptions();
    } catch (e) {
      set((s) => ({ error: { ...s.error, subscriptions: (e as Error).message } }));
    }
  },

  updateSubscription: async (id, data) => {
    try {
      const res = await fetch(`/api/subscriptions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Erro ao atualizar assinatura');
      await get().fetchSubscriptions();
    } catch (e) {
      set((s) => ({ error: { ...s.error, subscriptions: (e as Error).message } }));
    }
  },

  deleteSubscription: async (id) => {
    try {
      const res = await fetch(`/api/subscriptions/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Erro ao excluir assinatura');
      await get().fetchSubscriptions();
    } catch (e) {
      set((s) => ({ error: { ...s.error, subscriptions: (e as Error).message } }));
    }
  },

  // ─── Audio Notes ───────────────────────────────────────────────────
  fetchAudioNotes: async () => {
    set((s) => ({ loading: { ...s.loading, audioNotes: true } }));
    try {
      const res = await fetch('/api/notas-audio');
      if (!res.ok) throw new Error('Erro ao buscar notas de áudio');
      const data = await res.json();
      set({ audioNotes: data, loading: { ...get().loading, audioNotes: false }, error: { ...get().error, audioNotes: null } });
    } catch (e) {
      set((s) => ({ loading: { ...s.loading, audioNotes: false }, error: { ...s.error, audioNotes: (e as Error).message } }));
    }
  },

  addAudioNote: async (data) => {
    try {
      const res = await fetch('/api/notas-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Erro ao adicionar nota de áudio');
      await get().fetchAudioNotes();
    } catch (e) {
      set((s) => ({ error: { ...s.error, audioNotes: (e as Error).message } }));
    }
  },

  updateAudioNote: async (id, data) => {
    try {
      const res = await fetch(`/api/notas-audio/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Erro ao atualizar nota de áudio');
      await get().fetchAudioNotes();
    } catch (e) {
      set((s) => ({ error: { ...s.error, audioNotes: (e as Error).message } }));
    }
  },

  deleteAudioNote: async (id) => {
    try {
      const res = await fetch(`/api/notas-audio/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Erro ao excluir nota de áudio');
      await get().fetchAudioNotes();
    } catch (e) {
      set((s) => ({ error: { ...s.error, audioNotes: (e as Error).message } }));
    }
  },

  // ─── Import ────────────────────────────────────────────────────────
  importTransactions: async (data) => {
    try {
      const res = await fetch('/api/transactions/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Erro ao importar');
      await get().fetchTransactions();
      await get().fetchDashboard();
    } catch (e) {
      set((s) => ({ error: { ...s.error, import: (e as Error).message } }));
    }
  },

  // ─── Backup ────────────────────────────────────────────────────────
  exportBackup: async () => {
    try {
      const res = await fetch('/api/backup');
      if (!res.ok) throw new Error('Erro ao exportar backup');
      const data = await res.json();
      return JSON.stringify(data, null, 2);
    } catch (e) {
      set((s) => ({ error: { ...s.error, backup: (e as Error).message } }));
      return '{}';
    }
  },

  importBackup: async (json) => {
    try {
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: json,
      });
      if (!res.ok) throw new Error('Erro ao importar backup');
      await Promise.all([
        get().fetchTransactions(),
        get().fetchDebts(),
        get().fetchGoals(),
        get().fetchBudgets(),
        get().fetchSubscriptions(),
        get().fetchDashboard(),
      ]);
    } catch (e) {
      set((s) => ({ error: { ...s.error, backup: (e as Error).message } }));
    }
  },
}));
