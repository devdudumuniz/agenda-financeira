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

    // Verify the goal exists
    const existing = await db.goal.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Investimento não encontrado' }, { status: 404 });

    // Allowed fields whitelist to prevent mass assignment
    const updateData: Record<string, unknown> = {};
    const allowedFields = [
      'name', 'type', 'targetAmount', 'currentAmount', 'monthlyTarget',
      'deadline', 'priority', 'status', 'notes',
    ];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        if (['targetAmount', 'currentAmount', 'monthlyTarget'].includes(field)) {
          updateData[field] = body[field] !== null ? parseFloat(String(body[field])) : 0;
        } else {
          updateData[field] = body[field];
        }
      }
    }

    const investimento = await db.goal.update({
      where: { id },
      data: updateData,
      include: { contributions: true },
    });

    return NextResponse.json(investimento);
  } catch (error) {
    console.error('Error updating investimento:', error);
    return NextResponse.json({ error: 'Erro ao atualizar investimento' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    // Verify the goal exists
    const existing = await db.goal.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Investimento não encontrado' }, { status: 404 });

    await db.goal.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting investimento:', error);
    return NextResponse.json({ error: 'Erro ao excluir investimento' }, { status: 500 });
  }
}
