import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getTemperatureByValue } from '@/lib/financeiro';
import { parseTags, tagsForWrite } from '@/lib/tags';
import { Prisma } from '@prisma/client';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const month = searchParams.get('month');
    const year = searchParams.get('year');
    const type = searchParams.get('type');
    const status = searchParams.get('status');

    const where: Prisma.TransactionWhereInput = {};
    if (month && year) {
      const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
      const m = parseInt(month);
      const y = parseInt(year);
      const endDate = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
      where.date = { gte: startDate, lt: endDate };
    }
    if (type) where.type = type;
    if (status) where.status = status;

    const transactions = await db.transaction.findMany({
      where,
      include: { category: true },
      orderBy: { date: 'desc' },
    });
    // Parse tags for client consumption
    const result = transactions.map(t => ({ ...t, tags: parseTags(t.tags) }));
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json({ error: 'Erro ao buscar transações' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Resolve categoryId by name if needed
    let categoryId = body.categoryId;
    if (categoryId) {
      // Check if it's a cuid (starts with a letter and is long enough)
      const isCuid = typeof categoryId === 'string' && /^[a-z]/.test(categoryId) && categoryId.length >= 20;
      if (!isCuid) {
        // It's a category name, find the actual ID
        const category = await db.category.findFirst({ 
          where: { name: categoryId } 
        });
        categoryId = category?.id || null;
      }
    } else {
      categoryId = null;
    }

    // Calculate temperature if not provided
    const temperature = body.temperature || getTemperatureByValue(body.amount || 0);

    const transaction = await db.transaction.create({ 
      data: {
        type: body.type || 'expense',
        description: body.description || '',
        amount: parseFloat(String(body.amount || 0)),
        date: body.date || new Date().toISOString().split('T')[0],
        dueDate: body.dueDate || null,
        paidAt: body.paidAt || (body.status === 'paid' ? (body.date || new Date().toISOString().split('T')[0]) : null),
        categoryId: categoryId,
        accountId: body.accountId || null,
        paymentMethod: body.paymentMethod || 'other',
        status: body.status || 'pending',
        source: body.source || 'manual',
        temperature: temperature,
        notes: body.notes || null,
        tags: tagsForWrite(body.tags),
        isEssential: body.isEssential ?? false,
        isRecurring: body.isRecurring ?? false,
        debtPaymentId: body.debtPaymentId || null,
      },
      include: { category: true }
    });
    // Parse tags for client consumption
    const result = { ...transaction, tags: parseTags(transaction.tags) };
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Error creating transaction:', error);
    return NextResponse.json({ error: 'Erro ao criar transação' }, { status: 500 });
  }
}
