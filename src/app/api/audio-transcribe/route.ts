import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { audio } = body;

    if (!audio) {
      return NextResponse.json(
        { error: 'Audio data is required' },
        { status: 400 }
      );
    }

    // Use z-ai-web-dev-sdk for transcription (server-side only)
    const ZAI = (await import('z-ai-web-dev-sdk')).default;
    const zai = await ZAI.create();

    // Transcribe audio using ASR
    const asrResult = await zai.audio.asr.create({
      file_base64: audio,
    });

    const transcript = asrResult.text || '';

    // Parse financial data from transcription using LLM
    let parsedData: {
      tipo: string;
      descricao: string;
      valor: number;
      categoria?: string;
    };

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
      // Try to parse JSON from the response
      const jsonMatch = llmResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedData = JSON.parse(jsonMatch[0]);
      } else {
        parsedData = parseFinancialText(transcript);
      }
    } catch (llmError) {
      console.error('LLM parsing error, falling back to regex:', llmError);
      parsedData = parseFinancialText(transcript);
    }

    // Build the parsedIntent JSON with new field structure
    const parsedIntent = {
      tipo: parsedData.tipo || 'Despesa',
      descricao: parsedData.descricao || transcript,
      valor: parsedData.valor || 0,
      categoria: parsedData.categoria || 'Outros',
      isEssential: parsedData.isEssential ?? false,
    };

    // Determine confidence based on parsed data quality
    let confidence = 0.3;
    if (parsedData.valor && parsedData.valor > 0) confidence += 0.3;
    if (parsedData.descricao && parsedData.descricao !== transcript) confidence += 0.2;
    if (parsedData.categoria && parsedData.categoria !== 'Outros') confidence += 0.2;

    // Create an AudioNote record with the new field names
    const audioNote = await db.audioNote.create({
      data: {
        transcript,
        parsedIntent: JSON.stringify(parsedIntent),
        confidence,
        status: 'parsed',
        audioBlob: audio,
      },
    });

    return NextResponse.json({
      id: audioNote.id,
      transcript,
      parsedIntent,
      confidence,
      status: audioNote.status,
    });
  } catch (error) {
    console.error('Audio transcription error:', error);
    return NextResponse.json(
      {
        transcript: 'Erro na transcrição. Tente novamente.',
        parsedIntent: { tipo: 'Despesa', descricao: '', valor: 0, categoria: 'Outros' },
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
  if (
    lowerText.includes('receita') ||
    lowerText.includes('salário') ||
    lowerText.includes('renda') ||
    lowerText.includes('ganhei') ||
    lowerText.includes('recebi')
  ) {
    tipo = 'Receita';
  } else if (
    lowerText.includes('dívida') ||
    lowerText.includes('empréstimo') ||
    lowerText.includes('financiamento')
  ) {
    tipo = 'Divida';
  } else if (
    lowerText.includes('investimento') ||
    lowerText.includes('aporte') ||
    lowerText.includes('poupança')
  ) {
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

  return { tipo, descricao, valor, categoria };
}
