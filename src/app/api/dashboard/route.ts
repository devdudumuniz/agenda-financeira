import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getTemperatureByValue, getTemperatureByDebt, getFinalTemperature, type TemperatureLevel } from '@/lib/financeiro';
import { parseTags } from '@/lib/tags';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const month = parseInt(searchParams.get('month') || String(new Date().getMonth() + 1));
    const year = parseInt(searchParams.get('year') || String(new Date().getFullYear()));

    // Date range for the current month
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const nextM = month === 12 ? 1 : month + 1;
    const nextY = month === 12 ? year + 1 : year;
    const endDate = `${nextY}-${String(nextM).padStart(2, '0')}-01`;

    // Fetch all data in parallel
    const [
      allTransactions,
      allDebts,
      allSubscriptions,
      allCategories,
      recentTransactions,
    ] = await Promise.all([
      // All transactions for the month
      db.transaction.findMany({
        where: { date: { gte: startDate, lt: endDate } },
        include: { category: true },
      }),
      // All active/overdue debts
      db.debt.findMany({
        where: { status: { in: ['active', 'overdue'] } },
        include: { payments: true },
      }),
      // All active subscriptions
      db.subscription.findMany({
        where: { status: 'active' },
      }),
      // All categories for mapping
      db.category.findMany(),
      // Recent transactions for upcoming due
      db.transaction.findMany({
        where: {
          dueDate: { gte: startDate, lt: endDate },
          status: { in: ['pending', 'forecast'] },
        },
        include: { category: true },
        take: 20,
        orderBy: { dueDate: 'asc' },
      }),
    ]);

    // ─── Core Aggregations ──────────────────────────────────────

    const incomeTransactions = allTransactions.filter(t => t.type === 'income');
    const expenseTransactions = allTransactions.filter(t => t.type === 'expense');
    const debtPaymentTransactions = allTransactions.filter(t => t.type === 'debt_payment');
    const investmentTransactions = allTransactions.filter(t => t.type === 'investment');

    const totalIncome = incomeTransactions.reduce((s, t) => s + t.amount, 0);
    const totalExpenses = expenseTransactions.reduce((s, t) => s + t.amount, 0);
    const totalPaidExpenses = expenseTransactions.filter(t => t.status === 'paid').reduce((s, t) => s + t.amount, 0);
    const totalPendingExpenses = expenseTransactions.filter(t => t.status === 'pending').reduce((s, t) => s + t.amount, 0);
    const totalDebtPayments = debtPaymentTransactions.reduce((s, t) => s + t.amount, 0);
    const totalInvested = investmentTransactions.reduce((s, t) => s + t.amount, 0);
    const totalDebtBalance = allDebts.reduce((s, d) => s + d.currentBalance, 0);

    const freeBalance = totalIncome - totalExpenses - totalDebtPayments - totalInvested;

    // Pending income and expenses for projected balance
    const pendingIncome = incomeTransactions.filter(t => t.status === 'pending' || t.status === 'forecast').reduce((s, t) => s + t.amount, 0);
    const pendingExpenses = expenseTransactions.filter(t => t.status === 'pending' || t.status === 'forecast').reduce((s, t) => s + t.amount, 0);
    const projectedBalance = freeBalance + pendingIncome - pendingExpenses;

    // Non-essential expenses (possible savings)
    const possibleSavings = expenseTransactions
      .filter(t => !t.isEssential)
      .reduce((s, t) => s + t.amount, 0);

    // ─── Top Expense Category ───────────────────────────────────
    const expenseByCategoryMap = new Map<string, { category: string; amount: number; color: string }>();
    for (const tx of expenseTransactions) {
      const catName = tx.category?.name || 'Sem categoria';
      const catColor = tx.category?.color || '#9ca3af';
      const existing = expenseByCategoryMap.get(catName);
      if (existing) {
        existing.amount += tx.amount;
      } else {
        expenseByCategoryMap.set(catName, { category: catName, amount: tx.amount, color: catColor });
      }
    }

    const expenseByCategory = Array.from(expenseByCategoryMap.values())
      .sort((a, b) => b.amount - a.amount);

    const topExpense = expenseByCategory[0] || { category: '', amount: 0 };

    // ─── Last 6 months data (single query) ─────────────────────────
    const sixMonthsAgo = new Date(year, month - 6, 1);
    const sixMonthsStart = `${sixMonthsAgo.getFullYear()}-${String(sixMonthsAgo.getMonth() + 1).padStart(2, '0')}-01`;
    
    const allRecentTx = await db.transaction.findMany({
      where: { date: { gte: sixMonthsStart, lt: endDate } },
    });

    const incomeByMonth: { month: number; year: number; total: number }[] = [];
    const expensesByMonth: { month: number; year: number; total: number }[] = [];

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

      const monthTx = allRecentTx.filter(t => t.date >= mStart && t.date < mEnd);

      const monthIncome = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const monthExpenses = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

      incomeByMonth.push({ month: m, year: y, total: monthIncome });
      expensesByMonth.push({ month: m, year: y, total: monthExpenses });
    }

    // ─── Upcoming Due (next 7 days) ─────────────────────────────
    const today = new Date();
    const sevenDaysLater = new Date(today);
    sevenDaysLater.setDate(sevenDaysLater.getDate() + 7);
    const todayStr = today.toISOString().split('T')[0];
    const sevenDaysStr = sevenDaysLater.toISOString().split('T')[0];

    const upcomingDue = [
      ...recentTransactions
        .filter(t => t.dueDate && t.dueDate >= todayStr && t.dueDate <= sevenDaysStr)
        .map(t => ({
          id: t.id,
          description: t.description,
          amount: t.amount,
          dueDate: t.dueDate!,
          type: t.type,
          category: t.category?.name || 'Sem categoria',
        })),
      // Also include debts with nextDueDate in next 7 days
      ...allDebts
        .filter(d => d.nextDueDate && d.nextDueDate >= todayStr && d.nextDueDate <= sevenDaysStr)
        .map(d => ({
          id: d.id,
          description: `${d.creditor} - ${d.description}`,
          amount: d.minimumPayment || d.installmentAmount,
          dueDate: d.nextDueDate!,
          type: 'debt_payment',
          category: 'Dívida',
        })),
    ].sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    // ─── Financial Risk Temperature ─────────────────────────────
    const temperatures: TemperatureLevel[] = [];

    // Temperature from expense level
    temperatures.push(getTemperatureByValue(totalExpenses));

    // Temperature from debt status
    for (const debt of allDebts) {
      const daysUntilDue = debt.nextDueDate
        ? Math.ceil((new Date(debt.nextDueDate).getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        : undefined;
      temperatures.push(getTemperatureByDebt(debt.status, daysUntilDue));
    }

    // Temperature from free balance
    if (freeBalance < 0) {
      temperatures.push('hot');
    } else if (freeBalance < totalIncome * 0.1) {
      temperatures.push('warm');
    }

    const financialRisk = getFinalTemperature(temperatures);

    // ─── Subscription total ─────────────────────────────────────
    const subscriptionsTotal = allSubscriptions.reduce((s, sub) => {
      if (sub.frequency === 'monthly') return s + sub.amount;
      if (sub.frequency === 'yearly') return s + sub.amount / 12;
      if (sub.frequency === 'weekly') return s + sub.amount * 4;
      return s + sub.amount;
    }, 0);

    return NextResponse.json({
      totalIncome,
      totalExpenses,
      totalPaidExpenses,
      totalPendingExpenses,
      totalDebtBalance,
      totalDebtPayments,
      totalInvested,
      freeBalance,
      projectedBalance,
      possibleSavings,
      topExpenseCategory: topExpense.category,
      topExpenseAmount: topExpense.amount,
      expenseByCategory,
      incomeByMonth,
      expensesByMonth,
      upcomingDue,
      financialRisk,
      subscriptionsTotal,
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar dados do dashboard' },
      { status: 500 }
    );
  }
}
