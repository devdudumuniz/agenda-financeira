'use client';

import { useState, useCallback } from 'react';
import { Upload, FileText, CheckCircle, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useFinanceiroStore } from '@/store/financeiro';
import { formatCurrency } from '@/lib/financeiro';
import { toast } from 'sonner';

interface ParsedRow {
  date: string;
  description: string;
  amount: number;
  type: string;
  category: string;
}

export default function Importar() {
  const { importTransactions, loading, error } = useFinanceiroStore();
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState(0);

  const guessCategory = useCallback((desc: string): string => {
    const lower = desc.toLowerCase();
    if (lower.includes('uber') || lower.includes('99')) return 'Transporte';
    if (lower.includes('ifood') || lower.includes('delivery')) return 'Alimentação Fora';
    if (lower.includes('mercado') || lower.includes('pao') || lower.includes('pão')) return 'Mercado';
    if (lower.includes('netflix') || lower.includes('spotify') || lower.includes('prime')) return 'Assinaturas';
    if (lower.includes('farmacia') || lower.includes('droga')) return 'Farmácia';
    if (lower.includes('luz') || lower.includes('energia')) return 'Energia';
    return 'Outros';
  }, []);

  const handleFile = useCallback(async (f: File) => {
    setFile(f);
    const text = await f.text();
    const lines = text.split('\n').filter((l) => l.trim());
    const parsed: ParsedRow[] = [];

    // Skip header
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(/[,;\t]/).map((c) => c.trim().replace(/"/g, ''));
      if (cols.length >= 3) {
        const date = cols[0] || '';
        const description = cols[1] || '';
        const amount = Math.abs(parseFloat(cols[2]?.replace(',', '.') || '0'));
        const type = amount > 0 && cols[2]?.startsWith('-') ? 'expense' : (description.toLowerCase().includes('receita') || description.toLowerCase().includes('salário') ? 'income' : 'expense');
        const category = guessCategory(description);
        parsed.push({ date, description, amount, type, category });
      }
    }
    setRows(parsed);
  }, [guessCategory]);

  const handleImport = async () => {
    setImporting(true);
    try {
      await importTransactions({
        transactions: rows.map((row) => ({
          type: row.type,
          description: row.description,
          amount: row.amount,
          date: row.date || new Date().toISOString().split('T')[0],
          categoryId: row.category,
          paymentMethod: 'other',
          status: 'needs_review',
          source: 'import',
        })),
      });
      setImported(rows.length);
      toast.success(`${rows.length} lançamentos importados com sucesso!`);
    } catch {
      toast.error('Erro ao importar lançamentos.');
    } finally {
      setImporting(false);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [handleFile]);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Importar Extrato</h2>

      {error.import && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-red-600">{error.import}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={handleImport}>Tentar novamente</Button>
          </CardContent>
        </Card>
      )}

      {/* Drop Zone */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:border-emerald-400 transition-colors cursor-pointer"
        onClick={() => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = '.csv,.txt';
          input.onchange = (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) handleFile(f); };
          input.click();
        }}
      >
        <Upload className="h-10 w-10 mx-auto mb-3 text-slate-400" />
        <p className="text-sm font-medium">Arraste o arquivo CSV aqui ou clique para selecionar</p>
        <p className="text-xs text-muted-foreground mt-1">Formatos: CSV com colunas Data, Descrição, Valor</p>
        {file && <Badge className="mt-3"><FileText className="h-3 w-3 mr-1" /> {file.name}</Badge>}
      </div>

      {/* Preview */}
      {rows.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center justify-between">
              <span>Pré-visualização ({rows.length} linhas)</span>
              {imported > 0 && <Badge className="bg-emerald-100 text-emerald-700"><CheckCircle className="h-3 w-3 mr-1" /> {imported} importados</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-64 overflow-y-auto overflow-x-auto">
              <table className="w-full text-xs min-w-[600px]">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="text-left p-2 font-medium">Data</th>
                    <th className="text-left p-2 font-medium">Descrição</th>
                    <th className="text-right p-2 font-medium">Valor</th>
                    <th className="text-left p-2 font-medium">Categoria</th>
                    <th className="text-left p-2 font-medium">Tipo</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 50).map((row, i) => (
                    <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="p-2">{row.date}</td>
                      <td className="p-2 truncate max-w-[200px]">{row.description}</td>
                      <td className="p-2 text-right font-medium">{formatCurrency(row.amount)}</td>
                      <td className="p-2"><Badge variant="outline" className="text-[10px]">{row.category}</Badge></td>
                      <td className="p-2"><Badge className={`text-[10px] ${row.type === 'income' ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'}`}>{row.type === 'income' ? 'Receita' : 'Despesa'}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex gap-3">
              <Button onClick={handleImport} disabled={importing} className="bg-emerald-500 hover:bg-emerald-600 text-white">
                {importing ? 'Importando...' : `Importar ${rows.length} lançamentos`}
              </Button>
              <Button variant="outline" onClick={() => { setRows([]); setFile(null); setImported(0); }}>Limpar</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
