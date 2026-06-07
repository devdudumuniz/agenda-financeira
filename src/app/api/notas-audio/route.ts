import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const notas = await db.audioNote.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(notas);
  } catch (error) {
    console.error('Error fetching audio notes:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar notas de áudio' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { transcript, parsedIntent, confidence, status, linkedType, linkedId, audioBlob } = body;

    if (!transcript) {
      return NextResponse.json(
        { error: 'Transcrição é obrigatória' },
        { status: 400 }
      );
    }

    const nota = await db.audioNote.create({
      data: {
        transcript,
        parsedIntent: parsedIntent ? JSON.stringify(parsedIntent) : '{}',
        confidence: confidence ?? 0,
        status: status || 'recorded',
        linkedType: linkedType || null,
        linkedId: linkedId || null,
        audioBlob: audioBlob || null,
      },
    });

    return NextResponse.json(nota, { status: 201 });
  } catch (error) {
    console.error('Error creating audio note:', error);
    return NextResponse.json(
      { error: 'Erro ao criar nota de áudio' },
      { status: 500 }
    );
  }
}
