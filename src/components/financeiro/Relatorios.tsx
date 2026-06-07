'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area,
} from 'recharts';
import { useFinanceiroStore } from '@/store/financeiro';
import { formatCurrency, getMonthShort, EXPENSE_CATEGORIES } from '@/lib/financeiro';

const PIE_COLORS = ['#10b981','#f97316','#ef4444','#8b5cf6','#06b6d4','#ec4899','#f59e0b','#6366f1','#84cc16','#14b8a6'];

export default function Relatorios() {
  const { dashboard, fetchDashboard, transactions, fetchTransactions, debts, fetchDebts, selectedYear, loading, error } = useFinanceiroStore();
  const [tab, setTab] = useState('fluxo');

  useEffect(() => { fetchDashboard(); fetchTransactions(); fetchDebts(); }, [fetchDashboard, fetchTransactions, fetchDebts]);

  // Compute chart data
  const monthlyData = useMemo(() => {
    if (!dashboard) return [];
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    return months.map((m) => {
      const inc = dashboard.incomeByMonth.find((r) => r.month === m);
      const exp = dashboard.expensesByMonth.find((r) => r.month === m);
      return {
        name: getMonthShort(m),
        Receitas: inc?.total || 0,
        Despesas: exp?.total || 0,
        Saldo: (inc?.total || 0) - (exp?.total || 0),
      };
    });
  }, [dashboard]);

  const categoryData = useMemo(() => {
    if (!dashboard) return [];
    return dashboard.expenseByCategory.map((c) => ({ name: c.category, value: c.amount }));
  }, [dashboard]);

  const debtData = useMemo(() => {
    return debts.map((d) => ({
      name: d.creditor,
      original: d.originalAmount,
      current: d.currentBalance,
      paid: d.originalAmount - d.currentBalance,
    }));
  }, [debts]);

  const handleExport = () => {
    const csvRows = ['Data,Descrição,Tipo,Valor,Categoria,Status'];
    transactions.forEach((t) => {
      csvRows.push(`${t.date},"${t.description}",${t.type},${t.amount},${t.categoryId || ''},${t.status}`);
    });
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financeflow-relatorio-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {error.dashboard && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-red-600">{error.dashboard}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => fetchDashboard()}>Tentar novamente</Button>
          </CardContent>
        </Card>
      )}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Relatórios</h2>
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="h-4 w-4 mr-2" /> Exportar CSV
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex flex-wrap gap-1 h-auto">
          <TabsTrigger value="fluxo" className="text-xs">Fluxo Mensal</TabsTrigger>
          <TabsTrigger value="receita-despesa" className="text-xs">Receitas vs Despesas</TabsTrigger>
          <TabsTrigger value="categorias" className="text-xs">Categorias</TabsTrigger>
          <TabsTrigger value="dividas" className="text-xs">Dívidas</TabsTrigger>
        </TabsList>

        <TabsContent value="fluxo">
          <Card>
            <CardHeader><CardTitle className="text-base">Fluxo Financeiro Mensal</CardTitle></CardHeader>
            <CardContent>
              {monthlyData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" fontSize={11} />
                    <YAxis fontSize={11} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Legend />
                    <Area type="monotone" dataKey="Receitas" fill="#10b98133" stroke="#10b981" />
                    <Area type="monotone" dataKey="Despesas" fill="#f9731633" stroke="#f97316" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : <div className="flex items-center justify-center h-[280px] text-muted-foreground text-sm">Sem dados</div>}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="receita-despesa">
          <Card>
            <CardHeader><CardTitle className="text-base">Receitas vs Despesas</CardTitle></CardHeader>
            <CardContent>
              {monthlyData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" fontSize={11} />
                    <YAxis fontSize={11} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Legend />
                    <Bar dataKey="Receitas" fill="#10b981" radius={[4,4,0,0]} />
                    <Bar dataKey="Despesas" fill="#f97316" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <div className="flex items-center justify-center h-[280px] text-muted-foreground text-sm">Sem dados</div>}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categorias">
          <Card>
            <CardHeader><CardTitle className="text-base">Despesas por Categoria</CardTitle></CardHeader>
            <CardContent>
              {categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={categoryData} cx="50%" cy="50%" innerRadius={40} outerRadius={75} paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={9}>
                      {categoryData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
              ) : <div className="flex items-center justify-center h-[280px] text-muted-foreground text-sm">Sem dados</div>}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="dividas">
          <Card>
            <CardHeader><CardTitle className="text-base">Evolução de Dívidas</CardTitle></CardHeader>
            <CardContent>
              {debtData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={debtData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis type="number" fontSize={11} />
                    <YAxis dataKey="name" type="category" fontSize={11} width={80} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Legend />
                    <Bar dataKey="paid" fill="#10b981" name="Pago" />
                    <Bar dataKey="current" fill="#ef4444" name="Pendente" />
                  </BarChart>
                </ResponsiveContainer>
              ) : <div className="flex items-center justify-center h-[280px] text-muted-foreground text-sm">Sem dívidas</div>}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
