import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await db.goal.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Meta não encontrada' },
        { status: 404 }
      );
    }

    const updateData: Record<string, unknown> = {};
    const allowedFields = [
      'name', 'type', 'targetAmount', 'currentAmount',
      'monthlyTarget', 'deadline', 'priority', 'status', 'notes',
    ];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        if (['targetAmount', 'currentAmount', 'monthlyTarget'].includes(field)) {
          updateData[field] = parseFloat(String(body[field]));
        } else {
          updateData[field] = body[field];
        }
      }
    }

    const goal = await db.goal.update({
      where: { id },
      data: updateData,
      include: { contributions: true },
    });

    return NextResponse.json(goal);
  } catch (error) {
    console.error('Error updating goal:', error);
    return NextResponse.json(
      { error: 'Erro ao atualizar meta' },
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

    const existing = await db.goal.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Meta não encontrada' },
        { status: 404 }
      );
    }

    await db.goal.delete({ where: { id } });

    return NextResponse.json({ message: 'Meta deletada com sucesso' });
  } catch (error) {
    console.error('Error deleting goal:', error);
    return NextResponse.json(
      { error: 'Erro ao deletar meta' },
      { status: 500 }
    );
  }
}
