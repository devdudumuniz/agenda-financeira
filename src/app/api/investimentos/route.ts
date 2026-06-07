import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const investimentos = await db.investimento.findMany({
      include: { aportes: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(investimentos);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar investimentos' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const investimento = await db.investimento.create({ data: body });
    return NextResponse.json(investimento, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao criar investimento' }, { status: 500 });
  }
}
