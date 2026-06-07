import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const dividas = await db.debt.findMany({
      include: { payments: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(dividas);
  } catch (error) {
    console.error('Error fetching debts:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar dívidas' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      creditor,
      description,
      originalAmount,
      currentBalance,
      installmentCount,
      installmentAmount,
      minimumPayment,
      monthlyInterestRate,
      annualInterestRate,
      dueDay,
      nextDueDate,
      status,
      priority,
      negotiable,
      debtType,
      notes,
    } = body;

    if (!creditor || !description) {
      return NextResponse.json(
        { error: 'Credor e descrição são obrigatórios' },
        { status: 400 }
      );
    }

    const debt = await db.debt.create({
      data: {
        creditor,
        description,
        originalAmount: originalAmount ? parseFloat(String(originalAmount)) : 0,
        currentBalance: currentBalance ? parseFloat(String(currentBalance)) : parseFloat(String(originalAmount)) || 0,
        installmentCount: installmentCount ?? 1,
        installmentAmount: installmentAmount ? parseFloat(String(installmentAmount)) : 0,
        minimumPayment: minimumPayment ? parseFloat(String(minimumPayment)) : 0,
        monthlyInterestRate: monthlyInterestRate ? parseFloat(String(monthlyInterestRate)) : 0,
        annualInterestRate: annualInterestRate ? parseFloat(String(annualInterestRate)) : 0,
        dueDay: dueDay ?? 1,
        nextDueDate: nextDueDate || null,
        status: status || 'active',
        priority: priority || 'medium',
        negotiable: negotiable ?? true,
        debtType: debtType || 'other',
        notes: notes || null,
      },
      include: { payments: true },
    });

    return NextResponse.json(debt, { status: 201 });
  } catch (error) {
    console.error('Error creating debt:', error);
    return NextResponse.json(
      { error: 'Erro ao criar dívida' },
      { status: 500 }
    );
  }
}
