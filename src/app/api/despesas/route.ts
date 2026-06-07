import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getTemperatureByValue } from '@/lib/financeiro';
import { parseTags, tagsForWrite } from '@/lib/tags';

export async function GET() {
  try {
    const despesas = await db.transaction.findMany({
      where: { type: 'expense' },
      include: { category: true },
      orderBy: { date: 'desc' },
    });
    // Parse tags for client consumption
    const result = despesas.map(d => ({ ...d, tags: parseTags(d.tags) }));
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching despesas:', error);
    return NextResponse.json({ error: 'Erro ao buscar despesas' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Resolve categoryId by name if needed (same logic as transactions/route.ts)
    let categoryId = body.categoryId;
    if (categoryId) {
      const isCuid = typeof categoryId === 'string' && /^[a-z]/.test(categoryId) && categoryId.length >= 20;
      if (!isCuid) {
        const category = await db.category.findFirst({ where: { name: categoryId } });
        categoryId = category?.id || null;
      }
    } else {
      categoryId = null;
    }

    // Calculate temperature if not provided
    const temperature = body.temperature || getTemperatureByValue(body.amount || 0);

    const despesa = await db.transaction.create({
      data: {
        type: 'expense',
        description: body.description || '',
        amount: parseFloat(String(body.amount || 0)),
        date: body.date || new Date().toISOString().split('T')[0],
        dueDate: body.dueDate || null,
        categoryId: categoryId,
        paymentMethod: body.paymentMethod || 'other',
        status: body.status || 'pending',
        source: body.source || 'manual',
        temperature: temperature,
        notes: body.notes || null,
        tags: tagsForWrite(body.tags),
        isEssential: body.isEssential ?? false,
        isRecurring: body.isRecurring ?? false,
      },
      include: { category: true },
    });

    // Parse tags for client consumption
    const result = { ...despesa, tags: parseTags(despesa.tags) };
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Error creating despesa:', error);
    return NextResponse.json({ error: 'Erro ao criar despesa' }, { status: 500 });
  }
}
