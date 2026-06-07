import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { parseTags, tagsForWrite } from '@/lib/tags';
import { Prisma } from '@prisma/client';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    // Build update data with proper types
    const data: Prisma.TransactionUpdateInput = {};
    
    if (body.type !== undefined) data.type = body.type;
    if (body.description !== undefined) data.description = body.description;
    if (body.amount !== undefined) data.amount = parseFloat(String(body.amount));
    if (body.date !== undefined) data.date = body.date;
    if (body.dueDate !== undefined) data.dueDate = body.dueDate || null;
    if (body.paidAt !== undefined) data.paidAt = body.paidAt || null;
    if (body.paymentMethod !== undefined) data.paymentMethod = body.paymentMethod;
    if (body.status !== undefined) data.status = body.status;
    if (body.source !== undefined) data.source = body.source;
    if (body.temperature !== undefined) data.temperature = body.temperature;
    if (body.notes !== undefined) data.notes = body.notes || null;
    if (body.tags !== undefined) data.tags = tagsForWrite(body.tags);
    if (body.isEssential !== undefined) data.isEssential = body.isEssential ?? false;
    if (body.isRecurring !== undefined) data.isRecurring = body.isRecurring ?? false;
    
    // Handle category relation
    if (body.categoryId !== undefined) {
      if (body.categoryId) {
        const isCuid = typeof body.categoryId === 'string' && /^[a-z]/.test(body.categoryId) && body.categoryId.length >= 20;
        if (isCuid) {
          data.category = { connect: { id: body.categoryId } };
        } else {
          const category = await db.category.findFirst({ where: { name: body.categoryId } });
          if (category) {
            data.category = { connect: { id: category.id } };
          } else {
            data.category = { disconnect: true };
          }
        }
      } else {
        data.category = { disconnect: true };
      }
    }
    
    // Handle account relation
    if (body.accountId !== undefined) {
      data.account = body.accountId ? { connect: { id: body.accountId } } : { disconnect: true };
    }
    
    // Handle debt relation
    if (body.debtPaymentId !== undefined) {
      data.debt = body.debtPaymentId ? { connect: { id: body.debtPaymentId } } : { disconnect: true };
    }

    const transaction = await db.transaction.update({
      where: { id },
      data,
      include: { category: true },
    });
    // Parse tags for client consumption
    const result = { ...transaction, tags: parseTags(transaction.tags) };
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error updating transaction:', error);
    return NextResponse.json({ error: 'Erro ao atualizar transação' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.transaction.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting transaction:', error);
    return NextResponse.json({ error: 'Erro ao excluir transação' }, { status: 500 });
  }
}
