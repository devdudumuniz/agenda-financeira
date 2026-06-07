// ─── Currency Formatting ───────────────────────────────────────────────
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

// ─── Weekly Conversion Constants ────────────────────────────────────────
export const WEEKS_PER_MONTH = 4.33;
export const WEEKS_PER_YEAR = 52.17;

// ─── Temperature System ────────────────────────────────────────────────
export type TemperatureLevel = 'cool' | 'attention' | 'warm' | 'hot';

export interface TemperatureResult {
  level: TemperatureLevel;
  color: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  label: string;
  emoji: string;
}

const TEMPERATURE_MAP: Record<TemperatureLevel, Omit<TemperatureResult, 'level'>> = {
  cool: {
    color: '#10b981',
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-600',
    borderColor: 'border-emerald-200',
    label: 'Seguro',
    emoji: '🟢',
  },
  attention: {
    color: '#f59e0b',
    bgColor: 'bg-amber-50',
    textColor: 'text-amber-600',
    borderColor: 'border-amber-200',
    label: 'Atenção',
    emoji: '🟡',
  },
  warm: {
    color: '#f97316',
    bgColor: 'bg-orange-50',
    textColor: 'text-orange-600',
    borderColor: 'border-orange-200',
    label: 'Quente',
    emoji: '🟠',
  },
  hot: {
    color: '#ef4444',
    bgColor: 'bg-red-50',
    textColor: 'text-red-600',
    borderColor: 'border-red-200',
    label: 'Crítico',
    emoji: '🔴',
  },
};

export function getTemperatureInfo(level: TemperatureLevel): TemperatureResult {
  return { level, ...TEMPERATURE_MAP[level] };
}

// Temperature by value (R$)
export function getTemperatureByValue(amount: number): TemperatureLevel {
  if (amount >= 1000) return 'hot';
  if (amount >= 500) return 'warm';
  if (amount >= 100) return 'attention';
  return 'cool';
}

// Temperature by budget usage (%)
export function getTemperatureByBudget(usedPercent: number): TemperatureLevel {
  if (usedPercent > 100) return 'hot';
  if (usedPercent >= 81) return 'warm';
  if (usedPercent >= 51) return 'attention';
  return 'cool';
}

// Temperature by debt status
export function getTemperatureByDebt(status: string, daysUntilDue?: number): TemperatureLevel {
  if (status === 'overdue') return 'hot';
  if (status === 'negotiating') return 'warm';
  if (daysUntilDue !== undefined && daysUntilDue <= 7) return 'attention';
  if (status === 'active') return 'cool';
  return 'attention';
}

// Final temperature = max risk
export function getFinalTemperature(scores: TemperatureLevel[]): TemperatureLevel {
  const order: TemperatureLevel[] = ['cool', 'attention', 'warm', 'hot'];
  let maxIndex = 0;
  for (const score of scores) {
    const idx = order.indexOf(score);
    if (idx > maxIndex) maxIndex = idx;
  }
  return order[maxIndex];
}

// Legacy function for backward compatibility
export function getTemperatureColor(value: number): { text: string; bg: string } {
  const level = getTemperatureByValue(value);
  const info = getTemperatureInfo(level);
  return { text: info.textColor, bg: info.bgColor };
}

// ─── Date Helpers ──────────────────────────────────────────────────────
export function getMonthName(monthNumber: number): string {
  const months: Record<number, string> = {
    1: 'Janeiro', 2: 'Fevereiro', 3: 'Março', 4: 'Abril',
    5: 'Maio', 6: 'Junho', 7: 'Julho', 8: 'Agosto',
    9: 'Setembro', 10: 'Outubro', 11: 'Novembro', 12: 'Dezembro',
  };
  return months[monthNumber] || '';
}

export function getMonthShort(monthNumber: number): string {
  const months: Record<number, string> = {
    1: 'Jan', 2: 'Fev', 3: 'Mar', 4: 'Abr',
    5: 'Mai', 6: 'Jun', 7: 'Jul', 8: 'Ago',
    9: 'Set', 10: 'Out', 11: 'Nov', 12: 'Dez',
  };
  return months[monthNumber] || '';
}

