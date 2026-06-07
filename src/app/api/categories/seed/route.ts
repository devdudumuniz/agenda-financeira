import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '@/lib/financeiro';

export async function POST() {
  try {
    const existing = await db.category.count();
    if (existing > 0) {
      return NextResponse.json({ message: 'Categorias já existem', count: existing });
    }

    const categories = [
      ...INCOME_CATEGORIES.map(c => ({ name: c.name, type: 'income', icon: c.icon, color: c.color, isEssential: false, isSystem: true })),
      ...EXPENSE_CATEGORIES.map(c => ({ name: c.name, type: 'expense', icon: c.icon, color: c.color, isEssential: c.isEssential, isSystem: true })),
    ];

    const created = await db.category.createMany({ data: categories });
    return NextResponse.json({ message: 'Categorias criadas', count: created.count });
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao criar categorias' }, { status: 500 });
  }
}
