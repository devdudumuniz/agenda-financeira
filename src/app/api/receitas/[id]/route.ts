import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const receita = await db.transaction.findUnique({ where: { id }, include: { category: true } });
    if (!receita) return NextResponse.json({ error: 'Receita não encontrada' }, { status: 404 });
    return NextResponse.json(receita);
  } catch (error) {
    console.error('Error fetching receita:', error);
    return NextResponse.json({ error: 'Erro ao buscar receita' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const receita = await db.transaction.update({ where: { id }, data: body, include: { category: true } });
    return NextResponse.json(receita);
  } catch (error) {
    console.error('Error updating receita:', error);
    return NextResponse.json({ error: 'Erro ao atualizar receita' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.transaction.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting receita:', error);
    return NextResponse.json({ error: 'Erro ao excluir receita' }, { status: 500 });
  }
}