export function getCurrentYear(): number {
  return new Date().getFullYear();
}

export function getCurrentMonth(): number {
  return new Date().getMonth() + 1;
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('pt-BR');
}

export function getISODate(date: Date): string {
  return date.toISOString().split('T')[0];
}

// ─── Category Definitions ──────────────────────────────────────────────
export const INCOME_CATEGORIES = [
  { name: 'Salário', icon: '💰', color: '#10b981' },
  { name: 'Pró-labore', icon: '💼', color: '#059669' },
  { name: 'Renda Extra', icon: '✨', color: '#34d399' },
  { name: 'Freelancer', icon: '💻', color: '#6ee7b7' },
  { name: 'Comissão', icon: '🤝', color: '#047857' },
  { name: 'Venda', icon: '🛒', color: '#065f46' },
  { name: 'Reembolso', icon: '↩️', color: '#a7f3d0' },
  { name: 'Aluguel Recebido', icon: '🏠', color: '#0d9488' },
  { name: 'Outros', icon: '📦', color: '#9ca3af' },
];

export const EXPENSE_CATEGORIES = [
  { name: 'Moradia', icon: '🏠', color: '#f97316', isEssential: true },
  { name: 'Mercado', icon: '🛒', color: '#fb923c', isEssential: true },
  { name: 'Alimentação Fora', icon: '🍽️', color: '#fdba74', isEssential: false },
  { name: 'Transporte', icon: '🚗', color: '#3b82f6', isEssential: true },
  { name: 'Combustível', icon: '⛽', color: '#60a5fa', isEssential: true },
  { name: 'Saúde', icon: '❤️', color: '#ef4444', isEssential: true },
  { name: 'Farmácia', icon: '💊', color: '#f87171', isEssential: true },
  { name: 'Lazer', icon: '🎮', color: '#8b5cf6', isEssential: false },
  { name: 'Educação', icon: '📚', color: '#6366f1', isEssential: true },
  { name: 'Academia', icon: '🏋️', color: '#a78bfa', isEssential: false },
  { name: 'Telefone', icon: '📱', color: '#06b6d4', isEssential: true },
  { name: 'Internet', icon: '🌐', color: '#22d3ee', isEssential: true },
  { name: 'Energia', icon: '⚡', color: '#eab308', isEssential: true },
  { name: 'Água', icon: '💧', color: '#0ea5e9', isEssential: true },
  { name: 'Gás', icon: '🔥', color: '#f59e0b', isEssential: true },
  { name: 'Assinaturas', icon: '🔄', color: '#ec4899', isEssential: false },
  { name: 'Impostos', icon: '🏛️', color: '#64748b', isEssential: true },
  { name: 'Manutenção', icon: '🔧', color: '#78716c', isEssential: true },
  { name: 'Presentes', icon: '🎁', color: '#f472b6', isEssential: false },
  { name: 'Pets', icon: '🐾', color: '#a3e635', isEssential: false },
  { name: 'Negócio', icon: '🏢', color: '#14b8a6', isEssential: true },
  { name: 'Outros', icon: '📦', color: '#9ca3af', isEssential: false },
];

export const DEBT_TYPES = [
  { value: 'credit_card', label: 'Cartão de Crédito' },
  { value: 'loan', label: 'Empréstimo' },
  { value: 'financing', label: 'Financiamento' },
  { value: 'overdraft', label: 'Cheque Especial' },
  { value: 'installment', label: 'Parcelamento' },
  { value: 'overdue_boleto', label: 'Boleto Atrasado' },
  { value: 'informal', label: 'Dívida Informal' },
  { value: 'tax', label: 'Imposto' },
  { value: 'supplier', label: 'Fornecedor' },
  { value: 'other', label: 'Outros' },
];

export const PAYMENT_METHODS = [
  { value: 'pix', label: 'Pix' },
  { value: 'debit', label: 'Débito' },
  { value: 'credit', label: 'Crédito' },
  { value: 'cash', label: 'Dinheiro' },
  { value: 'boleto', label: 'Boleto' },
  { value: 'transfer', label: 'Transferência' },
  { value: 'other', label: 'Outros' },
];

