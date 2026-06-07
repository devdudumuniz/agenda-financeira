import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await db.debt.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Dívida não encontrada' },
        { status: 404 }
      );
    }

    const updateData: Record<string, unknown> = {};
    const allowedFields = [
      'creditor', 'description', 'originalAmount', 'currentBalance',
      'installmentCount', 'installmentAmount', 'minimumPayment',
      'monthlyInterestRate', 'annualInterestRate', 'dueDay',
      'nextDueDate', 'status', 'priority', 'negotiable', 'debtType', 'notes',
    ];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        if (['originalAmount', 'currentBalance', 'installmentAmount', 'minimumPayment', 'monthlyInterestRate', 'annualInterestRate'].includes(field)) {
          updateData[field] = body[field] !== null ? parseFloat(String(body[field])) : 0;
        } else if (field === 'installmentCount' || field === 'dueDay') {
          updateData[field] = parseInt(String(body[field]));
        } else if (field === 'negotiable') {
          updateData[field] = body[field] ?? false;
        } else {
          updateData[field] = body[field];
        }
      }
    }

    const debt = await db.debt.update({
      where: { id },
      data: updateData,
      include: { payments: true },
    });

    return NextResponse.json(debt);
  } catch (error) {
    console.error('Error updating debt:', error);
    return NextResponse.json(
      { error: 'Erro ao atualizar dívida' },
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

    const existing = await db.debt.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Dívida não encontrada' },
        { status: 404 }
      );
    }

    await db.debt.delete({ where: { id } });

    return NextResponse.json({ message: 'Dívida deletada com sucesso' });
  } catch (error) {
    console.error('Error deleting debt:', error);
    return NextResponse.json(
      { error: 'Erro ao deletar dívida' },
      { status: 500 }
    );
  }
}
