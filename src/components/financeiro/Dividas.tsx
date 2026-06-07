'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CreditCard, Plus, Trash2, Edit2, DollarSign, History } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useFinanceiroStore, type Debt } from '@/store/financeiro';
import { formatCurrency, formatDate, getTemperatureInfo, getTemperatureByDebt, DEBT_TYPES } from '@/lib/financeiro';
import { toast } from 'sonner';

const PRIORITY_LABELS: Record<string, string> = { low: 'Baixa', medium: 'Média', high: 'Alta', critical: 'Crítica' };
const PRIORITY_COLORS: Record<string, string> = { low: 'bg-slate-100 text-slate-600', medium: 'bg-amber-100 text-amber-700', high: 'bg-orange-100 text-orange-700', critical: 'bg-red-100 text-red-700' };
const STATUS_LABELS: Record<string, string> = { active: 'Ativa', overdue: 'Atrasada', negotiating: 'Renegociando', paid: 'Quitada', suspended: 'Suspensa', disputed: 'Contestada' };
const STATUS_COLORS: Record<string, string> = { active: 'bg-emerald-100 text-emerald-700', overdue: 'bg-red-100 text-red-700', negotiating: 'bg-amber-100 text-amber-700', paid: 'bg-emerald-100 text-emerald-800', suspended: 'bg-slate-100 text-slate-600', disputed: 'bg-purple-100 text-purple-700' };

