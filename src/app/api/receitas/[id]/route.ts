import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { parseTags, tagsForWrite } from '@/lib/tags';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const receita = await db.transaction.findUnique({ where: { id }, include: { category: true } });
    if (!receita) return NextResponse.json({ error: 'Receita não encontrada' }, { status: 404 });
    if (receita.type !== 'income') return NextResponse.json({ error: 'Transação não é uma receita' }, { status: 400 });
    // Parse tags for client consumption
    const result = { ...receita, tags: parseTags(receita.tags) };
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching receita:', error);
    return NextResponse.json({ error: 'Erro ao buscar receita' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Verify the transaction exists and is of type 'income'
    const existing = await db.transaction.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Receita não encontrada' }, { status: 404 });
    if (existing.type !== 'income') return NextResponse.json({ error: 'Transação não é uma receita' }, { status: 400 });

    // Allowed fields whitelist to prevent mass assignment
    const updateData: Record<string, unknown> = {};
    const allowedFields = [
      'description', 'amount', 'date', 'dueDate', 'paidAt',
      'paymentMethod', 'status', 'source', 'temperature', 'notes',
      'isEssential', 'isRecurring',
    ];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        if (field === 'amount') {
          updateData[field] = parseFloat(String(body[field]));
        } else if (field === 'isEssential' || field === 'isRecurring') {
          updateData[field] = body[field] ?? false;
        } else {
          updateData[field] = body[field];
        }
      }
    }

    // Handle tags separately for SQLite/PostgreSQL compatibility
    if (body.tags !== undefined) {
      updateData.tags = tagsForWrite(body.tags);
    }

    // Handle category relation
    if (body.categoryId !== undefined) {
      if (body.categoryId) {
        const isCuid = typeof body.categoryId === 'string' && /^[a-z]/.test(body.categoryId) && body.categoryId.length >= 20;
        if (isCuid) {
          (updateData as Record<string, unknown>).categoryId = body.categoryId;
        } else {
          const category = await db.category.findFirst({ where: { name: body.categoryId } });
          (updateData as Record<string, unknown>).categoryId = category?.id || null;
        }
      } else {
        (updateData as Record<string, unknown>).categoryId = null;
      }
    }

    const receita = await db.transaction.update({
      where: { id },
      data: updateData,
      include: { category: true },
    });

    // Parse tags for client consumption
    const result = { ...receita, tags: parseTags(receita.tags) };
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error updating receita:', error);
    return NextResponse.json({ error: 'Erro ao atualizar receita' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    // Verify the transaction exists and is of type 'income'
    const existing = await db.transaction.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Receita não encontrada' }, { status: 404 });
    if (existing.type !== 'income') return NextResponse.json({ error: 'Transação não é uma receita' }, { status: 400 });

    await db.transaction.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting receita:', error);
    return NextResponse.json({ error: 'Erro ao excluir receita' }, { status: 500 });
  }
}