export const GOAL_TYPES = [
  { value: 'emergency_reserve', label: 'Reserva de Emergência' },
  { value: 'debt_free', label: 'Quitar Dívida' },
  { value: 'travel', label: 'Viagem' },
  { value: 'equipment', label: 'Equipamento' },
  { value: 'business', label: 'Negócio' },
  { value: 'tax', label: 'Imposto Anual' },
  { value: 'investment', label: 'Investimento' },
  { value: 'retirement', label: 'Aposentadoria' },
  { value: 'custom', label: 'Outro' },
];

// ─── Debt Payoff Calculations ──────────────────────────────────────────
export interface DebtPayoffEntry {
  debtId: string;
  creditor: string;
  description: string;
  currentBalance: number;
  monthlyInterestRate: number;
  minimumPayment: number;
  monthsToPayoff: number;
  totalInterest: number;
  totalPaid: number;
}

export interface PayoffPlan {
  method: 'avalanche' | 'snowball' | 'hybrid';
  debts: DebtPayoffEntry[];
  totalMonths: number;
  totalInterest: number;
  totalPaid: number;
  monthlyExtra: number;
  actionPlan: string[];
}

function calculateMonthsToPayoff(
  balance: number,
  monthlyRate: number,
  payment: number
): { months: number; totalInterest: number; totalPaid: number } {
  if (payment <= 0) return { months: Infinity, totalInterest: Infinity, totalPaid: Infinity };
  
  let remaining = balance;
  let totalInterest = 0;
  let months = 0;
  const maxMonths = 600; // 50 years max

  while (remaining > 0 && months < maxMonths) {
    const interest = remaining * (monthlyRate / 100);
    totalInterest += interest;
    remaining += interest;
    remaining -= payment;
    months++;
    if (remaining < 0) remaining = 0;
  }

  return { months, totalInterest, totalPaid: balance + totalInterest };
}

export function calculateAvalanchePlan(
  debts: { id: string; creditor: string; description: string; currentBalance: number; monthlyInterestRate: number; minimumPayment: number }[],
  extraMonthly: number
): PayoffPlan {
  // Sort by interest rate descending (highest first)
  const sorted = [...debts].sort((a, b) => b.monthlyInterestRate - a.monthlyInterestRate);
  
  const entries: DebtPayoffEntry[] = sorted.map(debt => {
    const result = calculateMonthsToPayoff(
      debt.currentBalance,
      debt.monthlyInterestRate,
      debt.minimumPayment + (sorted.indexOf(debt) === 0 ? extraMonthly : 0)
    );
    return {
      debtId: debt.id,
      creditor: debt.creditor,
      description: debt.description,
      currentBalance: debt.currentBalance,
      monthlyInterestRate: debt.monthlyInterestRate,
      minimumPayment: debt.minimumPayment,
      monthsToPayoff: result.months === Infinity ? 999 : result.months,
      totalInterest: result.totalInterest === Infinity ? 999999 : result.totalInterest,
      totalPaid: result.totalPaid === Infinity ? 999999 : result.totalPaid,
    };
  });

  const totalMonths = Math.max(...entries.map(e => e.monthsToPayoff));
  const totalInterest = entries.reduce((s, e) => s + e.totalInterest, 0);
  const totalPaid = entries.reduce((s, e) => s + e.totalPaid, 0);

  const actionPlan: string[] = [];
  sorted.forEach((debt, i) => {
    if (i === 0) {
      actionPlan.push(`1️⃣ PRIORIDADE: Ataque "${debt.creditor} - ${debt.description}" com ${formatCurrency(debt.minimumPayment + extraMonthly)}/mês (mínimo + extra)`);
    } else {
      actionPlan.push(`${i + 1}️⃣ Pague o mínimo de "${debt.creditor}" (${formatCurrency(debt.minimumPayment)}/mês) até a prioridade ser quitada`);
    }
  });
  actionPlan.push(`📊 Após quitar a 1ª dívida, direcione todo o valor liberado para a próxima`);

  return { method: 'avalanche', debts: entries, totalMonths, totalInterest, totalPaid, monthlyExtra: extraMonthly, actionPlan };
}

