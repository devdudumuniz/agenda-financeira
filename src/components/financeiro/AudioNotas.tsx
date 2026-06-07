'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Volume2, FileText, Trash2, CheckCircle, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useFinanceiroStore, type AudioNote } from '@/store/financeiro';
import { formatCurrency, getTemperatureColor } from '@/lib/financeiro';
import { toast } from 'sonner';

const safeParse = (str: string) => { try { return JSON.parse(str || '{}'); } catch { return {}; } };

const STATUS_LABELS: Record<string, string> = {
  recorded: 'Gravado', transcribed: 'Transcrito', parsed: 'Interpretado',
  needs_review: 'Revisar', confirmed: 'Confirmado', discarded: 'Descartado',
};
const STATUS_COLORS: Record<string, string> = {
  recorded: 'bg-slate-100 text-slate-600', transcribed: 'bg-blue-100 text-blue-700',
  parsed: 'bg-purple-100 text-purple-700', needs_review: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-emerald-100 text-emerald-700', discarded: 'bg-slate-100 text-slate-400',
};

export default function AudioNotas() {
  const { audioNotes, fetchAudioNotes, addAudioNote, updateAudioNote, deleteAudioNote, addTransaction, addDebt, loading, error } = useFinanceiroStore();
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcriptionResult, setTranscriptionResult] = useState<{ transcription: string; tipo: string; descricao: string; valor: number; categoria?: string } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTipo, setConfirmTipo] = useState('Despesa');
  const [confirmDesc, setConfirmDesc] = useState('');
  const [confirmValor, setConfirmValor] = useState(0);
  const [waveformBars, setWaveformBars] = useState<number[]>(Array(20).fill(5));
  const [textInput, setTextInput] = useState('');
  const [showTextInput, setShowTextInput] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => { fetchAudioNotes(); }, [fetchAudioNotes]);

  useEffect(() => {
    if (!isRecording) return;
    const interval = setInterval(() => {
      setWaveformBars(Array(20).fill(0).map(() => Math.random() * 30 + 5));
    }, 100);
    return () => clearInterval(interval);
  }, [isRecording]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Microphone error:', err);
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }, [isRecording]);

  const transcribeAudio = useCallback(async () => {
    if (!audioBlob) return;
    setIsTranscribing(true);
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve) => {
        reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
        reader.readAsDataURL(audioBlob);
      });
      const res = await fetch('/api/audio-transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio: base64 }),
      });
      const result = await res.json();
      setTranscriptionResult(result);
      setConfirmTipo(result.tipo || 'Despesa');
      setConfirmDesc(result.descricao || '');
      setConfirmValor(result.valor || 0);
      setConfirmOpen(true);
    } catch (err) {
      console.error('Transcription error:', err);
    } finally {
      setIsTranscribing(false);
    }
  }, [audioBlob]);

  const parseTextInput = useCallback(async () => {
    if (!textInput.trim()) return;
    setIsTranscribing(true);
    try {
      const res = await fetch('/api/audio-transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textInput }),
      });
      const result = await res.json();
      setTranscriptionResult({ ...result, transcription: textInput });
      setConfirmTipo(result.tipo || 'Despesa');
      setConfirmDesc(result.descricao || '');
      setConfirmValor(result.valor || 0);
      setConfirmOpen(true);
    } catch (err) {
      console.error('Parse error:', err);
    } finally {
      setIsTranscribing(false);
    }
  }, [textInput]);

  const handleConfirm = async () => {
    if (!transcriptionResult) return;
    try {
      await addAudioNote({
        transcript: transcriptionResult.transcription,
        parsedIntent: JSON.stringify({ tipo: confirmTipo, descricao: confirmDesc, valor: confirmValor }),
        confidence: 0.8,
        status: 'confirmed',
        linkedType: confirmTipo,
      });

      const now = new Date().toISOString().split('T')[0];
      if (confirmTipo === 'Receita') {
        await addTransaction({ type: 'income', description: confirmDesc, amount: confirmValor, date: now, categoryId: 'Outros', paymentMethod: 'pix', status: 'paid', source: 'audio' });
      } else if (confirmTipo === 'Despesa') {
        await addTransaction({ type: 'expense', description: confirmDesc, amount: confirmValor, date: now, categoryId: transcriptionResult?.categoria || 'Outros', paymentMethod: 'pix', status: 'pending', source: 'audio' });
      } else if (confirmTipo === 'Divida') {
        const monthlyRate = 0;
        await addDebt({ creditor: confirmDesc, description: confirmDesc, originalAmount: confirmValor, currentBalance: confirmValor, installmentCount: 1, installmentAmount: confirmValor, minimumPayment: confirmValor, monthlyInterestRate: monthlyRate, annualInterestRate: ((1 + monthlyRate / 100) ** 12 - 1) * 100, status: 'active', priority: 'medium', negotiable: true, debtType: 'other' });
      }

      toast.success('Lançamento confirmado com sucesso!');
      setConfirmOpen(false);
      setTranscriptionResult(null);
      setAudioBlob(null);
      setTextInput('');
    } catch {
      toast.error('Erro ao confirmar lançamento.');
    }
  };

  return (
    <div className="space-y-4">
      {error.audioNotes && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-red-600">{error.audioNotes}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => fetchAudioNotes()}>Tentar novamente</Button>
          </CardContent>
        </Card>
      )}

      <h2 className="text-xl font-bold">Notas por Áudio</h2>

      {/* Recording Card */}
      <Card className="border-slate-200">
        <CardContent className="p-6">
          <div className="flex flex-col items-center gap-5">
            <div className="flex items-center gap-1 h-14">
              {waveformBars.map((h, i) => (
                <motion.div key={i} className={`w-1.5 rounded-full ${isRecording ? 'bg-emerald-500' : 'bg-slate-200'}`} animate={{ height: isRecording ? h : 5 }} transition={{ duration: 0.1 }} />
              ))}
            </div>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button size="lg" className={`rounded-full w-16 h-16 ${isRecording ? 'bg-red-500 hover:bg-red-600 animate-pulse' : 'bg-emerald-500 hover:bg-emerald-600'} text-white shadow-lg`}
                onClick={isRecording ? stopRecording : startRecording}
              >
                {isRecording ? <MicOff className="h-7 w-7" /> : <Mic className="h-7 w-7" />}
              </Button>
            </motion.div>
            <p className="text-sm text-muted-foreground">{isRecording ? 'Gravando... Clique para parar' : 'Clique para gravar'}</p>

            {audioBlob && !isRecording && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center gap-3">
                <Button onClick={transcribeAudio} disabled={isTranscribing} className="bg-emerald-500 hover:bg-emerald-600 text-white">
                  {isTranscribing ? <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" /> Transcrevendo...</> : <><Volume2 className="h-4 w-4 mr-2" /> Transcrever Áudio</>}
                </Button>
              </motion.div>
            )}

            <div className="w-full border-t border-slate-100 pt-4 mt-2">
              <Button variant="outline" size="sm" className="w-full" onClick={() => setShowTextInput(!showTextInput)}>
                {showTextInput ? 'Fechar' : '✏️ Digitar texto manualmente'}
              </Button>
              {showTextInput && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-3 space-y-2">
                  <textarea className="w-full rounded-lg border border-slate-200 p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500" rows={3}
                    placeholder="Ex: Gastei 87 reais no mercado hoje no Pix"
                    value={textInput} onChange={(e) => setTextInput(e.target.value)}
                  />
                  <Button onClick={parseTextInput} disabled={isTranscribing || !textInput.trim()} className="w-full bg-emerald-500 hover:bg-emerald-600 text-white">
                    {isTranscribing ? 'Interpretando...' : 'Interpretar Texto'}
                  </Button>
                </motion.div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* History */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><FileText className="h-4 w-4 text-slate-500" /> Histórico</CardTitle>
        </CardHeader>
        <CardContent>
          {audioNotes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground"><Mic className="h-10 w-10 mx-auto mb-2 text-slate-300" /><p className="text-sm font-medium">Nenhuma nota registrada</p><p className="text-xs mt-1">Grave um áudio ou digite texto para começar</p></div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              <AnimatePresence>
                {audioNotes.map((n) => {
                  const parsed = safeParse(n.parsedIntent);
                  return (
                    <motion.div key={n.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                      className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className={`text-[10px] ${STATUS_COLORS[n.status] || ''}`}>{STATUS_LABELS[n.status] || n.status}</Badge>
                          {parsed.tipo && <Badge className="text-[10px] bg-slate-100 text-slate-600">{parsed.tipo}</Badge>}
                        </div>
                        <p className="text-sm line-clamp-1">&quot;{n.transcript}&quot;</p>
                        {parsed.valor > 0 && <p className={`text-sm font-semibold mt-0.5 ${getTemperatureColor(parsed.valor).text}`}>{formatCurrency(parsed.valor)}</p>}
                      </div>
                      <div className="flex gap-1 ml-3 shrink-0">
                        {n.status === 'needs_review' && (
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-500" onClick={() => updateAudioNote(n.id, { status: 'confirmed' })}><CheckCircle className="h-3.5 w-3.5" /></Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-red-500" onClick={() => deleteAudioNote(n.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Confirm Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Confirmar Lançamento</DialogTitle></DialogHeader>
          {transcriptionResult && (
            <div className="space-y-4 pt-2">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-muted-foreground mb-1">Transcrição:</p>
                <p className="text-sm font-medium">&quot;{transcriptionResult.transcription}&quot;</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Tipo</Label>
                  <Select value={confirmTipo} onValueChange={setConfirmTipo}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Receita">Receita</SelectItem>
                      <SelectItem value="Despesa">Despesa</SelectItem>
                      <SelectItem value="Divida">Dívida</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Valor</Label>
                  <Input type="number" value={confirmValor || ''} onChange={(e) => setConfirmValor(parseFloat(e.target.value) || 0)} />
                </div>
              </div>
              <div>
                <Label className="text-xs">Descrição</Label>
                <Input value={confirmDesc} onChange={(e) => setConfirmDesc(e.target.value)} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setConfirmOpen(false); setTranscriptionResult(null); }}>Cancelar</Button>
            <Button onClick={handleConfirm} className="bg-emerald-500 hover:bg-emerald-600 text-white"><CheckCircle className="h-4 w-4 mr-2" /> Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
