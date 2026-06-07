import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const receita = await db.receita.findUnique({ where: { id } });
    if (!receita) return NextResponse.json({ error: 'Receita não encontrada' }, { status: 404 });
    return NextResponse.json(receita);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar receita' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const receita = await db.receita.update({ where: { id }, data: body });
    return NextResponse.json(receita);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao atualizar receita' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.receita.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao excluir receita' }, { status: 500 });
  }
}
