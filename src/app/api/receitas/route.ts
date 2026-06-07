import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const receitas = await db.receita.findMany({ orderBy: [{ ano: 'desc' }, { mes: 'desc' }] });
    return NextResponse.json(receitas);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar receitas' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const receita = await db.receita.create({ data: body });
    return NextResponse.json(receita, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao criar receita' }, { status: 500 });
  }
}
