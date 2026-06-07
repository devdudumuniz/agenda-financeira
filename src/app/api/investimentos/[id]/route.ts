import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const investimento = await db.goal.findUnique({ where: { id }, include: { contributions: true } });
    if (!investimento) return NextResponse.json({ error: 'Investimento não encontrado' }, { status: 404 });
    return NextResponse.json(investimento);
  } catch (error) {
    console.error('Error fetching investimento:', error);
    return NextResponse.json({ error: 'Erro ao buscar investimento' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const investimento = await db.goal.update({ where: { id }, data: body, include: { contributions: true } });
    return NextResponse.json(investimento);
  } catch (error) {
    console.error('Error updating investimento:', error);
    return NextResponse.json({ error: 'Erro ao atualizar investimento' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.goal.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting investimento:', error);
    return NextResponse.json({ error: 'Erro ao excluir investimento' }, { status: 500 });
  }
}
