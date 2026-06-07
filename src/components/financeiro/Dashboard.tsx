'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp, TrendingDown, CreditCard, PiggyBank, Wallet,
  Target, Lightbulb, AlertTriangle, Calendar, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useFinanceiroStore } from '@/store/financeiro';
import {
  formatCurrency, getTemperatureInfo, getMonthShort,
  generateInsights, type TemperatureLevel,
} from '@/lib/financeiro';

function AnimatedCounter({ value, duration = 1200 }: { value: number; duration?: number }) {
  const [displayValue, setDisplayValue] = useState(0);
  useEffect(() => {
    let start: number | null = null;
    let frame: number;
    const animate = (ts: number) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.floor(eased * value));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);
  return <>{formatCurrency(displayValue)}</>;
}

const PIE_COLORS = ['#10b981','#f97316','#ef4444','#8b5cf6','#06b6d4','#ec4899','#f59e0b','#6366f1','#84cc16','#14b8a6'];

export default function Dashboard() {
  const { dashboard, fetchDashboard, debts, fetchDebts, subscriptions, fetchSubscriptions, selectedMonth, selectedYear, loading, error } = useFinanceiroStore();

  useEffect(() => {
    fetchDashboard();
    fetchDebts();
    fetchSubscriptions();
  }, [fetchDashboard, fetchDebts, fetchSubscriptions, selectedMonth, selectedYear]);

  const subscriptionsTotal = useMemo(() => {
    return subscriptions
      .filter((s) => s.status === 'active')
      .reduce((sum, s) => {
        if (s.frequency === 'weekly') return sum + s.amount * 4.33;
        if (s.frequency === 'yearly') return sum + s.amount / 12;
        return sum + s.amount;
      }, 0);
  }, [subscriptions]);

  const previousMonthExpenses = useMemo(() => {
    if (!dashboard) return 0;
    const prevMonth = selectedMonth === 1 ? 12 : selectedMonth - 1;
    const prevYear = selectedMonth === 1 ? selectedYear - 1 : selectedYear;
    const prevEntry = dashboard.expensesByMonth.find((e) => e.month === prevMonth && e.year === prevYear);
    return prevEntry?.total || 0;
  }, [dashboard, selectedMonth, selectedYear]);

  const insights = useMemo(() => {
    if (!dashboard) return [];
    return generateInsights({
      totalIncome: dashboard.totalIncome,
      totalExpenses: dashboard.totalExpenses,
      totalDebtPayments: dashboard.totalDebtPayments,
      totalInvested: dashboard.totalInvested,
      totalDebtBalance: dashboard.totalDebtBalance,
      topExpenseCategory: dashboard.topExpenseCategory,
      topExpenseAmount: dashboard.topExpenseAmount,
      expenseCategories: dashboard.expenseByCategory,
      previousMonthExpenses,
      subscriptionsTotal,
      fixedCostRatio: dashboard.totalIncome > 0 ? (dashboard.totalExpenses / dashboard.totalIncome) * 100 : 0,
    });
  }, [dashboard, previousMonthExpenses, subscriptionsTotal]);

  if (!dashboard) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
      </div>
    );
  }

  const riskInfo = getTemperatureInfo(dashboard.financialRisk);
  const activeDebts = debts.filter((d) => d.status !== 'paid');
  const sortedDebts = [...activeDebts].sort((a, b) => b.monthlyInterestRate - a.monthlyInterestRate);

  const kpiCards = [
    { title: 'Receita Mensal', value: dashboard.totalIncome, icon: TrendingUp, color: 'text-emerald-600', bg: 'from-emerald-50 to-emerald-100/30', border: 'border-emerald-200' },
    { title: 'Despesas Pagas', value: dashboard.totalPaidExpenses, icon: TrendingDown, color: 'text-orange-600', bg: 'from-orange-50 to-orange-100/30', border: 'border-orange-200' },
    { title: 'Despesas Pendentes', value: dashboard.totalPendingExpenses, icon: AlertTriangle, color: 'text-amber-600', bg: 'from-amber-50 to-amber-100/30', border: 'border-amber-200' },
    { title: 'Dívidas Totais', value: dashboard.totalDebtBalance, icon: CreditCard, color: 'text-red-600', bg: 'from-red-50 to-red-100/30', border: 'border-red-200' },
    { title: 'Pgto. Dívidas Mês', value: dashboard.totalDebtPayments, icon: Wallet, color: 'text-purple-600', bg: 'from-purple-50 to-purple-100/30', border: 'border-purple-200' },
    { title: 'Saldo Livre', value: dashboard.freeBalance, icon: Wallet, color: dashboard.freeBalance >= 0 ? 'text-emerald-600' : 'text-red-600', bg: dashboard.freeBalance >= 0 ? 'from-emerald-50 to-green-50' : 'from-red-50 to-orange-50', border: dashboard.freeBalance >= 0 ? 'border-emerald-200' : 'border-red-200' },
    { title: 'Saldo Projetado', value: dashboard.projectedBalance, icon: Target, color: 'text-slate-700', bg: 'from-slate-50 to-slate-100/30', border: 'border-slate-200' },
    { title: 'Economia Possível', value: dashboard.possibleSavings, icon: PiggyBank, color: 'text-teal-600', bg: 'from-teal-50 to-teal-100/30', border: 'border-teal-200' },
  ];

  // Chart data
  const barData = dashboard.incomeByMonth.map((inc) => {
    const exp = dashboard.expensesByMonth.find((e) => e.month === inc.month && e.year === inc.year);
    return { name: `${getMonthShort(inc.month)}/${inc.year}`, Receitas: inc.total, Despesas: exp?.total || 0 };
  });

  const pieData = dashboard.expenseByCategory.map((d) => ({ name: d.category, value: d.amount }));

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {error.dashboard && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-red-600">{error.dashboard}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => fetchDashboard()}>Tentar novamente</Button>
          </CardContent>
        </Card>
      )}
      {/* Temperature Banner */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className={`rounded-xl p-4 flex items-center gap-3 border ${riskInfo.bgColor} ${riskInfo.borderColor}`}>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${riskInfo.bgColor}`}>
            <AlertTriangle className={`h-5 w-5 ${riskInfo.textColor}`} />
          </div>
          <div>
            <p className={`font-semibold ${riskInfo.textColor}`}>Temperatura Financeira: {riskInfo.label}</p>
            <p className="text-sm text-muted-foreground">
              {dashboard.financialRisk === 'cool' && 'Suas finanças estão saudáveis este mês.'}
              {dashboard.financialRisk === 'attention' && 'Alguns pontos precisam de atenção.'}
              {dashboard.financialRisk === 'warm' && 'Risco financeiro elevado. Revise gastos.'}
              {dashboard.financialRisk === 'hot' && 'Alerta vermelho! Ação imediata necessária.'}
            </p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-1.5 ml-1">
          Atualizado em {new Date().toLocaleTimeString('pt-BR')}
        </p>
      </motion.div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {kpiCards.map((card, i) => (
          <motion.div key={card.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className={`bg-gradient-to-br ${card.bg} border ${card.border} hover:shadow-md transition-shadow`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-muted-foreground truncate">{card.title}</p>
                    <p className={`text-lg font-bold mt-1 ${card.color}`}>
                      <AnimatedCounter value={Math.abs(card.value)} />
                      {card.value < 0 && <span className="text-sm ml-0.5">(-)</span>}
                    </p>
                  </div>
                  <card.icon className={`h-5 w-5 ${card.color} opacity-60 shrink-0`} />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Receitas vs Despesas</CardTitle>
            </CardHeader>
            <CardContent>
              {barData.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" fontSize={11} />
                    <YAxis fontSize={11} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }} />
                    <Legend fontSize={11} />
                    <Bar dataKey="Receitas" fill="#10b981" radius={[4,4,0,0]} />
                    <Bar dataKey="Despesas" fill="#f97316" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[260px] text-muted-foreground text-sm">Nenhum dado disponível</div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Despesas por Categoria</CardTitle>
            </CardHeader>
            <CardContent>
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={75} paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={9}>
                      {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[260px] text-muted-foreground text-sm">Nenhuma despesa registrada</div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Insights & Debt Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-500" /> Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {insights.length === 0 ? (
                <p className="text-sm text-muted-foreground">Adicione lançamentos para gerar insights.</p>
              ) : (
                insights.slice(0, 5).map((insight, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.05 }}
                    className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-50/50 border border-amber-100"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />
                    <p className="text-xs text-muted-foreground">{insight}</p>
                  </motion.div>
                ))
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="h-4 w-4 text-red-500" /> Visão de Dívidas
              </CardTitle>
            </CardHeader>
            <CardContent>
              {sortedDebts.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                  <PiggyBank className="h-10 w-10 mx-auto mb-2 text-emerald-300" />
                  <p className="text-sm">Nenhuma dívida pendente!</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {sortedDebts.slice(0, 5).map((debt) => {
                    const paid = debt.originalAmount > 0 ? ((debt.originalAmount - debt.currentBalance) / debt.originalAmount) * 100 : 0;
                    const debtTemp = getTemperatureInfo(debt.status === 'overdue' ? 'hot' : debt.status === 'negotiating' ? 'warm' : 'cool');
                    return (
                      <div key={debt.id} className={`p-3 rounded-lg border ${debtTemp.borderColor} ${debtTemp.bgColor}`}>
                        <div className="flex justify-between items-center mb-1.5">
                          <p className="text-sm font-medium truncate">{debt.creditor}</p>
                          <Badge variant="outline" className={`text-[10px] ${debtTemp.textColor}`}>{debtTemp.label}</Badge>
                        </div>
                        <Progress value={paid} className="h-1.5 mb-1" />
                        <div className="flex justify-between text-[10px] text-muted-foreground">
                          <span>{paid.toFixed(0)}% pago</span>
                          <span>{formatCurrency(debt.currentBalance)} restante</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Upcoming Due */}
      {dashboard.upcomingDue.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-500" /> Próximos Vencimentos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {dashboard.upcomingDue.slice(0, 5).map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-2">
                      {item.type === 'debt' ? <CreditCard className="h-4 w-4 text-red-400" /> : <TrendingDown className="h-4 w-4 text-orange-400" />}
                      <span className="text-sm">{item.description}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold">{formatCurrency(item.amount)}</span>
                      <span className="text-xs text-muted-foreground">{item.dueDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
