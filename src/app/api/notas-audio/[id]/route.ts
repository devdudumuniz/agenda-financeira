import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await db.audioNote.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Nota de áudio não encontrada' },
        { status: 404 }
      );
    }

    const updateData: Record<string, unknown> = {};
    const allowedFields = [
      'transcript', 'parsedIntent', 'confidence',
      'status', 'linkedType', 'linkedId', 'audioBlob',
    ];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        if (field === 'parsedIntent') {
          updateData[field] = JSON.stringify(body[field]);
        } else if (field === 'confidence') {
          updateData[field] = parseFloat(String(body[field]));
        } else if (field === 'linkedId' || field === 'linkedType') {
          updateData[field] = body[field] || null;
        } else {
          updateData[field] = body[field];
        }
      }
    }

    const nota = await db.audioNote.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(nota);
  } catch (error) {
    console.error('Error updating audio note:', error);
    return NextResponse.json(
      { error: 'Erro ao atualizar nota de áudio' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await db.audioNote.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Nota de áudio não encontrada' },
        { status: 404 }
      );
    }

    await db.audioNote.delete({ where: { id } });

    return NextResponse.json({ message: 'Nota de áudio deletada com sucesso' });
  } catch (error) {
    console.error('Error deleting audio note:', error);
    return NextResponse.json(
      { error: 'Erro ao deletar nota de áudio' },
      { status: 500 }
    );
  }
}
