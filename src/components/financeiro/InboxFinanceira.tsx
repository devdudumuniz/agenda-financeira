'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Inbox, CheckCircle, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useFinanceiroStore } from '@/store/financeiro';
import { formatCurrency } from '@/lib/financeiro';
import { toast } from 'sonner';

const safeParse = (str: string) => { try { return JSON.parse(str || '{}'); } catch { return {}; } };

export default function InboxFinanceira() {
  const { audioNotes, fetchAudioNotes, updateAudioNote, deleteAudioNote, transactions, fetchTransactions, updateTransaction, deleteTransaction, loading, error } = useFinanceiroStore();

  useEffect(() => { fetchAudioNotes(); fetchTransactions(); }, [fetchAudioNotes, fetchTransactions]);

  const pendingNotes = audioNotes.filter((n) => n.status === 'needs_review' || n.status === 'parsed');
  const pendingTransactions = transactions.filter((t) => t.status === 'needs_review');
  const allItems = [
    ...pendingNotes.map((n) => ({ id: n.id, type: 'audio' as const, description: n.transcript, valor: safeParse(n.parsedIntent).valor || 0, status: n.status, data: n })),
    ...pendingTransactions.map((t) => ({ id: t.id, type: 'transaction' as const, description: t.description, valor: t.amount, status: t.status, data: t })),
  ];

  if (loading.audioNotes || loading.transactions) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {(error.audioNotes || error.transactions) && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-red-600">{error.audioNotes || error.transactions}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => { fetchAudioNotes(); fetchTransactions(); }}>Tentar novamente</Button>
          </CardContent>
        </Card>
      )}

      <h2 className="text-xl font-bold">Inbox Financeira</h2>
      <p className="text-sm text-muted-foreground">{allItems.length} item(ns) precisam de atenção</p>

      {allItems.length === 0 ? (
        <Card><CardContent className="py-12 text-center">
          <Inbox className="h-12 w-12 mx-auto mb-2 text-emerald-300" />
          <p className="text-muted-foreground font-medium">Inbox vazia! Tudo em dia</p>
          <p className="text-sm text-muted-foreground mt-1">Itens pendentes aparecerão aqui</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-3">
          {allItems.map((item, i) => (
            <motion.div key={`${item.type}-${item.id}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="border-amber-200">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Badge className="text-[10px] bg-amber-100 text-amber-700">Revisar</Badge>
                      <Badge className="text-[10px] bg-slate-100 text-slate-600">{item.type === 'audio' ? 'Áudio' : 'Lançamento'}</Badge>
                    </div>
                    {item.valor > 0 && <span className="text-sm font-bold">{formatCurrency(item.valor)}</span>}
                  </div>
                  <p className="text-sm mb-3 line-clamp-2">{item.description}</p>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <Button size="sm" className="text-xs h-7 bg-emerald-500 hover:bg-emerald-600 text-white w-full sm:w-auto"
                      onClick={async () => {
                        try {
                          if (item.type === 'audio') await updateAudioNote(item.id, { status: 'confirmed' });
                          else if (item.type === 'transaction') await updateTransaction(item.id, { status: 'confirmed' });
                          toast.success('Item confirmado com sucesso!');
                        } catch {
                          toast.error('Erro ao confirmar item.');
                        }
                      }}
                    >
                      <CheckCircle className="h-3 w-3 mr-1" /> Confirmar
                    </Button>
                    <Button size="sm" variant="outline" className="text-xs h-7 w-full sm:w-auto"
                      onClick={async () => {
                        try {
                          if (item.type === 'audio') await updateAudioNote(item.id, { status: 'discarded' });
                          else if (item.type === 'transaction') await deleteTransaction(item.id);
                          toast.success('Item descartado com sucesso!');
                        } catch {
                          toast.error('Erro ao descartar item.');
                        }
                      }}
                    >
                      <X className="h-3 w-3 mr-1" /> Descartar
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
