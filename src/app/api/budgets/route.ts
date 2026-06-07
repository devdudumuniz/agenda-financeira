import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const month = searchParams.get('month');
    const year = searchParams.get('year');

    const where: Prisma.BudgetWhereInput = {};

    if (month) where.month = parseInt(month);
    if (year) where.year = parseInt(year);

    const budgets = await db.budget.findMany({
      where,
      include: { category: true },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
    });

    return NextResponse.json(budgets);
  } catch (error) {
    console.error('Error fetching budgets:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar orçamentos' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { month, year, categoryId, plannedAmount } = body;

    if (!month || !year || !categoryId || plannedAmount === undefined) {
      return NextResponse.json(
        { error: 'Mês, ano, categoria e valor planejado são obrigatórios' },
        { status: 400 }
      );
    }

    // Resolve categoryId: if it's a name string (not a cuid), look up or create the category
    let resolvedCategoryId = categoryId;
    const isCuid = typeof categoryId === 'string' && /^[a-z]/.test(categoryId) && categoryId.length >= 20;
    if (!isCuid) {
      // categoryId is actually a category name
      const categoryName = String(categoryId);
      let category = await db.category.findFirst({ where: { name: categoryName } });
      if (!category) {
        // Try case-insensitive search (PostgreSQL only; SQLite doesn't support mode)
        // For SQLite, we rely on the exact match above
        category = await db.category.findFirst({
          where: { name: { equals: categoryName } },
        });
      }
      if (!category) {
        // Create the category
        category = await db.category.create({
          data: {
            name: categoryName,
            type: 'expense',
            icon: '📦',
            color: '#9ca3af',
            isEssential: false,
            isSystem: false,
          },
        });
      }
      resolvedCategoryId = category.id;
    }

    const budget = await db.budget.create({
      data: {
        month: parseInt(String(month)),
        year: parseInt(String(year)),
        categoryId: resolvedCategoryId,
        plannedAmount: parseFloat(String(plannedAmount)),
      },
      include: { category: true },
    });

    return NextResponse.json(budget, { status: 201 });
  } catch (error) {
    console.error('Error creating budget:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Já existe um orçamento para esta categoria neste mês/ano' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Erro ao criar orçamento' },
      { status: 500 }
    );
  }
}
