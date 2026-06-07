import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { amount, date, notes } = body;

    if (!amount || !date) {
      return NextResponse.json(
        { error: 'Valor e data são obrigatórios' },
        { status: 400 }
      );
    }

    const goal = await db.goal.findUnique({ where: { id } });
    if (!goal) {
      return NextResponse.json(
        { error: 'Meta não encontrada' },
        { status: 404 }
      );
    }

    const contributionAmount = parseFloat(String(amount));

    const contribution = await db.goalContribution.create({
      data: {
        goalId: id,
        amount: contributionAmount,
        date,
        notes: notes || null,
      },
    });

    // Update goal's current amount
    const newAmount = goal.currentAmount + contributionAmount;
    await db.goal.update({
      where: { id },
      data: {
        currentAmount: newAmount,
        status: newAmount >= goal.targetAmount ? 'completed' : goal.status,
      },
    });

    // Also create a transaction record for this contribution
    await db.transaction.create({
      data: {
        type: 'investment',
        description: `Aporte meta: ${goal.name}`,
        amount: contributionAmount,
        date,
        status: 'paid',
        paymentMethod: 'other',
        source: 'manual',
        notes: notes || null,
      },
    });

    return NextResponse.json(contribution, { status: 201 });
  } catch (error) {
    console.error('Error creating goal contribution:', error);
    return NextResponse.json(
      { error: 'Erro ao registrar aporte' },
      { status: 500 }
    );
  }
}
