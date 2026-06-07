'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, CheckCircle, Trash2, Plus, X, TrendingUp, TrendingDown } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useFinanceiroStore, type Transaction } from '@/store/financeiro';
import { formatCurrency, formatDate, getMonthShort, getTemperatureInfo, EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS } from '@/lib/financeiro';
import { toast } from 'sonner';

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendente', paid: 'Pago', overdue: 'Atrasado', canceled: 'Cancelado', forecast: 'Previsto', needs_review: 'Revisar',
};
const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-slate-100 text-slate-700', paid: 'bg-emerald-100 text-emerald-700', overdue: 'bg-red-100 text-red-700',
  canceled: 'bg-slate-100 text-slate-400', forecast: 'bg-blue-100 text-blue-700', needs_review: 'bg-amber-100 text-amber-700',
};
const TYPE_LABELS: Record<string, string> = {
  income: 'Receita', expense: 'Despesa', debt_payment: 'Pgto. Dívida', investment: 'Investimento', adjustment: 'Ajuste',
};

export default function Lancamentos() {
  const { transactions, fetchTransactions, addTransaction, updateTransaction, deleteTransaction, selectedMonth, selectedYear, loading, error } = useFinanceiroStore();
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ type: 'expense', description: '', amount: 0, date: new Date().toISOString().split('T')[0], categoryId: '', paymentMethod: 'pix', status: 'pending', notes: '' });

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

  const filtered = transactions.filter((t) => {
    if (search && !t.description.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterType !== 'all' && t.type !== filterType) return false;
    if (filterStatus !== 'all' && t.status !== filterStatus) return false;
    return true;
  });

  const handleAdd = async () => {
    if (!form.description.trim()) {
      toast.error('Descrição é obrigatória.');
      return;
    }
    if (!form.amount || form.amount <= 0) {
      toast.error('Valor deve ser maior que zero.');
      return;
    }
    if (!form.date) {
      toast.error('Data é obrigatória.');
      return;
    }
    try {
      await addTransaction(form);
      toast.success('Lançamento criado com sucesso!');
      setShowAdd(false);
      setForm({ type: 'expense', description: '', amount: 0, date: new Date().toISOString().split('T')[0], categoryId: '', paymentMethod: 'pix', status: 'pending', notes: '' });
    } catch {
      toast.error('Erro ao criar lançamento.');
    }
  };

  const handleMarkPaid = async (t: Transaction) => {
    try {
      await updateTransaction(t.id, { status: 'paid', paidAt: new Date().toISOString().split('T')[0] });
      toast.success('Lançamento marcado como pago!');
    } catch {
      toast.error('Erro ao atualizar lançamento.');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Excluir este lançamento?')) {
      try {
        await deleteTransaction(id);
        toast.success('Lançamento excluído com sucesso!');
      } catch {
        toast.error('Erro ao excluir lançamento.');
      }
    }
  };

  const catsForType = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  if (loading.transactions) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error.transactions && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-red-600">{error.transactions}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => fetchTransactions()}>Tentar novamente</Button>
          </CardContent>
        </Card>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Lançamentos <span className="text-sm font-normal text-muted-foreground">· {getMonthShort(selectedMonth)} {selectedYear}</span></h2>
        <Button onClick={() => setShowAdd(true)} className="bg-emerald-500 hover:bg-emerald-600 text-white">
          <Plus className="h-4 w-4 mr-2" /> Novo Lançamento
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar lançamento..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Tipo" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="income">Receita</SelectItem>
            <SelectItem value="expense">Despesa</SelectItem>
            <SelectItem value="debt_payment">Pgto. Dívida</SelectItem>
            <SelectItem value="investment">Investimento</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="pending">Pendente</SelectItem>
            <SelectItem value="paid">Pago</SelectItem>
            <SelectItem value="overdue">Atrasado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center">
          <p className="text-muted-foreground font-medium">Nenhum lançamento encontrado</p>
          <p className="text-sm text-muted-foreground mt-1">Clique em "Novo Lançamento" para começar</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-2 max-h-[calc(60vh-4rem)] lg:max-h-[60vh] overflow-y-auto pr-1">
          <AnimatePresence>
            {filtered.map((t, i) => {
              const temp = getTemperatureInfo(t.temperature as any);
              const isIncome = t.type === 'income';
              return (
                <motion.div key={t.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} transition={{ delay: i * 0.02 }}>
                  <Card className={`border ${temp.borderColor} hover:shadow-sm transition-shadow`}>
                    <CardContent className="p-3 flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${isIncome ? 'bg-emerald-100' : 'bg-orange-100'}`}>
                        {isIncome ? <TrendingUp className="h-4 w-4 text-emerald-600" /> : <TrendingDown className="h-4 w-4 text-orange-600" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">{t.description}</p>
                          <Badge className={`text-[10px] ${STATUS_COLORS[t.status] || ''}`}>{STATUS_LABELS[t.status] || t.status}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{formatDate(t.date)} · {TYPE_LABELS[t.type] || t.type}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`text-sm font-bold ${isIncome ? 'text-emerald-600' : temp.textColor}`}>
                          {isIncome ? '+' : '-'}{formatCurrency(t.amount)}
                        </p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        {t.status === 'pending' && (
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-500 hover:text-emerald-700" onClick={() => handleMarkPaid(t)}>
                            <CheckCircle className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-red-500" onClick={() => handleDelete(t.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Add Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Novo Lançamento</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-2">
            <div>
              <Label className="text-xs">Tipo</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v, categoryId: '' })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">Receita</SelectItem>
                  <SelectItem value="expense">Despesa</SelectItem>
                  <SelectItem value="debt_payment">Pgto. Dívida</SelectItem>
                  <SelectItem value="investment">Investimento</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Descrição</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Ex: Mercado, Salário..." />
            </div>
            <div>
              <Label className="text-xs">Valor (R$)</Label>
              <Input type="number" value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} placeholder="0,00" />
            </div>
            <div>
              <Label className="text-xs">Data</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div>
              <Label className="text-xs">Categoria</Label>
              <Select value={form.categoryId} onValueChange={(v) => setForm({ ...form, categoryId: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {catsForType.map((c) => (
                    <SelectItem key={c.name} value={c.name}>{c.icon} {c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Forma de Pagamento</Label>
              <Select value={form.paymentMethod} onValueChange={(v) => setForm({ ...form, paymentMethod: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pendente</SelectItem>
                  <SelectItem value="paid">Pago</SelectItem>
                  <SelectItem value="forecast">Previsto</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancelar</Button>
            <Button onClick={handleAdd} className="bg-emerald-500 hover:bg-emerald-600 text-white">Criar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
