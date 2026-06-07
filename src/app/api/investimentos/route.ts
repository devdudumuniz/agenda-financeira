import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const investimentos = await db.goal.findMany({
      where: { type: { in: ['investment', 'retirement', 'emergency_reserve'] } },
      include: { contributions: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(investimentos);
  } catch (error) {
    console.error('Error fetching investimentos:', error);
    return NextResponse.json({ error: 'Erro ao buscar investimentos' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const investimento = await db.goal.create({
      data: {
        name: body.name || '',
        type: body.type || 'investment',
        targetAmount: parseFloat(String(body.targetAmount || 0)),
        currentAmount: parseFloat(String(body.currentAmount || 0)),
        monthlyTarget: parseFloat(String(body.monthlyTarget || 0)),
        deadline: body.deadline || null,
        priority: body.priority || 'medium',
        status: body.status || 'active',
        notes: body.notes || null,
      },
      include: { contributions: true },
    });
    return NextResponse.json(investimento, { status: 201 });
  } catch (error) {
    console.error('Error creating investimento:', error);
    return NextResponse.json({ error: 'Erro ao criar investimento' }, { status: 500 });
  }
}
