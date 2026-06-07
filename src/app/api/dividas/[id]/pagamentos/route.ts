import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { tagsForWrite } from '@/lib/tags';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const debt = await db.debt.findUnique({ where: { id } });
    if (!debt) {
      return NextResponse.json(
        { error: 'Dívida não encontrada' },
        { status: 404 }
      );
    }

    const payments = await db.debtPayment.findMany({
      where: { debtId: id },
      orderBy: { date: 'desc' },
    });

    return NextResponse.json(payments);
  } catch (error) {
    console.error('Error fetching debt payments:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar pagamentos da dívida' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { amount, date, status, notes } = body;

    if (!amount || !date) {
      return NextResponse.json(
        { error: 'Valor e data são obrigatórios' },
        { status: 400 }
      );
    }

    const debt = await db.debt.findUnique({ where: { id } });
    if (!debt) {
      return NextResponse.json(
        { error: 'Dívida não encontrada' },
        { status: 404 }
      );
    }

    const paymentAmount = parseFloat(String(amount));

    // Wrap all writes in a transaction for atomicity
    const payment = await db.$transaction(async (tx) => {
      // Create the payment
      const p = await tx.debtPayment.create({
        data: {
          debtId: id,
          amount: paymentAmount,
          date,
          status: status ?? 'paid',
          notes: notes || null,
        },
      });

      // Update debt's current balance
      const newBalance = Math.max(0, debt.currentBalance - paymentAmount);
      await tx.debt.update({
        where: { id },
        data: {
          currentBalance: newBalance,
          status: newBalance === 0 ? 'paid' : debt.status,
        },
      });

      // Also create a transaction record for this debt payment
      await tx.transaction.create({
        data: {
          type: 'debt_payment',
          description: `Pagamento dívida: ${debt.creditor} - ${debt.description}`,
          amount: paymentAmount,
          date,
          status: 'paid',
          paymentMethod: 'other',
          source: 'manual',
          debtPaymentId: id,
          tags: tagsForWrite([]),
          isEssential: false,
          isRecurring: false,
          notes: notes || null,
        },
      });

      return p;
    });

    return NextResponse.json(payment, { status: 201 });
  } catch (error) {
    console.error('Error creating debt payment:', error);
    return NextResponse.json(
      { error: 'Erro ao registrar pagamento' },
      { status: 500 }
    );
  }
}
