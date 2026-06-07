import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { tagsForWrite } from '@/lib/tags';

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

    // Wrap all writes in a transaction for atomicity
    const contribution = await db.$transaction(async (tx) => {
      const c = await tx.goalContribution.create({
        data: {
          goalId: id,
          amount: contributionAmount,
          date,
          notes: notes || null,
        },
      });

      // Update goal's current amount
      const newAmount = goal.currentAmount + contributionAmount;
      await tx.goal.update({
        where: { id },
        data: {
          currentAmount: newAmount,
          status: newAmount >= goal.targetAmount ? 'completed' : goal.status,
        },
      });

      // Also create a transaction record for this contribution
      await tx.transaction.create({
        data: {
          type: 'investment',
          description: `Aporte meta: ${goal.name}`,
          amount: contributionAmount,
          date,
          status: 'paid',
          paymentMethod: 'other',
          source: 'manual',
          tags: tagsForWrite([]),
          isEssential: false,
          isRecurring: false,
          notes: notes || null,
        },
      });

      return c;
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
