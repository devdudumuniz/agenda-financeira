'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, Plus, Trash2, Edit2, Scissors } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useFinanceiroStore, type Subscription } from '@/store/financeiro';
import { formatCurrency, EXPENSE_CATEGORIES, PAYMENT_METHODS } from '@/lib/financeiro';
import { toast } from 'sonner';

const FREQ_LABELS: Record<string, { label: string; annual: number }> = {
  weekly: { label: 'Semanal', annual: 52 },
  monthly: { label: 'Mensal', annual: 12 },
  yearly: { label: 'Anual', annual: 1 },
};

export default function Assinaturas() {
  const { subscriptions, fetchSubscriptions, addSubscription, updateSubscription, deleteSubscription, loading, error } = useFinanceiroStore();
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', amount: 0, frequency: 'monthly', nextChargeDate: '' as string | null, paymentMethod: 'credit', isEssential: false, status: 'active', notes: '' });

  useEffect(() => { fetchSubscriptions(); }, [fetchSubscriptions]);

  const totalMensal = useMemo(() => subscriptions.filter((s) => s.status === 'active').reduce((sum, s) => {
    if (s.frequency === 'weekly') return sum + s.amount * 4.33;
    if (s.frequency === 'yearly') return sum + s.amount / 12;
    return sum + s.amount;
  }, 0), [subscriptions]);

  const totalAnual = useMemo(() => subscriptions.filter((s) => s.status === 'active').reduce((sum, s) => {
    return sum + s.amount * (FREQ_LABELS[s.frequency]?.annual || 12);
  }, 0), [subscriptions]);

  const cortaveis = subscriptions.filter((s) => !s.isEssential && s.status === 'active');

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      toast.error('Nome da assinatura é obrigatório.');
      return;
    }
    if (!form.amount || form.amount <= 0) {
      toast.error('Valor deve ser maior que zero.');
      return;
    }
    try {
      const data = { ...form, nextChargeDate: form.nextChargeDate || null };
      if (editId) { await updateSubscription(editId, data); setEditId(null); toast.success('Assinatura atualizada com sucesso!'); }
      else { await addSubscription(data); toast.success('Assinatura criada com sucesso!'); }
      setShowAdd(false);
      setForm({ name: '', amount: 0, frequency: 'monthly', nextChargeDate: '', paymentMethod: 'credit', isEssential: false, status: 'active', notes: '' });
    } catch {
      toast.error('Erro ao salvar assinatura.');
    }
  };

  const handleEdit = (s: Subscription) => {
    setEditId(s.id);
    setForm({ name: s.name, amount: s.amount, frequency: s.frequency, nextChargeDate: s.nextChargeDate || '', paymentMethod: s.paymentMethod, isEssential: s.isEssential, status: s.status, notes: s.notes || '' } as typeof form);
    setShowAdd(true);
  };

  if (loading.subscriptions) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error.subscriptions && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-red-600">{error.subscriptions}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => fetchSubscriptions()}>Tentar novamente</Button>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Assinaturas</h2>
          <p className="text-sm text-muted-foreground">
            Mensal: {formatCurrency(totalMensal)} · Anual: {formatCurrency(totalAnual)}
          </p>
        </div>
        <Button onClick={() => { setEditId(null); setShowAdd(true); }} className="bg-purple-500 hover:bg-purple-600 text-white">
          <Plus className="h-4 w-4 mr-2" /> Nova Assinatura
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="border-purple-100">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground">Custo Mensal</p>
            <p className="text-xl font-bold text-purple-600">{formatCurrency(totalMensal)}</p>
          </CardContent>
        </Card>
        <Card className="border-purple-100">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground">Custo Anual</p>
            <p className="text-xl font-bold text-purple-600">{formatCurrency(totalAnual)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Cancellation Suggestions */}
      {cortaveis.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><Scissors className="h-4 w-4 text-amber-500" /> Sugestão de Corte</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-2">
              Se cancelar todas as assinaturas cortáveis, economiza <span className="font-bold text-emerald-600">{formatCurrency(cortaveis.reduce((s, c) => s + (c.frequency === 'weekly' ? c.amount * 52.17 : c.frequency === 'yearly' ? c.amount : c.amount * 12), 0))}/ano</span>
            </p>
          </CardContent>
        </Card>
      )}

      {subscriptions.length === 0 ? (
        <Card><CardContent className="py-12 text-center">
          <RefreshCw className="h-12 w-12 mx-auto mb-2 text-purple-300" />
          <p className="text-muted-foreground font-medium">Nenhuma assinatura registrada</p>
          <p className="text-sm text-muted-foreground mt-1">Clique em "Nova Assinatura" para começar</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-2 max-h-[calc(55vh-4rem)] lg:max-h-[55vh] overflow-y-auto pr-1">
          {subscriptions.map((s, i) => (
            <motion.div key={s.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <Card className={`border ${s.status === 'canceled' ? 'border-slate-100 opacity-50' : s.isEssential ? 'border-emerald-100' : 'border-purple-100'}`}>
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
                    <RefreshCw className="h-4 w-4 text-purple-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate">{s.name}</p>
                      {s.isEssential ? <Badge className="text-[10px] bg-emerald-100 text-emerald-700">Essencial</Badge> : <Badge className="text-[10px] bg-amber-100 text-amber-700">Cortável</Badge>}
                      {s.status === 'canceled' && <Badge className="text-[10px] bg-slate-100 text-slate-500">Cancelada</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">{FREQ_LABELS[s.frequency]?.label || s.frequency}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold">{formatCurrency(s.amount)}</p>
                    <p className="text-xs text-muted-foreground">{formatCurrency(s.amount * (FREQ_LABELS[s.frequency]?.annual || 12))}/ano</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(s)}><Edit2 className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-red-500" onClick={() => { if (confirm('Excluir?')) { deleteSubscription(s.id).then(() => toast.success('Assinatura excluída com sucesso!')).catch(() => toast.error('Erro ao excluir assinatura.')); } }}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editId ? 'Editar' : 'Nova'} Assinatura</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-2">
            <div><Label className="text-xs">Nome</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Netflix, Spotify..." /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><Label className="text-xs">Valor (R$)</Label><Input type="number" value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} /></div>
              <div><Label className="text-xs">Frequência</Label>
                <Select value={form.frequency} onValueChange={(v) => setForm({ ...form, frequency: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Semanal</SelectItem><SelectItem value="monthly">Mensal</SelectItem><SelectItem value="yearly">Anual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div><Label className="text-xs">Próxima Cobrança</Label><Input type="date" value={form.nextChargeDate ?? ''} onChange={(e) => setForm({ ...form, nextChargeDate: e.target.value || null })} /></div>
            <div><Label className="text-xs">Forma de Pagamento</Label>
              <Select value={form.paymentMethod} onValueChange={(v) => setForm({ ...form, paymentMethod: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PAYMENT_METHODS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.isEssential} onCheckedChange={(v) => setForm({ ...form, isEssential: v })} />
              <Label className="text-xs">Essencial</Label>
            </div>
            <div><Label className="text-xs">Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Ativa</SelectItem><SelectItem value="paused">Pausada</SelectItem><SelectItem value="canceled">Cancelada</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} className="bg-purple-500 hover:bg-purple-600 text-white">{editId ? 'Salvar' : 'Criar'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
