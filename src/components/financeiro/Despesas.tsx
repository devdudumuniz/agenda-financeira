'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { TrendingDown, Plus, Trash2, Edit2, Flame } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useFinanceiroStore, type Transaction } from '@/store/financeiro';
import { formatCurrency, formatDate, getMonthShort, getTemperatureInfo, EXPENSE_CATEGORIES, PAYMENT_METHODS } from '@/lib/financeiro';
import { toast } from 'sonner';

export default function Despesas() {
  const { transactions, fetchTransactions, addTransaction, updateTransaction, deleteTransaction, selectedMonth, selectedYear, loading, error } = useFinanceiroStore();
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ description: '', amount: 0, date: new Date().toISOString().split('T')[0], categoryId: '', paymentMethod: 'pix', status: 'pending', notes: '', isEssential: false });

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

  const despesas = useMemo(() => transactions.filter((t) => t.type === 'expense'), [transactions]);
  const totalDespesas = despesas.reduce((s, t) => s + t.amount, 0);

  const handleSubmit = async () => {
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
      if (editId) {
        await updateTransaction(editId, { ...form, type: 'expense' });
        setEditId(null);
        toast.success('Despesa atualizada com sucesso!');
      } else {
        await addTransaction({ ...form, type: 'expense' });
        toast.success('Despesa criada com sucesso!');
      }
      setShowAdd(false);
      setForm({ description: '', amount: 0, date: new Date().toISOString().split('T')[0], categoryId: '', paymentMethod: 'pix', status: 'pending', notes: '', isEssential: false });
    } catch {
      toast.error('Erro ao salvar despesa.');
    }
  };

  const handleEdit = (t: Transaction) => {
    setEditId(t.id);
    // Use category name for the select (resolves CUID to name if needed)
    const catName = t.category?.name || EXPENSE_CATEGORIES.find((c) => c.name === t.categoryId)?.name || t.categoryId || '';
    setForm({ description: t.description, amount: t.amount, date: t.date, categoryId: catName, paymentMethod: t.paymentMethod, status: t.status, notes: t.notes || '', isEssential: t.isEssential });
    setShowAdd(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Excluir esta despesa?')) {
      try {
        await deleteTransaction(id);
        toast.success('Despesa excluída com sucesso!');
      } catch {
        toast.error('Erro ao excluir despesa.');
      }
    }
  };

  if (loading.transactions) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Despesas</h2>
          <p className="text-sm text-muted-foreground">Total: {formatCurrency(totalDespesas)} · {getMonthShort(selectedMonth)} {selectedYear}</p>
        </div>
        <Button onClick={() => { setEditId(null); setShowAdd(true); }} className="bg-orange-500 hover:bg-orange-600 text-white">
          <Plus className="h-4 w-4 mr-2" /> Nova Despesa
        </Button>
      </div>

      {despesas.length === 0 ? (
        <Card><CardContent className="py-12 text-center">
          <TrendingDown className="h-12 w-12 mx-auto mb-2 text-orange-300" />
          <p className="text-muted-foreground font-medium">Nenhuma despesa registrada</p>
          <p className="text-sm text-muted-foreground mt-1">Clique em "Nova Despesa" para começar</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-2 max-h-[calc(65vh-4rem)] lg:max-h-[65vh] overflow-y-auto pr-1">
          {despesas.map((t, i) => {
            const cat = t.category ? EXPENSE_CATEGORIES.find((c) => c.name === t.category!.name) : EXPENSE_CATEGORIES.find((c) => c.name === (t.categoryId || ''));
            const temp = getTemperatureInfo(t.temperature as any);
            return (
              <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Card className={`border ${temp.borderColor} ${t.isEssential ? 'border-l-4 border-l-slate-400' : ''} hover:shadow-sm transition-shadow`}>
                  <CardContent className="p-3 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-orange-100 flex items-center justify-center shrink-0 text-lg">
                      {cat?.icon || '📦'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{t.description}</p>
                        {t.isEssential && <Badge className="text-[10px] bg-slate-100 text-slate-600">Essencial</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">{formatDate(t.date)} · {cat?.name || t.category?.name || t.categoryId}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-sm font-bold ${temp.textColor}`}>-{formatCurrency(t.amount)}</p>
                      <Badge className={`text-[10px] ${temp.bgColor} ${temp.textColor}`}>{temp.label}</Badge>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(t)}><Edit2 className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-red-500" onClick={() => handleDelete(t.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editId ? 'Editar' : 'Nova'} Despesa</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-2">
            <div><Label className="text-xs">Descrição</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Ex: Mercado, Aluguel..." /></div>
            <div><Label className="text-xs">Valor (R$)</Label><Input type="number" value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} /></div>
            <div><Label className="text-xs">Data</Label><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
            <div><Label className="text-xs">Categoria</Label>
              <Select value={form.categoryId} onValueChange={(v) => setForm({ ...form, categoryId: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{EXPENSE_CATEGORIES.map((c) => <SelectItem key={c.name} value={c.name}>{c.icon} {c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">Forma de Pagamento</Label>
              <Select value={form.paymentMethod} onValueChange={(v) => setForm({ ...form, paymentMethod: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PAYMENT_METHODS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pendente</SelectItem>
                  <SelectItem value="paid">Pago</SelectItem>
                  <SelectItem value="forecast">Previsto</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.isEssential} onCheckedChange={(v) => setForm({ ...form, isEssential: v })} />
              <Label className="text-xs">Despesa essencial</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} className="bg-orange-500 hover:bg-orange-600 text-white">{editId ? 'Salvar' : 'Criar'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
