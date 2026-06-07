import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { tagsForWrite } from '@/lib/tags';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();

    if (!body.amount || !body.date) {
      return NextResponse.json(
        { error: 'Valor e data são obrigatórios' },
        { status: 400 }
      );
    }

    // Verify the goal exists (consistent with goals/[id]/contributions)
    const goal = await db.goal.findUnique({ where: { id } });
    if (!goal) {
      return NextResponse.json(
        { error: 'Investimento não encontrado' },
        { status: 404 }
      );
    }

    const contributionAmount = parseFloat(String(body.amount || 0));

    // Wrap all writes in a transaction for atomicity
    const aporte = await db.$transaction(async (tx) => {
      const a = await tx.goalContribution.create({
        data: {
          goalId: id,
          amount: contributionAmount,
          date: body.date || new Date().toISOString().split('T')[0],
          notes: body.notes || null,
        },
      });

      // Update the goal's currentAmount
      const newAmount = goal.currentAmount + contributionAmount;
      await tx.goal.update({
        where: { id },
        data: {
          currentAmount: newAmount,
          status: newAmount >= goal.targetAmount ? 'completed' : goal.status,
        },
      });

      // Create a transaction record for this aporte
      await tx.transaction.create({
        data: {
          type: 'investment',
          description: `Aporte investimento: ${goal.name}`,
          amount: contributionAmount,
          date: body.date || new Date().toISOString().split('T')[0],
          status: 'paid',
          paymentMethod: 'other',
          source: 'manual',
          tags: tagsForWrite([]),
          isEssential: false,
          isRecurring: false,
          notes: body.notes || null,
        },
      });

      return a;
    });

    return NextResponse.json(aporte, { status: 201 });
  } catch (error) {
    console.error('Error adding aporte:', error);
    return NextResponse.json({ error: 'Erro ao adicionar aporte' }, { status: 500 });
  }
}
