'use client';

import { useState, useRef } from 'react';
import { Settings as SettingsIcon, Download, Upload, Database, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useFinanceiroStore } from '@/store/financeiro';
import { toast } from 'sonner';

export default function Configuracoes() {
  const { exportBackup, importBackup, seedCategories } = useFinanceiroStore();
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    try {
      const json = await exportBackup();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `financeflow-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Backup exportado com sucesso!');
    } catch (e) {
      toast.error('Erro ao exportar backup.');
    }
  };

  const handleImport = async () => {
    if (!confirm('Atenção: a importação de backup substituirá TODOS os dados atuais. Deseja continuar?')) return;
    fileRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setImporting(true);
    try {
      const text = await f.text();
      await importBackup(text);
      toast.success('Backup importado com sucesso!');
    } catch (e) {
      toast.error('Erro ao importar backup.');
    } finally {
      setImporting(false);
    }
  };

  const handleSeed = async () => {
    try {
      await seedCategories();
      toast.success('Categorias criadas com sucesso!');
    } catch (e) {
      toast.error('Erro ao criar categorias.');
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Configurações</h2>

      {/* Backup */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Database className="h-4 w-4 text-slate-500" /> Backup</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Exporte ou importe todos os dados do sistema em formato JSON.</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button variant="outline" onClick={handleExport} className="w-full sm:flex-1">
              <Download className="h-4 w-4 mr-2" /> Exportar Backup
            </Button>
            <Button variant="outline" onClick={handleImport} disabled={importing} className="w-full sm:flex-1">
              <Upload className="h-4 w-4 mr-2" /> {importing ? 'Importando...' : 'Importar Backup'}
            </Button>
            <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleFileChange} />
          </div>
        </CardContent>
      </Card>

      {/* Categories Seed */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><SettingsIcon className="h-4 w-4 text-slate-500" /> Categorias</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Criar categorias padrão do sistema (Receitas e Despesas).</p>
          <Button onClick={handleSeed} className="bg-emerald-500 hover:bg-emerald-600 text-white">
            <Database className="h-4 w-4 mr-2" /> Criar Categorias Padrão
          </Button>
        </CardContent>
      </Card>

      {/* Temperature Config */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Temperatura Financeira</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-3 p-2 rounded-lg bg-emerald-50"><span className="w-3 h-3 rounded-full bg-emerald-500" /> <span className="font-medium">Seguro</span> — Até R$ 99,99</div>
            <div className="flex items-center gap-3 p-2 rounded-lg bg-amber-50"><span className="w-3 h-3 rounded-full bg-amber-500" /> <span className="font-medium">Atenção</span> — R$ 100 a R$ 499,99</div>
            <div className="flex items-center gap-3 p-2 rounded-lg bg-orange-50"><span className="w-3 h-3 rounded-full bg-orange-500" /> <span className="font-medium">Quente</span> — R$ 500 a R$ 999,99</div>
            <div className="flex items-center gap-3 p-2 rounded-lg bg-red-50"><span className="w-3 h-3 rounded-full bg-red-500" /> <span className="font-medium">Crítico</span> — Acima de R$ 1.000</div>
          </div>
          <Separator className="my-3" />
          <p className="text-xs text-muted-foreground">Orçamento: ≤50% seguro, 51-80% atenção, 81-100% quente, &gt;100% crítico</p>
          <p className="text-xs text-muted-foreground mt-1">Dívidas: em dia seguro, vence em 7 dias atenção, atrasada quente, atrasada + juros alto crítico</p>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Info className="h-4 w-4 text-slate-500" /> Sobre</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-slate-700">FinanceFlow</span> — Sistema pessoal de gestão financeira.
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Controle receitas, despesas, dívidas, investimentos e assinaturas com análise de temperatura financeira, plano de quitação e lançamento por áudio.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
