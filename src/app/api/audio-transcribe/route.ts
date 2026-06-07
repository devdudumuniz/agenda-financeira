import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { audio, text } = body;

    let transcript = text || '';
    let parsedData: {
      tipo: string;
      descricao: string;
      valor: number;
      categoria?: string;
      isEssential?: boolean;
    };

    // Try z-ai-web-dev-sdk for transcription + LLM parsing
    let usedAI = false;
    
    if (audio) {
      try {
        const ZAI = (await import('z-ai-web-dev-sdk')).default;
        const zai = await ZAI.create();
        
        // Transcribe audio using ASR
        const asrResult = await zai.audio.asr.create({
          file_base64: audio,
        });
        transcript = asrResult.text || transcript;

        // Parse financial data using LLM
        try {
          const completion = await zai.chat.completions.create({
            messages: [
              {
                role: 'assistant',
                content:
                  'Você é um assistente financeiro. Analise a transcrição de áudio do usuário e extraia informações financeiras estruturadas. Responda APENAS com JSON válido no formato: { "tipo": "Despesa"|"Divida"|"Receita"|"Investimento", "descricao": "descrição curta", "valor": número, "categoria": "categoria da despesa se aplicável", "isEssential": boolean }. Se não conseguir identificar um valor, use 0. Se não conseguir identificar a categoria, use "Outros".',
              },
              {
                role: 'user',
                content: `Analise esta transcrição e extraia os dados financeiros: "${transcript}"`,
              },
            ],
            thinking: { type: 'disabled' },
          });

          const llmResponse = completion.choices[0]?.message?.content || '';
          const jsonMatch = llmResponse.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            parsedData = JSON.parse(jsonMatch[0]);
            usedAI = true;
          } else {
            parsedData = parseFinancialText(transcript);
          }
        } catch {
          parsedData = parseFinancialText(transcript);
        }
      } catch {
        // z-ai SDK not available, use fallback
        parsedData = parseFinancialText(transcript || 'Áudio recebido');
      }
    } else if (text) {
      // Text-only input, try LLM first
      try {
        const ZAI = (await import('z-ai-web-dev-sdk')).default;
        const zai = await ZAI.create();
        
        const completion = await zai.chat.completions.create({
          messages: [
            {
              role: 'assistant',
              content:
                'Você é um assistente financeiro. Analise o texto do usuário e extraia informações financeiras estruturadas. Responda APENAS com JSON válido no formato: { "tipo": "Despesa"|"Divida"|"Receita"|"Investimento", "descricao": "descrição curta", "valor": número, "categoria": "categoria se aplicável", "isEssential": boolean }. Se não conseguir identificar um valor, use 0.',
            },
            {
              role: 'user',
              content: `Analise este texto e extraia os dados financeiros: "${text}"`,
            },
          ],
          thinking: { type: 'disabled' },
        });

        const llmResponse = completion.choices[0]?.message?.content || '';
        const jsonMatch = llmResponse.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedData = JSON.parse(jsonMatch[0]);
          usedAI = true;
        } else {
          parsedData = parseFinancialText(text);
        }
      } catch {
        parsedData = parseFinancialText(text);
      }
    } else {
      return NextResponse.json(
        { error: 'Audio data or text is required' },
        { status: 400 }
      );
    }

    if (!parsedData) {
      parsedData = parseFinancialText(transcript);
    }

    const parsedIntent = {
      tipo: parsedData.tipo || 'Despesa',
      descricao: parsedData.descricao || transcript,
      valor: parsedData.valor || 0,
      categoria: parsedData.categoria || 'Outros',
      isEssential: parsedData.isEssential ?? false,
    };

    let confidence = 0.3;
    if (parsedData.valor && parsedData.valor > 0) confidence += 0.3;
    if (parsedData.descricao && parsedData.descricao !== transcript) confidence += 0.2;
    if (parsedData.categoria && parsedData.categoria !== 'Outros') confidence += 0.2;
    if (usedAI) confidence = Math.min(confidence + 0.2, 1.0);

    const audioNote = await db.audioNote.create({
      data: {
        transcript,
        parsedIntent: JSON.stringify(parsedIntent),
        confidence,
        status: usedAI ? 'parsed' : 'needs_review',
        audioBlob: audio || null,
      },
    });

    return NextResponse.json({
      id: audioNote.id,
      transcription: transcript,
      tipo: parsedIntent.tipo,
      descricao: parsedIntent.descricao,
      valor: parsedIntent.valor,
      categoria: parsedIntent.categoria,
      confidence,
      status: audioNote.status,
    });
  } catch (error) {
    console.error('Audio transcription error:', error);
    return NextResponse.json(
      {
        transcription: 'Erro na transcrição. Tente novamente.',
        tipo: 'Despesa',
        descricao: '',
        valor: 0,
        categoria: 'Outros',
        confidence: 0,
        status: 'needs_review',
      },
      { status: 500 }
    );
  }
}

function parseFinancialText(text: string): {
  tipo: string;
  descricao: string;
  valor: number;
  categoria?: string;
} {
  let tipo = 'Despesa';
  let descricao = text;
  let valor = 0;
  let categoria = 'Outros';

  const lowerText = text.toLowerCase();
  if (lowerText.includes('receita') || lowerText.includes('salário') || lowerText.includes('renda') || lowerText.includes('ganhei') || lowerText.includes('recebi')) {
    tipo = 'Receita';
  } else if (lowerText.includes('dívida') || lowerText.includes('empréstimo') || lowerText.includes('financiamento')) {
    tipo = 'Divida';
  } else if (lowerText.includes('investimento') || lowerText.includes('aporte') || lowerText.includes('poupança')) {
    tipo = 'Investimento';
  }

  const valuePatterns = [
    /r\$\s*([\d.,]+)/i,
    /(\d+[.,]\d{2})/,
    /valor\s*(?:de\s*)?([\d.,]+)/i,
    /([\d.,]+)\s*(?:reais|real)/i,
  ];

  for (const pattern of valuePatterns) {
    const match = text.match(pattern);
    if (match) {
      const numStr = match[1].replace(/\./g, '').replace(',', '.');
      valor = parseFloat(numStr);
      if (!isNaN(valor) && valor > 0) break;
    }
  }

  descricao = text
    .replace(/r\$\s*[\d.,]+/i, '')
    .replace(/[\d.,]+\s*(?:reais|real)/i, '')
    .replace(/valor\s*(?:de\s*)?[\d.,]+/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Auto-categorize based on keywords
  if (lowerText.includes('mercado') || lowerText.includes('supermercado') || lowerText.includes('pão')) categoria = 'Mercado';
  else if (lowerText.includes('uber') || lowerText.includes('99') || lowerText.includes('transporte')) categoria = 'Transporte';
  else if (lowerText.includes('ifood') || lowerText.includes('restaurante') || lowerText.includes('almoço')) categoria = 'Alimentação Fora';
  else if (lowerText.includes('farmácia') || lowerText.includes('remédio')) categoria = 'Farmácia';
  else if (lowerText.includes('luz') || lowerText.includes('energia')) categoria = 'Energia';
  else if (lowerText.includes('netflix') || lowerText.includes('spotify') || lowerText.includes('assinatura')) categoria = 'Assinaturas';

  return { tipo, descricao, valor, categoria };
}
