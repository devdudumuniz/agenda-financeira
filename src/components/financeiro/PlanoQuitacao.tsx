'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Target, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFinanceiroStore } from '@/store/financeiro';
import { formatCurrency, calculateAvalanchePlan, calculateSnowballPlan, calculateHybridPlan } from '@/lib/financeiro';

export default function PlanoQuitacao() {
  const { debts, fetchDebts, loading, error } = useFinanceiroStore();
  const [extraMonthly, setExtraMonthly] = useState(500);
  const [simAmount, setSimAmount] = useState(500);

  useEffect(() => { fetchDebts(); }, [fetchDebts]);

  const activeDebts = useMemo(() => debts.filter((d) => d.status !== 'paid' && d.currentBalance > 0), [debts]);

  const debtInputs = useMemo(() => activeDebts.map((d) => ({
    id: d.id, creditor: d.creditor, description: d.description,
    currentBalance: d.currentBalance, monthlyInterestRate: d.monthlyInterestRate,
    minimumPayment: d.minimumPayment || d.installmentAmount || d.currentBalance,
  })), [activeDebts]);

  const avalanchePlan = useMemo(() => calculateAvalanchePlan(debtInputs, extraMonthly), [debtInputs, extraMonthly]);
  const snowballPlan = useMemo(() => calculateSnowballPlan(debtInputs, extraMonthly), [debtInputs, extraMonthly]);
  const hybridPlan = useMemo(() => calculateHybridPlan(debtInputs, extraMonthly), [debtInputs, extraMonthly]);

  const simAvalanche = useMemo(() => calculateAvalanchePlan(debtInputs, simAmount), [debtInputs, simAmount]);

  if (loading.debts) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
      </div>
    );
  }

  if (activeDebts.length === 0) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-bold">Plano de Quitação</h2>
        <Card><CardContent className="py-12 text-center">
          <Target className="h-12 w-12 mx-auto mb-2 text-emerald-300" />
          <p className="text-muted-foreground font-medium">Nenhuma dívida ativa. Parabéns!</p>
          <p className="text-sm text-muted-foreground mt-1">Registre dívidas para ver o plano de quitação</p>
        </CardContent></Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Plano de Quitação</h2>
      </div>

      {error.debts && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-red-600">{error.debts}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => fetchDebts()}>Tentar novamente</Button>
          </CardContent>
        </Card>
      )}

      {/* Extra Monthly Input */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium">Valor extra mensal disponível</label>
              <Input type="number" value={extraMonthly} onChange={(e) => setExtraMonthly(parseFloat(e.target.value) || 0)} className="mt-1" />
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">{activeDebts.length} dívida(s) ativa(s)</p>
              <p className="text-lg font-bold text-red-600">{formatCurrency(activeDebts.reduce((s, d) => s + d.currentBalance, 0))}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Method Comparison */}
      <Tabs defaultValue="avalanche">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="avalanche">🏔️ Avalanche</TabsTrigger>
          <TabsTrigger value="snowball">❄️ Bola de Neve</TabsTrigger>
          <TabsTrigger value="hybrid">🔄 Híbrido</TabsTrigger>
        </TabsList>

        {[
          { value: 'avalanche', plan: avalanchePlan, desc: 'Prioriza juros mais altos. Economiza mais no total.' },
          { value: 'snowball', plan: snowballPlan, desc: 'Prioriza menores saldos. Motivação com quick wins.' },
          { value: 'hybrid', plan: hybridPlan, desc: 'Combina urgência de juros com motivação de quick wins.' },
        ].map(({ value, plan, desc }) => (
          <TabsContent key={value} value={value}>
            <div className="space-y-4">
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground mb-3">{desc}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-xs text-muted-foreground">Meses estimados</p>
                      <p className="text-xl font-bold">{plan.totalMonths >= 999 ? '∞' : plan.totalMonths}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Juros totais</p>
                      <p className="text-xl font-bold text-red-500">{formatCurrency(plan.totalInterest)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Total pago</p>
                      <p className="text-xl font-bold">{formatCurrency(plan.totalPaid)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Action Plan */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2"><Target className="h-4 w-4 text-emerald-500" /> Plano de Ação</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {plan.actionPlan.map((action, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                      className="p-2.5 rounded-lg bg-slate-50 border border-slate-100"
                    >
                      <p className="text-sm">{action}</p>
                    </motion.div>
                  ))}
                </CardContent>
              </Card>

              {/* Debt Order */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Ordem de Pagamento</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {plan.debts.map((debt, i) => (
                    <div key={debt.debtId} className={`flex items-center gap-3 p-3 rounded-lg border ${i === 0 ? 'border-emerald-200 bg-emerald-50' : 'border-slate-100 bg-slate-50'}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${i === 0 ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-600'}`}>
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{debt.creditor}</p>
                        <p className="text-xs text-muted-foreground">Juros: {debt.monthlyInterestRate}%/mês</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold">{formatCurrency(debt.currentBalance)}</p>
                        <p className="text-xs text-muted-foreground">{debt.monthsToPayoff >= 999 ? '∞' : `${debt.monthsToPayoff} meses`}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* Simulator */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><TrendingUp className="h-4 w-4 text-purple-500" /> Simulador de Valor Extra</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <label className="text-sm font-medium">Se eu pagar R$ {simAmount} extras por mês...</label>
            <input
              type="range"
              min={0}
              max={5000}
              step={100}
              value={simAmount}
              onChange={(e) => setSimAmount(parseInt(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-500 mt-2"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>R$ 0</span><span>R$ 5.000</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[100, 300, 500, 1000].map((amount) => {
              const sim = calculateAvalanchePlan(debtInputs, amount);
              return (
                <div key={amount} className={`p-3 rounded-lg border text-center cursor-pointer transition-colors ${simAmount === amount ? 'border-emerald-300 bg-emerald-50' : 'border-slate-100 hover:border-emerald-200'}`}
                  onClick={() => setSimAmount(amount)}
                >
                  <p className="text-sm font-medium">+R$ {amount}/mês</p>
                  <p className="text-xs text-muted-foreground">{sim.totalMonths >= 999 ? '∞' : `${sim.totalMonths} meses`}</p>
                  <p className="text-xs text-red-500">{formatCurrency(sim.totalInterest)} juros</p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
