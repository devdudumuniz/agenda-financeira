#!/usr/bin/env node
/**
 * Seed script for FinanceFlow
 * Creates default categories and optional test data
 * Usage: node scripts/seed.js [--test-data]
 */
const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();

const INCOME_CATEGORIES = [
  { name: 'Salário', type: 'income', icon: '💰', color: '#10b981', isEssential: false, isSystem: true },
  { name: 'Pró-labore', type: 'income', icon: '💼', color: '#059669', isEssential: false, isSystem: true },
  { name: 'Renda Extra', type: 'income', icon: '✨', color: '#34d399', isEssential: false, isSystem: true },
  { name: 'Freelancer', type: 'income', icon: '💻', color: '#6ee7b7', isEssential: false, isSystem: true },
  { name: 'Comissão', type: 'income', icon: '🤝', color: '#047857', isEssential: false, isSystem: true },
  { name: 'Venda', type: 'income', icon: '🛒', color: '#065f46', isEssential: false, isSystem: true },
  { name: 'Reembolso', type: 'income', icon: '↩️', color: '#a7f3d0', isEssential: false, isSystem: true },
  { name: 'Aluguel Recebido', type: 'income', icon: '🏠', color: '#0d9488', isEssential: false, isSystem: true },
  { name: 'Outros', type: 'income', icon: '📦', color: '#9ca3af', isEssential: false, isSystem: true },
];

const EXPENSE_CATEGORIES = [
  { name: 'Moradia', type: 'expense', icon: '🏠', color: '#f97316', isEssential: true, isSystem: true },
  { name: 'Mercado', type: 'expense', icon: '🛒', color: '#fb923c', isEssential: true, isSystem: true },
  { name: 'Alimentação Fora', type: 'expense', icon: '🍽️', color: '#fdba74', isEssential: false, isSystem: true },
  { name: 'Transporte', type: 'expense', icon: '🚗', color: '#3b82f6', isEssential: true, isSystem: true },
  { name: 'Combustível', type: 'expense', icon: '⛽', color: '#60a5fa', isEssential: true, isSystem: true },
  { name: 'Saúde', type: 'expense', icon: '❤️', color: '#ef4444', isEssential: true, isSystem: true },
  { name: 'Farmácia', type: 'expense', icon: '💊', color: '#f87171', isEssential: true, isSystem: true },
  { name: 'Lazer', type: 'expense', icon: '🎮', color: '#8b5cf6', isEssential: false, isSystem: true },
  { name: 'Educação', type: 'expense', icon: '📚', color: '#6366f1', isEssential: true, isSystem: true },
  { name: 'Academia', type: 'expense', icon: '🏋️', color: '#a78bfa', isEssential: false, isSystem: true },
  { name: 'Telefone', type: 'expense', icon: '📱', color: '#06b6d4', isEssential: true, isSystem: true },
  { name: 'Internet', type: 'expense', icon: '🌐', color: '#22d3ee', isEssential: true, isSystem: true },
  { name: 'Energia', type: 'expense', icon: '⚡', color: '#eab308', isEssential: true, isSystem: true },
  { name: 'Água', type: 'expense', icon: '💧', color: '#0ea5e9', isEssential: true, isSystem: true },
  { name: 'Gás', type: 'expense', icon: '🔥', color: '#f59e0b', isEssential: true, isSystem: true },
  { name: 'Assinaturas', type: 'expense', icon: '🔄', color: '#ec4899', isEssential: false, isSystem: true },
  { name: 'Impostos', type: 'expense', icon: '🏛️', color: '#64748b', isEssential: true, isSystem: true },
  { name: 'Presentes', type: 'expense', icon: '🎁', color: '#f472b6', isEssential: false, isSystem: true },
  { name: 'Pets', type: 'expense', icon: '🐾', color: '#a3e635', isEssential: false, isSystem: true },
  { name: 'Negócio', type: 'expense', icon: '🏢', color: '#14b8a6', isEssential: true, isSystem: true },
  { name: 'Outros', type: 'expense', icon: '📦', color: '#9ca3af', isEssential: false, isSystem: true },
];

