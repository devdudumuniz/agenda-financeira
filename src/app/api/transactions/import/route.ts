import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getTemperatureByValue } from '@/lib/financeiro';
import { tagsForWrite } from '@/lib/tags';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { transactions } = body;
    if (!Array.isArray(transactions)) {
      return NextResponse.json({ error: 'transactions array is required' }, { status: 400 });
    }
    const created: { id: string }[] = [];
    for (const t of transactions) {
      try {
        // Resolve categoryId by name
        let categoryId = t.categoryId;
        if (categoryId) {
          const isCuid = typeof categoryId === 'string' && /^[a-z]/.test(categoryId) && categoryId.length >= 20;
          if (!isCuid) {
            const category = await db.category.findFirst({ where: { name: categoryId } });
            categoryId = category?.id || null;
          }
        }

        const temperature = t.temperature || getTemperatureByValue(t.amount || 0);
        const transaction = await db.transaction.create({
          data: {
            type: t.type || 'expense',
            description: t.description || '',
            amount: parseFloat(String(t.amount || 0)),
            date: t.date || new Date().toISOString().split('T')[0],
            categoryId: categoryId,
            paymentMethod: t.paymentMethod || 'other',
            status: t.status || 'pending',
            source: t.source || 'import',
            temperature,
            tags: tagsForWrite(t.tags),
            isEssential: t.isEssential ?? false,
          }
        });
        created.push(transaction);
      } catch {
        // skip invalid rows
      }
    }
    return NextResponse.json({ imported: created.length }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao importar transações' }, { status: 500 });
  }
}
