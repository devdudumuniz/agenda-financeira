import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { formatCurrency } from '@/lib/financeiro';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const month = parseInt(searchParams.get('month') || String(new Date().getMonth() + 1));
    const year = parseInt(searchParams.get('year') || String(new Date().getFullYear()));

    // Date range
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const nextM = month === 12 ? 1 : month + 1;
    const nextY = month === 12 ? year + 1 : year;
    const endDate = `${nextY}-${String(nextM).padStart(2, '0')}-01`;

    // Previous month for comparison
    const prevM = month === 1 ? 12 : month - 1;
    const prevY = month === 1 ? year - 1 : year;
    const prevStart = `${prevY}-${String(prevM).padStart(2, '0')}-01`;
    const prevEnd = startDate;

    const [
      currentTransactions,
      prevTransactions,
      allDebts,
      allSubscriptions,
      allCategories,
      budgets,
    ] = await Promise.all([
      db.transaction.findMany({
        where: { date: { gte: startDate, lt: endDate } },
        include: { category: true },
      }),
      db.transaction.findMany({
        where: { date: { gte: prevStart, lt: prevEnd } },
        include: { category: true },
      }),
      db.debt.findMany({
        where: { status: { in: ['active', 'overdue'] } },
        include: { payments: true },
      }),
      db.subscription.findMany({ where: { status: 'active' } }),
      db.category.findMany(),
      db.budget.findMany({
        where: { month, year },
        include: { category: true },
      }),
    ]);

    // ─── Current Month Breakdown ────────────────────────────────
    const incomeTx = currentTransactions.filter(t => t.type === 'income');
    const expenseTx = currentTransactions.filter(t => t.type === 'expense');
    const debtPayTx = currentTransactions.filter(t => t.type === 'debt_payment');
    const investTx = currentTransactions.filter(t => t.type === 'investment');

    const totalIncome = incomeTx.reduce((s, t) => s + t.amount, 0);
    const totalExpenses = expenseTx.reduce((s, t) => s + t.amount, 0);
    const totalDebtPayments = debtPayTx.reduce((s, t) => s + t.amount, 0);
    const totalInvested = investTx.reduce((s, t) => s + t.amount, 0);
    const totalDebtBalance = allDebts.reduce((s, d) => s + d.currentBalance, 0);

    // Previous month for comparison
    const prevIncome = prevTransactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const prevExpenses = prevTransactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    // ─── Expense by Category ────────────────────────────────────
    const expenseByCategoryMap = new Map<string, { category: string; amount: number; color: string; percentage: number }>();
    for (const tx of expenseTx) {
      const catName = tx.category?.name || 'Sem categoria';
      const catColor = tx.category?.color || '#9ca3af';
      const existing = expenseByCategoryMap.get(catName);
      if (existing) {
        existing.amount += tx.amount;
        existing.percentage = totalExpenses > 0 ? (existing.amount / totalExpenses) * 100 : 0;
      } else {
        expenseByCategoryMap.set(catName, {
          category: catName,
          amount: tx.amount,
          color: catColor,
          percentage: totalExpenses > 0 ? (tx.amount / totalExpenses) * 100 : 0,
        });
      }
    }
    const expenseByCategory = Array.from(expenseByCategoryMap.values()).sort((a, b) => b.amount - a.amount);

    // ─── Income by Category ─────────────────────────────────────
    const incomeByCategoryMap = new Map<string, { category: string; amount: number; color: string }>();
    for (const tx of incomeTx) {
      const catName = tx.category?.name || 'Sem categoria';
      const catColor = tx.category?.color || '#9ca3af';
      const existing = incomeByCategoryMap.get(catName);
      if (existing) {
        existing.amount += tx.amount;
      } else {
        incomeByCategoryMap.set(catName, { category: catName, amount: tx.amount, color: catColor });
      }
    }
    const incomeByCategory = Array.from(incomeByCategoryMap.values()).sort((a, b) => b.amount - a.amount);

    // ─── Budget vs Actual ───────────────────────────────────────
    const budgetComparison = budgets.map(b => {
      const actual = expenseTx
        .filter(t => t.categoryId === b.categoryId)
        .reduce((s, t) => s + t.amount, 0);
      const percentUsed = b.plannedAmount > 0 ? (actual / b.plannedAmount) * 100 : 0;
      return {
        category: b.category?.name || 'Sem categoria',
        planned: b.plannedAmount,
        actual,
        remaining: b.plannedAmount - actual,
        percentUsed,
        overBudget: actual > b.plannedAmount,
      };
    });

    // ─── Essential vs Non-Essential ─────────────────────────────
    const essentialExpenses = expenseTx.filter(t => t.isEssential).reduce((s, t) => s + t.amount, 0);
    const nonEssentialExpenses = expenseTx.filter(t => !t.isEssential).reduce((s, t) => s + t.amount, 0);

    // ─── Debt Avalanche Plan ────────────────────────────────────
    const debtAvalanche = [...allDebts]
      .sort((a, b) => b.monthlyInterestRate - a.monthlyInterestRate)
      .map(d => ({
        id: d.id,
        creditor: d.creditor,
        description: d.description,
        currentBalance: d.currentBalance,
        monthlyInterestRate: d.monthlyInterestRate,
        minimumPayment: d.minimumPayment,
      }));

    // ─── Subscriptions Total ────────────────────────────────────
    const subscriptionsTotal = allSubscriptions.reduce((s, sub) => {
      if (sub.frequency === 'monthly') return s + sub.amount;
      if (sub.frequency === 'yearly') return s + sub.amount / 12;
      if (sub.frequency === 'weekly') return s + sub.amount * 4;
      return s + sub.amount;
    }, 0);

    // ─── Savings Suggestions ────────────────────────────────────
    const savingsSuggestions: string[] = [];

    if (totalIncome > 0) {
      const expenseRatio = (totalExpenses / totalIncome) * 100;
      if (expenseRatio > 80) {
        savingsSuggestions.push(`⚠️ Suas despesas consomem ${expenseRatio.toFixed(0)}% da receita. Corte gastos não essenciais.`);
      } else if (expenseRatio < 50) {
        savingsSuggestions.push(`✅ Despesas em ${expenseRatio.toFixed(0)}% da receita. Ótimo! Considere investir mais.`);
      }
    }

    const topCategory = expenseByCategory[0];
    if (topCategory) {
      savingsSuggestions.push(`📊 Seu maior gasto é "${topCategory.category}" com ${formatCurrency(topCategory.amount)}.`);
    }

    if (totalDebtBalance > 0) {
      savingsSuggestions.push(`💳 Você tem ${formatCurrency(totalDebtBalance)} em dívidas. Priorize as de maior juros.`);
    }

    if (prevExpenses > 0 && totalExpenses > prevExpenses * 1.2) {
      const increase = ((totalExpenses - prevExpenses) / prevExpenses) * 100;
      savingsSuggestions.push(`📈 Gastos subiram ${increase.toFixed(0)}% vs. mês anterior. Investigue o motivo.`);
    }

    if (subscriptionsTotal > 200) {
      savingsSuggestions.push(`🔄 Assinaturas somam ${formatCurrency(subscriptionsTotal)}/mês. Revise o que pode cancelar.`);
    }

    const fixedCostRatio = totalIncome > 0 ? (essentialExpenses / totalIncome) * 100 : 0;
    if (fixedCostRatio > 50) {
      savingsSuggestions.push(`🏠 Custo fixo é ${fixedCostRatio.toFixed(0)}% da renda. Ideal é abaixo de 50%.`);
    }

    if (totalInvested === 0 && totalIncome > 0) {
      savingsSuggestions.push(`💡 Comece a investir! Mesmo R$100/mês fazem diferença a longo prazo.`);
    }

    savingsSuggestions.push(`📐 Regra 50-30-20: 50% necessidades, 30% desejos, 20% poupança/investimentos.`);

    // ─── Monthly Trend (last 6 months) ──────────────────────────
    const monthlyTrend: { month: string; income: number; expenses: number; balance: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      let m = month - i;
      let y = year;
      while (m <= 0) {
        m += 12;
        y--;
      }
      const mStart = `${y}-${String(m).padStart(2, '0')}-01`;
      const nm = m === 12 ? 1 : m + 1;
      const ny = m === 12 ? y + 1 : y;
      const mEnd = `${ny}-${String(nm).padStart(2, '0')}-01`;
      const label = `${String(m).padStart(2, '0')}/${y}`;

      const monthTx = await db.transaction.findMany({
        where: { date: { gte: mStart, lt: mEnd } },
      });

      const mIncome = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const mExpenses = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

      monthlyTrend.push({
        month: label,
        income: mIncome,
        expenses: mExpenses,
        balance: mIncome - mExpenses,
      });
    }

    // ─── Response ───────────────────────────────────────────────
    return NextResponse.json({
      month,
      year,
      summary: {
        totalIncome,
        totalExpenses,
        totalDebtPayments,
        totalInvested,
        totalDebtBalance,
        freeBalance: totalIncome - totalExpenses - totalDebtPayments - totalInvested,
        subscriptionsTotal,
        essentialExpenses,
        nonEssentialExpenses,
        fixedCostRatio,
      },
      comparison: {
        prevIncome,
        prevExpenses,
        incomeChange: prevIncome > 0 ? ((totalIncome - prevIncome) / prevIncome) * 100 : 0,
        expenseChange: prevExpenses > 0 ? ((totalExpenses - prevExpenses) / prevExpenses) * 100 : 0,
      },
      expenseByCategory,
      incomeByCategory,
      budgetComparison,
      debtAvalanche,
      savingsSuggestions,
      monthlyTrend,
    });
  } catch (error) {
    console.error('Error generating report:', error);
    return NextResponse.json(
      { error: 'Erro ao gerar relatório' },
      { status: 500 }
    );
  }
}
