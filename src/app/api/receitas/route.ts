import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getTemperatureByValue } from '@/lib/financeiro';
import { parseTags, tagsForWrite } from '@/lib/tags';

export async function GET() {
  try {
    const receitas = await db.transaction.findMany({
      where: { type: 'income' },
      include: { category: true },
      orderBy: { date: 'desc' },
    });
    // Parse tags for client consumption
    const result = receitas.map(r => ({ ...r, tags: parseTags(r.tags) }));
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching receitas:', error);
    return NextResponse.json({ error: 'Erro ao buscar receitas' }, { status: 500 });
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

    const receita = await db.transaction.create({
      data: {
        type: 'income',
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
    const result = { ...receita, tags: parseTags(receita.tags) };
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Error creating receita:', error);
    return NextResponse.json({ error: 'Erro ao criar receita' }, { status: 500 });
  }
}
