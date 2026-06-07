import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const subscriptions = await db.subscription.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json(subscriptions);
  } catch (error) {
    console.error('Error fetching subscriptions:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar assinaturas' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      name,
      amount,
      frequency,
      nextChargeDate,
      paymentMethod,
      categoryId,
      isEssential,
      status,
      notes,
    } = body;

    if (!name || amount === undefined) {
      return NextResponse.json(
        { error: 'Nome e valor são obrigatórios' },
        { status: 400 }
      );
    }

    const subscription = await db.subscription.create({
      data: {
        name,
        amount: parseFloat(String(amount)),
        frequency: frequency || 'monthly',
        nextChargeDate: nextChargeDate || null,
        paymentMethod: paymentMethod || 'credit',
        categoryId: categoryId || null,
        isEssential: isEssential ?? false,
        status: status || 'active',
        notes: notes || null,
      },
    });

    return NextResponse.json(subscription, { status: 201 });
  } catch (error) {
    console.error('Error creating subscription:', error);
    return NextResponse.json(
      { error: 'Erro ao criar assinatura' },
      { status: 500 }
    );
  }
}
