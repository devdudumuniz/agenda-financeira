import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await db.budget.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Orçamento não encontrado' },
        { status: 404 }
      );
    }

    const updateData: Record<string, unknown> = {};
    if (body.month !== undefined) updateData.month = parseInt(String(body.month));
    if (body.year !== undefined) updateData.year = parseInt(String(body.year));
    if (body.categoryId !== undefined) updateData.categoryId = body.categoryId;
    if (body.plannedAmount !== undefined) updateData.plannedAmount = parseFloat(String(body.plannedAmount));

    const budget = await db.budget.update({
      where: { id },
      data: updateData,
      include: { category: true },
    });

    return NextResponse.json(budget);
  } catch (error) {
    console.error('Error updating budget:', error);
    return NextResponse.json(
      { error: 'Erro ao atualizar orçamento' },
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

    const existing = await db.budget.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Orçamento não encontrado' },
        { status: 404 }
      );
    }

    await db.budget.delete({ where: { id } });

    return NextResponse.json({ message: 'Orçamento deletado com sucesso' });
  } catch (error) {
    console.error('Error deleting budget:', error);
    return NextResponse.json(
      { error: 'Erro ao deletar orçamento' },
      { status: 500 }
    );
  }
}
