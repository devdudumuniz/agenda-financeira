import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const despesa = await db.despesa.findUnique({ where: { id } });
    if (!despesa) return NextResponse.json({ error: 'Despesa não encontrada' }, { status: 404 });
    return NextResponse.json(despesa);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar despesa' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const despesa = await db.despesa.update({ where: { id }, data: body });
    return NextResponse.json(despesa);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao atualizar despesa' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.despesa.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao excluir despesa' }, { status: 500 });
  }
}