async function seed() {
  try {
    const existing = await db.category.count();
    if (existing > 0) {
      console.log(`⏭️  Categorias já existem (${existing}). Pulando...`);
      await db.$disconnect();
      return;
    }

    const categories = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];
    const result = await db.category.createMany({ data: categories });
    console.log(`✅ ${result.count} categorias criadas com sucesso!`);

    // Create test data if requested
    if (process.argv.includes('--test-data')) {
      console.log('📊 Criando dados de teste...');
      await createTestData();
    }

    await db.$disconnect();
  } catch (error) {
    console.error('❌ Erro ao criar categorias:', error);
    await db.$disconnect();
    process.exit(1);
  }
}

async function createTestData() {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const dateStr = (d) => `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const salary = await db.category.findFirst({ where: { name: 'Salário' } });
  const mercado = await db.category.findFirst({ where: { name: 'Mercado' } });
  const moradia = await db.category.findFirst({ where: { name: 'Moradia' } });
  const transporte = await db.category.findFirst({ where: { name: 'Transporte' } });
  const lazer = await db.category.findFirst({ where: { name: 'Lazer' } });
  const energia = await db.category.findFirst({ where: { name: 'Energia' } });
  const internet = await db.category.findFirst({ where: { name: 'Internet' } });

  // Determine tags format based on DATABASE_URL
  const isPostgres = (process.env.DATABASE_URL || '').startsWith('postgresql');
  const tags = isPostgres ? [] : '[]';

  const transactions = [
    { type: 'income', description: 'Salário', amount: 5000, date: dateStr(5), categoryId: salary?.id || null, status: 'paid', source: 'manual', temperature: 'hot', tags, paymentMethod: 'transfer' },
    { type: 'expense', description: 'Aluguel', amount: 1500, date: dateStr(1), categoryId: moradia?.id || null, status: 'paid', source: 'manual', temperature: 'warm', tags, paymentMethod: 'boleto', isEssential: true },
    { type: 'expense', description: 'Mercado', amount: 600, date: dateStr(3), categoryId: mercado?.id || null, status: 'paid', source: 'manual', temperature: 'attention', tags, paymentMethod: 'debit', isEssential: true },
    { type: 'expense', description: 'Uber', amount: 80, date: dateStr(4), categoryId: transporte?.id || null, status: 'paid', source: 'manual', temperature: 'cool', tags, paymentMethod: 'credit' },
    { type: 'expense', description: 'Cinema', amount: 50, date: dateStr(6), categoryId: lazer?.id || null, status: 'pending', source: 'manual', temperature: 'cool', tags, paymentMethod: 'credit' },
    { type: 'expense', description: 'Conta de Luz', amount: 180, date: dateStr(10), categoryId: energia?.id || null, status: 'pending', source: 'manual', temperature: 'attention', tags, paymentMethod: 'boleto', isEssential: true },
    { type: 'expense', description: 'Internet', amount: 100, date: dateStr(10), categoryId: internet?.id || null, status: 'pending', source: 'manual', temperature: 'cool', tags, paymentMethod: 'boleto', isEssential: true },
  ];

  for (const t of transactions) {
    await db.transaction.create({ data: t });
  }
  console.log(`✅ ${transactions.length} transações de teste criadas!`);

  // Create a test subscription
  await db.subscription.create({
    data: {
      name: 'Netflix',
      amount: 55.90,
      frequency: 'monthly',
      nextChargeDate: dateStr(15),
      paymentMethod: 'credit',
      isEssential: false,
      status: 'active',
    },
  });
  console.log('✅ Assinatura de teste criada!');

  // Create a test debt
  await db.debt.create({
    data: {
      creditor: 'Banco X',
      description: 'Cartão de Crédito',
      originalAmount: 3000,
      currentBalance: 2500,
      installmentCount: 10,
      installmentAmount: 300,
      minimumPayment: 300,
      monthlyInterestRate: 3.5,
      annualInterestRate: 51.1,
      dueDay: 15,
      nextDueDate: dateStr(15),
      status: 'active',
      priority: 'high',
      negotiable: true,
      debtType: 'credit_card',
    },
  });
  console.log('✅ Dívida de teste criada!');

  // Create a test investment goal
  await db.goal.create({
    data: {
      name: 'Reserva de Emergência',
      type: 'emergency_reserve',
      targetAmount: 15000,
      currentAmount: 3000,
      monthlyTarget: 500,
      deadline: `${year + 1}-12-31`,
      priority: 'high',
      status: 'active',
    },
  });
  console.log('✅ Meta de teste criada!');
}

seed();