export function calculateSnowballPlan(
  debts: { id: string; creditor: string; description: string; currentBalance: number; monthlyInterestRate: number; minimumPayment: number }[],
  extraMonthly: number
): PayoffPlan {
  // Sort by balance ascending (smallest first)
  const sorted = [...debts].sort((a, b) => a.currentBalance - b.currentBalance);
  
  const entries: DebtPayoffEntry[] = sorted.map(debt => {
    const result = calculateMonthsToPayoff(
      debt.currentBalance,
      debt.monthlyInterestRate,
      debt.minimumPayment + (sorted.indexOf(debt) === 0 ? extraMonthly : 0)
    );
    return {
      debtId: debt.id,
      creditor: debt.creditor,
      description: debt.description,
      currentBalance: debt.currentBalance,
      monthlyInterestRate: debt.monthlyInterestRate,
      minimumPayment: debt.minimumPayment,
      monthsToPayoff: result.months === Infinity ? 999 : result.months,
      totalInterest: result.totalInterest === Infinity ? 999999 : result.totalInterest,
      totalPaid: result.totalPaid === Infinity ? 999999 : result.totalPaid,
    };
  });

  const totalMonths = Math.max(...entries.map(e => e.monthsToPayoff));
  const totalInterest = entries.reduce((s, e) => s + e.totalInterest, 0);
  const totalPaid = entries.reduce((s, e) => s + e.totalPaid, 0);

  const actionPlan: string[] = [];
  sorted.forEach((debt, i) => {
    if (i === 0) {
      actionPlan.push(`1️⃣ COMECE POR AQUI: "${debt.creditor} - ${debt.description}" (menor saldo) com ${formatCurrency(debt.minimumPayment + extraMonthly)}/mês`);
    } else {
      actionPlan.push(`${i + 1}️⃣ Continue pagando o mínimo de "${debt.creditor}" (${formatCurrency(debt.minimumPayment)}/mês)`);
    }
  });
  actionPlan.push(`🎯 Cada dívida quitada libera motivação e valor para a próxima`);

  return { method: 'snowball', debts: entries, totalMonths, totalInterest, totalPaid, monthlyExtra: extraMonthly, actionPlan };
}

export function calculateHybridPlan(
  debts: { id: string; creditor: string; description: string; currentBalance: number; monthlyInterestRate: number; minimumPayment: number }[],
  extraMonthly: number
): PayoffPlan {
  // Hybrid: prioritize overdue/critical by interest, but also knock out small debts
  // Rule: If debt has high interest (>5% monthly) → avalanche priority
  //       If debt is small (<R$500) → snowball priority
  //       Otherwise → by interest rate
  
  const sorted = [...debts].sort((a, b) => {
    // Critical high-interest debts first
    if (a.monthlyInterestRate > 5 && b.monthlyInterestRate <= 5) return -1;
    if (b.monthlyInterestRate > 5 && a.monthlyInterestRate <= 5) return 1;
    // Then small debts
    if (a.currentBalance < 500 && b.currentBalance >= 500) return -1;
    if (b.currentBalance < 500 && a.currentBalance >= 500) return 1;
    // Then by interest
    return b.monthlyInterestRate - a.monthlyInterestRate;
  });

  const entries: DebtPayoffEntry[] = sorted.map(debt => {
    const result = calculateMonthsToPayoff(
      debt.currentBalance,
      debt.monthlyInterestRate,
      debt.minimumPayment + (sorted.indexOf(debt) === 0 ? extraMonthly : 0)
    );
    return {
      debtId: debt.id,
      creditor: debt.creditor,
      description: debt.description,
      currentBalance: debt.currentBalance,
      monthlyInterestRate: debt.monthlyInterestRate,
      minimumPayment: debt.minimumPayment,
      monthsToPayoff: result.months === Infinity ? 999 : result.months,
      totalInterest: result.totalInterest === Infinity ? 999999 : result.totalInterest,
      totalPaid: result.totalPaid === Infinity ? 999999 : result.totalPaid,
    };
  });

  const totalMonths = Math.max(...entries.map(e => e.monthsToPayoff));
  const totalInterest = entries.reduce((s, e) => s + e.totalInterest, 0);
  const totalPaid = entries.reduce((s, e) => s + e.totalPaid, 0);

  const actionPlan: string[] = [];
  sorted.forEach((debt, i) => {
    let reason = '';
    if (debt.monthlyInterestRate > 5) reason = '(juros alto - urgente!)';
    else if (debt.currentBalance < 500) reason = '(saldo baixo - quick win!)';
    else reason = `(juros ${debt.monthlyInterestRate}%/mês)`;
    
    if (i === 0) {
      actionPlan.push(`1️⃣ PRIORIDADE: "${debt.creditor}" ${reason} → ${formatCurrency(debt.minimumPayment + extraMonthly)}/mês`);
    } else {
      actionPlan.push(`${i + 1}️⃣ "${debt.creditor}" ${reason} → mínimo ${formatCurrency(debt.minimumPayment)}/mês`);
    }
  });

  return { method: 'hybrid', debts: entries, totalMonths, totalInterest, totalPaid, monthlyExtra: extraMonthly, actionPlan };
}

