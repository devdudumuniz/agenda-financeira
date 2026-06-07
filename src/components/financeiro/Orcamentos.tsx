'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { PieChart, Plus, Edit2, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useFinanceiroStore } from '@/store/financeiro';
import { formatCurrency, getMonthShort, getTemperatureInfo, getTemperatureByBudget, EXPENSE_CATEGORIES } from '@/lib/financeiro';
import { toast } from 'sonner';

export default function Orcamentos() {
  const { budgets, fetchBudgets, addBudget, updateBudget, deleteBudget, transactions, fetchTransactions, selectedMonth, selectedYear, loading, error } = useFinanceiroStore();
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ categoryId: '', plannedAmount: 0 });

  useEffect(() => { fetchBudgets(); fetchTransactions(); }, [fetchBudgets, fetchTransactions, selectedMonth, selectedYear]);

  // Compute used amounts from transactions (filtered by selected month/year)
  const budgetUsage = useMemo(() => {
    const usage: Record<string, number> = {};
    transactions
      .filter((t) => {
        if (t.type !== 'expense' || t.status !== 'paid') return false;
        const dateParts = t.date.split('-');
        const tMonth = parseInt(dateParts[1], 10);
        const tYear = parseInt(dateParts[0], 10);
        return tMonth === selectedMonth && tYear === selectedYear;
      })
      .forEach((t) => {
        const cat = t.categoryId || 'Outros';
        usage[cat] = (usage[cat] || 0) + t.amount;
      });
    return usage;
  }, [transactions, selectedMonth, selectedYear]);

  const budgetData = useMemo(() => {
    return budgets.map((b) => {
      const used = budgetUsage[b.categoryId] || 0;
      const remaining = b.plannedAmount - used;
      const percent = b.plannedAmount > 0 ? (used / b.plannedAmount) * 100 : 0;
      const temp = getTemperatureInfo(getTemperatureByBudget(percent));
      return { ...b, used, remaining, percent, temp };
    });
  }, [budgets, budgetUsage]);

  const totalPlanned = budgetData.reduce((s, b) => s + b.plannedAmount, 0);
  const totalUsed = budgetData.reduce((s, b) => s + b.used, 0);

  const handleSubmit = async () => {
    if (!form.categoryId) {
      toast.error('Categoria é obrigatória.');
      return;
    }
    if (!form.plannedAmount || form.plannedAmount <= 0) {
      toast.error('Valor planejado deve ser maior que zero.');
      return;
    }
    try {
      const data = { ...form, month: selectedMonth, year: selectedYear };
      if (editId) { await updateBudget(editId, data); setEditId(null); toast.success('Orçamento atualizado com sucesso!'); }
      else { await addBudget(data); toast.success('Orçamento criado com sucesso!'); }
      setShowAdd(false);
      setForm({ categoryId: '', plannedAmount: 0 });
    } catch {
      toast.error('Erro ao salvar orçamento.');
    }
  };

  const handleEdit = (b: typeof budgetData[0]) => {
    setEditId(b.id);
    setForm({ categoryId: b.categoryId, plannedAmount: b.plannedAmount });
    setShowAdd(true);
  };

  if (loading.budgets) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error.budgets && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-red-600">{error.budgets}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => fetchBudgets()}>Tentar novamente</Button>
          </CardContent>
        </Card>
      )}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Orçamentos</h2>
          <p className="text-sm text-muted-foreground">
            Planejado: {formatCurrency(totalPlanned)} · Usado: {formatCurrency(totalUsed)} · {getMonthShort(selectedMonth)} {selectedYear}
          </p>
        </div>
        <Button onClick={() => { setEditId(null); setForm({ categoryId: '', plannedAmount: 0 }); setShowAdd(true); }} className="bg-emerald-500 hover:bg-emerald-600 text-white">
          <Plus className="h-4 w-4 mr-2" /> Novo Orçamento
        </Button>
      </div>

      {budgetData.length === 0 ? (
        <Card><CardContent className="py-12 text-center">
          <PieChart className="h-12 w-12 mx-auto mb-2 text-slate-300" />
          <p className="text-muted-foreground font-medium">Nenhum orçamento definido para este mês</p>
          <p className="text-sm text-muted-foreground mt-1">Clique em "Novo Orçamento" para começar</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-3">
          {budgetData.map((b, i) => {
            const cat = EXPENSE_CATEGORIES.find((c) => c.name === b.categoryId);
            return (
              <motion.div key={b.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Card className={`border ${b.temp.borderColor}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{cat?.icon || '📦'}</span>
                        <span className="font-medium text-sm">{cat?.name || b.categoryId}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {b.percent > 100 && <AlertTriangle className="h-4 w-4 text-red-500" />}
                        <Badge className={`text-[10px] ${b.temp.bgColor} ${b.temp.textColor}`}>{b.percent.toFixed(0)}%</Badge>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(b)}><Edit2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </div>
                    <Progress value={Math.min(b.percent, 100)} className={`h-2 mb-1.5 ${b.percent > 100 ? '[&>div]:bg-red-500' : ''}`} />
                    <div className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
                      <span>Usado: {formatCurrency(b.used)}</span>
                      <span>Planejado: {formatCurrency(b.plannedAmount)}</span>
                      <span className={b.remaining < 0 ? 'text-red-500 font-medium' : ''}>
                        {b.remaining >= 0 ? `Sobra: ${formatCurrency(b.remaining)}` : `Excesso: ${formatCurrency(Math.abs(b.remaining))}`}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editId ? 'Editar' : 'Novo'} Orçamento</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-2">
            <div><Label className="text-xs">Categoria</Label>
              <Select value={form.categoryId} onValueChange={(v) => setForm({ ...form, categoryId: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{EXPENSE_CATEGORIES.map((c) => <SelectItem key={c.name} value={c.name}>{c.icon} {c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">Valor Planejado (R$)</Label><Input type="number" value={form.plannedAmount || ''} onChange={(e) => setForm({ ...form, plannedAmount: parseFloat(e.target.value) || 0 })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} className="bg-emerald-500 hover:bg-emerald-600 text-white">{editId ? 'Salvar' : 'Criar'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
