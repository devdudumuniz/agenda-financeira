import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Create the contribution
    const aporte = await db.goalContribution.create({
      data: {
        goalId: id,
        amount: parseFloat(String(body.amount || 0)),
        date: body.date || new Date().toISOString().split('T')[0],
        notes: body.notes || null,
      },
    });

    // Update the goal's currentAmount
    const goal = await db.goal.findUnique({ where: { id }, include: { contributions: true } });
    if (goal) {
      const totalContributions = goal.contributions.reduce((sum, c) => sum + c.amount, 0);
      await db.goal.update({
        where: { id },
        data: { currentAmount: totalContributions },
      });
    }

    return NextResponse.json(aporte, { status: 201 });
  } catch (error) {
    console.error('Error adding aporte:', error);
    return NextResponse.json({ error: 'Erro ao adicionar aporte' }, { status: 500 });
  }
}
