import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const accounts = await db.account.findMany({ orderBy: { name: 'asc' } });
    return NextResponse.json(accounts);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar contas' }, { status: 500 });
  }
}