// ─── Financial Insights ────────────────────────────────────────────────
export function generateInsights(data: {
  totalIncome: number;
  totalExpenses: number;
  totalDebtPayments: number;
  totalInvested: number;
  totalDebtBalance: number;
  topExpenseCategory: string;
  topExpenseAmount: number;
  expenseCategories: { category: string; amount: number }[];
  previousMonthExpenses: number;
  subscriptionsTotal: number;
  fixedCostRatio: number;
}): string[] {
  const insights: string[] = [];
  const { totalIncome, totalExpenses, totalDebtBalance, topExpenseCategory, topExpenseAmount, previousMonthExpenses, subscriptionsTotal, fixedCostRatio } = data;

  if (totalIncome > 0) {
    const expenseRatio = (totalExpenses / totalIncome) * 100;
    if (expenseRatio > 80) {
      insights.push(`⚠️ Suas despesas consomem ${expenseRatio.toFixed(0)}% da receita. Corte gastos não essenciais.`);
    } else if (expenseRatio < 50) {
      insights.push(`✅ Despesas em ${expenseRatio.toFixed(0)}% da receita. Ótimo! Considere investir mais.`);
    }
  }

  if (topExpenseCategory) {
    insights.push(`📊 Seu maior gasto é "${topExpenseCategory}" com ${formatCurrency(topExpenseAmount)}.`);
  }

  if (totalDebtBalance > 0) {
    insights.push(`💳 Você tem ${formatCurrency(totalDebtBalance)} em dívidas. Priorize as de maior juros.`);
  }

  if (previousMonthExpenses > 0 && totalExpenses > previousMonthExpenses * 1.2) {
    const increase = ((totalExpenses - previousMonthExpenses) / previousMonthExpenses) * 100;
    insights.push(`📈 Gastos subiram ${increase.toFixed(0)}% vs. mês anterior. Investigue o motivo.`);
  }

  if (subscriptionsTotal > 200) {
    insights.push(`🔄 Assinaturas somam ${formatCurrency(subscriptionsTotal)}/mês. Revise o que pode cancelar.`);
  }

  if (fixedCostRatio > 50) {
    insights.push(`🏠 Custo fixo é ${fixedCostRatio.toFixed(0)}% da renda. Ideal é abaixo de 50%.`);
  }

  if (data.totalInvested === 0 && totalIncome > 0) {
    insights.push(`💡 Comece a investir! Mesmo R$100/mês fazem diferença a longo prazo.`);
  }

  insights.push(`📐 Regra 50-30-20: 50% necessidades, 30% desejos, 20% poupança/investimentos.`);

  return insights;
}
