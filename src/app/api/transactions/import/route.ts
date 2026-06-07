import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { transactions } = body;
    if (!Array.isArray(transactions)) {
      return NextResponse.json({ error: 'transactions array is required' }, { status: 400 });
    }
    const created = [];
    for (const t of transactions) {
      try {
        const transaction = await db.transaction.create({ data: t as Record<string, unknown> });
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
