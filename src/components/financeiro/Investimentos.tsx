'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { PiggyBank, Plus, Trash2, Edit2, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useFinanceiroStore, type Goal } from '@/store/financeiro';
import { formatCurrency, formatDate, GOAL_TYPES } from '@/lib/financeiro';
import { toast } from 'sonner';

const TYPE_ICONS: Record<string, string> = {
  emergency_reserve: '🛡️', debt_free: '💳', travel: '✈️', equipment: '💻',
  business: '🏢', tax: '🏛️', investment: '📈', retirement: '🏖️', custom: '🎯',
};

export default function Investimentos() {
  const { goals, fetchGoals, addGoal, updateGoal, deleteGoal, addGoalContribution, loading, error } = useFinanceiroStore();
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [showContribute, setShowContribute] = useState<string | null>(null);
  const [contribAmount, setContribAmount] = useState(0);
  const [form, setForm] = useState({
    name: '', type: 'custom', targetAmount: 0, currentAmount: 0, monthlyTarget: 0,
    deadline: '' as string | null, priority: 'medium', status: 'active', notes: '',
  });

  useEffect(() => { fetchGoals(); }, [fetchGoals]);

  const totalInvestido = useMemo(() => goals.reduce((s, g) => s + g.currentAmount, 0), [goals]);
  const totalMeta = useMemo(() => goals.reduce((s, g) => s + g.targetAmount, 0), [goals]);

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      toast.error('Nome da meta é obrigatório.');
      return;
    }
    if (!form.targetAmount || form.targetAmount <= 0) {
      toast.error('Valor alvo deve ser maior que zero.');
      return;
    }
    try {
      const data = { ...form, deadline: form.deadline || null };
      if (editId) { await updateGoal(editId, data); setEditId(null); toast.success('Meta atualizada com sucesso!'); }
      else { await addGoal(data); toast.success('Meta criada com sucesso!'); }
      setShowAdd(false);
      setForm({ name: '', type: 'custom', targetAmount: 0, currentAmount: 0, monthlyTarget: 0, deadline: '', priority: 'medium', status: 'active', notes: '' });
    } catch {
      toast.error('Erro ao salvar meta.');
    }
  };

  const handleEdit = (g: Goal) => {
    setEditId(g.id);
    setForm({ name: g.name, type: g.type, targetAmount: g.targetAmount, currentAmount: g.currentAmount, monthlyTarget: g.monthlyTarget, deadline: g.deadline || '', priority: g.priority, status: g.status, notes: g.notes || '' } as typeof form);
    setShowAdd(true);
  };

  const handleContribute = async () => {
    if (!showContribute || contribAmount <= 0) return;
    try {
      await addGoalContribution(showContribute, { amount: contribAmount, date: new Date().toISOString().split('T')[0] });
      toast.success('Aporte realizado com sucesso!');
      setShowContribute(null);
      setContribAmount(0);
    } catch {
      toast.error('Erro ao realizar aporte.');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Excluir esta meta?')) {
      try {
        await deleteGoal(id);
        toast.success('Meta excluída com sucesso!');
      } catch {
        toast.error('Erro ao excluir meta.');
      }
    }
  };

  if (loading.goals) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error.goals && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-red-600">{error.goals}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => fetchGoals()}>Tentar novamente</Button>
          </CardContent>
        </Card>
      )}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Investimentos & Metas</h2>
          <p className="text-sm text-muted-foreground">Investido: {formatCurrency(totalInvestido)} de {formatCurrency(totalMeta)}</p>
        </div>
        <Button onClick={() => { setEditId(null); setShowAdd(true); }} className="bg-emerald-500 hover:bg-emerald-600 text-white">
          <Plus className="h-4 w-4 mr-2" /> Nova Meta
        </Button>
      </div>

      {goals.length === 0 ? (
        <Card><CardContent className="py-12 text-center">
          <PiggyBank className="h-12 w-12 mx-auto mb-2 text-emerald-300" />
          <p className="text-muted-foreground font-medium">Nenhuma meta criada</p>
          <p className="text-sm text-muted-foreground mt-1">Clique em "Nova Meta" para começar</p>
        </CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {goals.map((g, i) => {
            const progress = g.targetAmount > 0 ? (g.currentAmount / g.targetAmount) * 100 : 0;
            const remaining = Math.max(0, g.targetAmount - g.currentAmount);
            const monthsLeft = g.monthlyTarget > 0 ? Math.ceil(remaining / g.monthlyTarget) : 0;
            const typeLabel = GOAL_TYPES.find((t) => t.value === g.type)?.label || g.type;
            return (
              <motion.div key={g.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="h-full hover:shadow-sm transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{TYPE_ICONS[g.type] || '🎯'}</span>
                        <div>
                          <p className="font-semibold text-sm">{g.name}</p>
                          <p className="text-xs text-muted-foreground">{typeLabel}</p>
                        </div>
                      </div>
                      <Badge variant={g.status === 'completed' ? 'default' : 'secondary'} className="text-[10px]">
                        {g.status === 'completed' ? 'Concluída' : g.status === 'paused' ? 'Pausada' : 'Ativa'}
                      </Badge>
                    </div>
                    <Progress value={Math.min(progress, 100)} className="h-2 mb-2" />
                    <div className="flex justify-between text-xs text-muted-foreground mb-3">
                      <span>{progress.toFixed(0)}%</span>
                      <span>{formatCurrency(g.currentAmount)} / {formatCurrency(g.targetAmount)}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mb-3">
                      <div>Falta: <span className="font-medium text-slate-700">{formatCurrency(remaining)}</span></div>
                      <div>Prazo: <span className="font-medium text-slate-700">{monthsLeft > 0 ? `~${monthsLeft} meses` : '—'}</span></div>
                    </div>
                    <div className="flex gap-2">
                      {g.status !== 'completed' && (
                        <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => { setShowContribute(g.id); setContribAmount(g.monthlyTarget); }}>
                          <TrendingUp className="h-3 w-3 mr-1" /> Aportar
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="text-xs h-7" onClick={() => handleEdit(g)}><Edit2 className="h-3 w-3 mr-1" /> Editar</Button>
                      <Button size="sm" variant="ghost" className="text-xs h-7 text-slate-400 hover:text-red-500" onClick={() => handleDelete(g.id)}><Trash2 className="h-3 w-3" /></Button>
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
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editId ? 'Editar' : 'Nova'} Meta</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-2">
            <div><Label className="text-xs">Nome</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Reserva de emergência" /></div>
            <div><Label className="text-xs">Tipo</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{GOAL_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{TYPE_ICONS[t.value]} {t.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><Label className="text-xs">Valor Alvo (R$)</Label><Input type="number" value={form.targetAmount || ''} onChange={(e) => setForm({ ...form, targetAmount: parseFloat(e.target.value) || 0 })} /></div>
              <div><Label className="text-xs">Valor Atual (R$)</Label><Input type="number" value={form.currentAmount || ''} onChange={(e) => setForm({ ...form, currentAmount: parseFloat(e.target.value) || 0 })} /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><Label className="text-xs">Aporte Mensal (R$)</Label><Input type="number" value={form.monthlyTarget || ''} onChange={(e) => setForm({ ...form, monthlyTarget: parseFloat(e.target.value) || 0 })} /></div>
              <div><Label className="text-xs">Prazo</Label><Input type="date" value={form.deadline ?? ''} onChange={(e) => setForm({ ...form, deadline: e.target.value || null })} /></div>
            </div>
            <div><Label className="text-xs">Prioridade</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Baixa</SelectItem><SelectItem value="medium">Média</SelectItem>
                  <SelectItem value="high">Alta</SelectItem><SelectItem value="critical">Crítica</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} className="bg-emerald-500 hover:bg-emerald-600 text-white">{editId ? 'Salvar' : 'Criar'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Contribute Dialog */}
      <Dialog open={!!showContribute} onOpenChange={() => setShowContribute(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Aportar na Meta</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-2">
            <div><Label className="text-xs">Valor do Aporte (R$)</Label><Input type="number" value={contribAmount || ''} onChange={(e) => setContribAmount(parseFloat(e.target.value) || 0)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowContribute(null)}>Cancelar</Button>
            <Button onClick={handleContribute} className="bg-emerald-500 hover:bg-emerald-600 text-white">Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
