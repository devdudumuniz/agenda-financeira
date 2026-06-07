import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const goals = await db.goal.findMany({
      include: { contributions: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(goals);
  } catch (error) {
    console.error('Error fetching goals:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar metas' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      name,
      type,
      targetAmount,
      currentAmount,
      monthlyTarget,
      deadline,
      priority,
      status,
      notes,
    } = body;

    if (!name || targetAmount === undefined) {
      return NextResponse.json(
        { error: 'Nome e valor alvo são obrigatórios' },
        { status: 400 }
      );
    }

    const goal = await db.goal.create({
      data: {
        name,
        type: type || 'custom',
        targetAmount: parseFloat(String(targetAmount)),
        currentAmount: currentAmount ? parseFloat(String(currentAmount)) : 0,
        monthlyTarget: monthlyTarget ? parseFloat(String(monthlyTarget)) : 0,
        deadline: deadline || null,
        priority: priority || 'medium',
        status: status || 'active',
        notes: notes || null,
      },
      include: { contributions: true },
    });

    return NextResponse.json(goal, { status: 201 });
  } catch (error) {
    console.error('Error creating goal:', error);
    return NextResponse.json(
      { error: 'Erro ao criar meta' },
      { status: 500 }
    );
  }
}