export default function Dividas() {
  const { debts, fetchDebts, addDebt, updateDebt, deleteDebt, addDebtPayment, loading, error } = useFinanceiroStore();
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [showPayment, setShowPayment] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [form, setForm] = useState({
    creditor: '', description: '', originalAmount: 0, currentBalance: 0, installmentCount: 1,
    installmentAmount: 0, minimumPayment: 0, monthlyInterestRate: 0, dueDay: 1,
    status: 'active', priority: 'medium', negotiable: true, debtType: 'other', notes: '',
  });

  useEffect(() => { fetchDebts(); }, [fetchDebts]);

  const totalDividas = useMemo(() => debts.reduce((s, d) => s + d.currentBalance, 0), [debts]);
  const totalPago = useMemo(() => debts.reduce((s, d) => s + (d.originalAmount - d.currentBalance), 0), [debts]);

  const handleSubmit = async () => {
    if (!form.creditor.trim()) {
      toast.error('Credor é obrigatório.');
      return;
    }
    if (!form.originalAmount || form.originalAmount <= 0) {
      toast.error('Valor original deve ser maior que zero.');
      return;
    }
    try {
      const data = { ...form, annualInterestRate: ((1 + form.monthlyInterestRate / 100) ** 12 - 1) * 100 };
      if (editId) {
        await updateDebt(editId, data);
        setEditId(null);
        toast.success('Dívida atualizada com sucesso!');
      } else {
        await addDebt(data);
        toast.success('Dívida criada com sucesso!');
      }
      setShowAdd(false);
      resetForm();
    } catch {
      toast.error('Erro ao salvar dívida.');
    }
  };

  const resetForm = () => setForm({ creditor: '', description: '', originalAmount: 0, currentBalance: 0, installmentCount: 1, installmentAmount: 0, minimumPayment: 0, monthlyInterestRate: 0, dueDay: 1, status: 'active', priority: 'medium', negotiable: true, debtType: 'other', notes: '' });

  const handleEdit = (d: Debt) => {
    setEditId(d.id);
    setForm({ creditor: d.creditor, description: d.description, originalAmount: d.originalAmount, currentBalance: d.currentBalance, installmentCount: d.installmentCount, installmentAmount: d.installmentAmount, minimumPayment: d.minimumPayment, monthlyInterestRate: d.monthlyInterestRate, dueDay: d.dueDay, status: d.status, priority: d.priority, negotiable: d.negotiable, debtType: d.debtType, notes: d.notes || '' });
    setShowAdd(true);
  };

  const handlePayment = async () => {
    if (!showPayment || paymentAmount <= 0) return;
    try {
      await addDebtPayment(showPayment, { amount: paymentAmount, date: new Date().toISOString().split('T')[0], status: 'paid' });
      toast.success('Pagamento registrado com sucesso!');
      setShowPayment(null);
      setPaymentAmount(0);
    } catch {
      toast.error('Erro ao registrar pagamento.');
    }
  };

  if (loading.debts) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error.debts && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-red-600">{error.debts}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => fetchDebts()}>Tentar novamente</Button>
          </CardContent>
        </Card>
      )}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Dívidas</h2>
          <p className="text-sm text-muted-foreground">Total: {formatCurrency(totalDividas)} · Pago: {formatCurrency(totalPago)}</p>
        </div>
        <Button onClick={() => { setEditId(null); resetForm(); setShowAdd(true); }} className="bg-red-500 hover:bg-red-600 text-white">
          <Plus className="h-4 w-4 mr-2" /> Nova Dívida
        </Button>
      </div>

      {debts.length === 0 ? (
        <Card><CardContent className="py-12 text-center">
          <CreditCard className="h-12 w-12 mx-auto mb-2 text-emerald-300" />
          <p className="text-muted-foreground font-medium">Nenhuma dívida registrada</p>
          <p className="text-sm text-muted-foreground mt-1">Clique em "Nova Dívida" para começar</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-3 max-h-[calc(65vh-4rem)] lg:max-h-[65vh] overflow-y-auto pr-1">
          <AnimatePresence>
            {debts.map((d, i) => {
              const paid = d.originalAmount > 0 ? ((d.originalAmount - d.currentBalance) / d.originalAmount) * 100 : 0;
              const debtTemp = getTemperatureInfo(getTemperatureByDebt(d.status));
              return (
                <motion.div key={d.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card className={`border ${debtTemp.borderColor}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold truncate">{d.creditor}</p>
                            <Badge className={`text-[10px] ${STATUS_COLORS[d.status] || ''}`}>{STATUS_LABELS[d.status] || d.status}</Badge>
                            <Badge className={`text-[10px] ${PRIORITY_COLORS[d.priority] || ''}`}>{PRIORITY_LABELS[d.priority] || d.priority}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{d.description}</p>
                        </div>
                        <div className="text-right shrink-0 ml-3">
                          <p className={`text-lg font-bold ${debtTemp.textColor}`}>{formatCurrency(d.currentBalance)}</p>
                          <p className="text-xs text-muted-foreground">de {formatCurrency(d.originalAmount)}</p>
                        </div>
                      </div>
                      <Progress value={paid} className="h-2 mb-2" />
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
                        <span>{paid.toFixed(0)}% pago</span>
                        {d.monthlyInterestRate > 0 && <span>Juros: {d.monthlyInterestRate}%/mês</span>}
                        {d.installmentCount > 1 && <span>{d.installmentCount}x de {formatCurrency(d.installmentAmount)}</span>}
                      </div>
                      <div className="flex gap-2">
                        {d.status !== 'paid' && (
                          <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => { setShowPayment(d.id); setPaymentAmount(d.minimumPayment || d.installmentAmount); }}>
                            <DollarSign className="h-3 w-3 mr-1" /> Registrar Pgto.
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" className="text-xs h-7" onClick={() => handleEdit(d)}><Edit2 className="h-3 w-3 mr-1" /> Editar</Button>
                        <Button size="sm" variant="ghost" className="text-xs h-7 text-slate-400 hover:text-red-500" onClick={() => { if (confirm('Excluir?')) { deleteDebt(d.id).then(() => toast.success('Dívida excluída com sucesso!')).catch(() => toast.error('Erro ao excluir dívida.')); } }}><Trash2 className="h-3 w-3" /></Button>
                      </div>
                      {d.payments.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-100">
                          <p className="text-xs font-medium text-muted-foreground mb-1.5 flex items-center gap-1"><History className="h-3 w-3" /> Histórico</p>
                          <div className="space-y-1 max-h-24 overflow-y-auto">
                            {d.payments.map((p) => (
                              <div key={p.id} className="flex justify-between text-xs">
                                <span className="text-muted-foreground">{formatDate(p.date)}</span>
                                <span className="font-medium">{formatCurrency(p.amount)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editId ? 'Editar' : 'Nova'} Dívida</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><Label className="text-xs">Credor</Label><Input value={form.creditor} onChange={(e) => setForm({ ...form, creditor: e.target.value })} placeholder="Ex: Nubank, Banco..." /></div>
              <div><Label className="text-xs">Tipo</Label>
                <Select value={form.debtType} onValueChange={(v) => setForm({ ...form, debtType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{DEBT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div><Label className="text-xs">Descrição</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><Label className="text-xs">Valor Original (R$)</Label><Input type="number" value={form.originalAmount || ''} onChange={(e) => setForm({ ...form, originalAmount: parseFloat(e.target.value) || 0, currentBalance: editId ? form.currentBalance : parseFloat(e.target.value) || 0 })} /></div>
              <div><Label className="text-xs">Saldo Devedor (R$)</Label><Input type="number" value={form.currentBalance || ''} onChange={(e) => setForm({ ...form, currentBalance: parseFloat(e.target.value) || 0 })} /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><Label className="text-xs">Parcelas</Label><Input type="number" value={form.installmentCount || ''} onChange={(e) => setForm({ ...form, installmentCount: parseInt(e.target.value) || 1 })} /></div>
              <div><Label className="text-xs">Valor Parcela</Label><Input type="number" value={form.installmentAmount || ''} onChange={(e) => setForm({ ...form, installmentAmount: parseFloat(e.target.value) || 0 })} /></div>
              <div><Label className="text-xs">Pgto. Mínimo</Label><Input type="number" value={form.minimumPayment || ''} onChange={(e) => setForm({ ...form, minimumPayment: parseFloat(e.target.value) || 0 })} /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><Label className="text-xs">Juros Mensal (%)</Label><Input type="number" step="0.1" value={form.monthlyInterestRate || ''} onChange={(e) => setForm({ ...form, monthlyInterestRate: parseFloat(e.target.value) || 0 })} /></div>
              <div><Label className="text-xs">Dia Vencimento</Label><Input type="number" min="1" max="31" value={form.dueDay || ''} onChange={(e) => setForm({ ...form, dueDay: parseInt(e.target.value) || 1 })} /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><Label className="text-xs">Prioridade</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Baixa</SelectItem><SelectItem value="medium">Média</SelectItem>
                    <SelectItem value="high">Alta</SelectItem><SelectItem value="critical">Crítica</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Ativa</SelectItem><SelectItem value="overdue">Atrasada</SelectItem>
                    <SelectItem value="negotiating">Renegociando</SelectItem><SelectItem value="paid">Quitada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.negotiable} onCheckedChange={(v) => setForm({ ...form, negotiable: v })} />
              <Label className="text-xs">Negociável</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} className="bg-red-500 hover:bg-red-600 text-white">{editId ? 'Salvar' : 'Criar'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog open={!!showPayment} onOpenChange={() => setShowPayment(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Registrar Pagamento</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-2">
            <div><Label className="text-xs">Valor do Pagamento (R$)</Label><Input type="number" value={paymentAmount || ''} onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPayment(null)}>Cancelar</Button>
            <Button onClick={handlePayment} className="bg-emerald-500 hover:bg-emerald-600 text-white">Confirmar Pgto.</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
