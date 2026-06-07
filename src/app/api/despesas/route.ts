import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const despesas = await db.despesa.findMany({ orderBy: [{ ano: 'desc' }, { mes: 'desc' }] });
    return NextResponse.json(despesas);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar despesas' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const despesa = await db.despesa.create({ data: body });
    return NextResponse.json(despesa, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao criar despesa' }, { status: 500 });
  }
}
