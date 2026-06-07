import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const despesas = await db.transaction.findMany({
      where: { type: 'expense' },
      include: { category: true },
      orderBy: { date: 'desc' },
    });
    return NextResponse.json(despesas);
  } catch (error) {
    console.error('Error fetching despesas:', error);
    return NextResponse.json({ error: 'Erro ao buscar despesas' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const despesa = await db.transaction.create({
      data: {
        type: 'expense',
        description: body.description || '',
        amount: parseFloat(String(body.amount || 0)),
        date: body.date || new Date().toISOString().split('T')[0],
        dueDate: body.dueDate || null,
        categoryId: body.categoryId || null,
        paymentMethod: body.paymentMethod || 'other',
        status: body.status || 'pending',
        source: body.source || 'manual',
        temperature: body.temperature || 'cool',
        notes: body.notes || null,
        tags: body.tags || [],
        isEssential: body.isEssential || false,
      },
      include: { category: true },
    });
    return NextResponse.json(despesa, { status: 201 });
  } catch (error) {
    console.error('Error creating despesa:', error);
    return NextResponse.json({ error: 'Erro ao criar despesa' }, { status: 500 });
  }
}
