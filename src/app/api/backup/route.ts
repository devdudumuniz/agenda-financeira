import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const [
      categories,
      accounts,
      transactions,
      debts,
      debtPayments,
      goals,
      goalContributions,
      budgets,
      subscriptions,
      audioNotes,
      importBatches,
      importRules,
      settings,
    ] = await Promise.all([
      db.category.findMany(),
      db.account.findMany(),
      db.transaction.findMany({ include: { category: true, account: true } }),
      db.debt.findMany({ include: { payments: true } }),
      db.debtPayment.findMany(),
      db.goal.findMany({ include: { contributions: true } }),
      db.goalContribution.findMany(),
      db.budget.findMany({ include: { category: true } }),
      db.subscription.findMany(),
      db.audioNote.findMany(),
      db.importBatch.findMany(),
      db.importRule.findMany(),
      db.settings.findMany(),
    ]);

    const backup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        categories,
        accounts,
        transactions,
        debts,
        debtPayments,
        goals,
        goalContributions,
        budgets,
        subscriptions,
        audioNotes,
        importBatches,
        importRules,
        settings,
      },
    };

    return NextResponse.json(backup);
  } catch (error) {
    console.error('Error exporting backup:', error);
    return NextResponse.json(
      { error: 'Erro ao exportar backup' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { data, version } = body;

    if (!data || !version) {
      return NextResponse.json(
        { error: 'Formato de backup inválido' },
        { status: 400 }
      );
    }

    const results: Record<string, number> = {};

    // Use $transaction for atomicity
    await db.$transaction(async (tx) => {
      // Clear existing data (in reverse dependency order)
      await tx.settings.deleteMany();
      await tx.importRule.deleteMany();
      await tx.importBatch.deleteMany();
      await tx.audioNote.deleteMany();
      await tx.subscription.deleteMany();
      await tx.budget.deleteMany();
      await tx.goalContribution.deleteMany();
      await tx.goal.deleteMany();
      await tx.debtPayment.deleteMany();
      await tx.debt.deleteMany();
      await tx.transaction.deleteMany();
      await tx.account.deleteMany();
      await tx.category.deleteMany();

      // Import categories first (referenced by transactions and budgets)
      if (data.categories?.length) {
        for (const cat of data.categories) {
          await tx.category.create({ data: { id: cat.id, name: cat.name, type: cat.type, icon: cat.icon || '', color: cat.color || '#10b981', isEssential: cat.isEssential ?? false, isSystem: cat.isSystem ?? false, createdAt: cat.createdAt ? new Date(cat.createdAt) : new Date(), updatedAt: cat.updatedAt ? new Date(cat.updatedAt) : new Date() } });
        }
        results.categories = data.categories.length;
      }

      // Import accounts
      if (data.accounts?.length) {
        for (const acc of data.accounts) {
          await tx.account.create({ data: { id: acc.id, name: acc.name, type: acc.type || 'checking', institution: acc.institution || '', initialBalance: acc.initialBalance ?? 0, color: acc.color || '#10b981', createdAt: acc.createdAt ? new Date(acc.createdAt) : new Date(), updatedAt: acc.updatedAt ? new Date(acc.updatedAt) : new Date() } });
        }
        results.accounts = data.accounts.length;
      }

      // Import debts (referenced by transactions)
      if (data.debts?.length) {
        for (const debt of data.debts) {
          await tx.debt.create({ data: { id: debt.id, creditor: debt.creditor, description: debt.description, originalAmount: debt.originalAmount ?? 0, currentBalance: debt.currentBalance ?? 0, installmentCount: debt.installmentCount ?? 1, installmentAmount: debt.installmentAmount ?? 0, minimumPayment: debt.minimumPayment ?? 0, monthlyInterestRate: debt.monthlyInterestRate ?? 0, annualInterestRate: debt.annualInterestRate ?? 0, dueDay: debt.dueDay ?? 1, nextDueDate: debt.nextDueDate || null, status: debt.status || 'active', priority: debt.priority || 'medium', negotiable: debt.negotiable ?? true, debtType: debt.debtType || 'other', notes: debt.notes || null, createdAt: debt.createdAt ? new Date(debt.createdAt) : new Date(), updatedAt: debt.updatedAt ? new Date(debt.updatedAt) : new Date() } });
        }
        results.debts = data.debts.length;
      }

      // Import transactions - tags is now Json type
      if (data.transactions?.length) {
        for (const txData of data.transactions) {
          // Parse tags: if it's a string (from old SQLite backup), parse it; if it's already an array, use as-is
          let tags = txData.tags || [];
          if (typeof tags === 'string') {
            try {
              tags = JSON.parse(tags);
            } catch {
              tags = [];
            }
          }
          
          await tx.transaction.create({ data: { id: txData.id, type: txData.type, description: txData.description, amount: txData.amount ?? 0, date: txData.date, dueDate: txData.dueDate || null, paidAt: txData.paidAt || null, categoryId: txData.categoryId || null, accountId: txData.accountId || null, paymentMethod: txData.paymentMethod || 'other', status: txData.status || 'pending', source: txData.source || 'manual', temperature: txData.temperature || 'cool', notes: txData.notes || null, tags, isEssential: txData.isEssential ?? false, isRecurring: txData.isRecurring ?? false, debtPaymentId: txData.debtPaymentId || null, createdAt: txData.createdAt ? new Date(txData.createdAt) : new Date(), updatedAt: txData.updatedAt ? new Date(txData.updatedAt) : new Date() } });
        }
        results.transactions = data.transactions.length;
      }

      // Import debt payments
      if (data.debtPayments?.length) {
        for (const dp of data.debtPayments) {
          await tx.debtPayment.create({ data: { id: dp.id, debtId: dp.debtId, amount: dp.amount ?? 0, date: dp.date, status: dp.status || 'paid', notes: dp.notes || null, createdAt: dp.createdAt ? new Date(dp.createdAt) : new Date(), updatedAt: dp.updatedAt ? new Date(dp.updatedAt) : new Date() } });
        }
        results.debtPayments = data.debtPayments.length;
      }

      // Import goals
      if (data.goals?.length) {
        for (const goal of data.goals) {
          await tx.goal.create({ data: { id: goal.id, name: goal.name, type: goal.type || 'custom', targetAmount: goal.targetAmount ?? 0, currentAmount: goal.currentAmount ?? 0, monthlyTarget: goal.monthlyTarget ?? 0, deadline: goal.deadline || null, priority: goal.priority || 'medium', status: goal.status || 'active', notes: goal.notes || null, createdAt: goal.createdAt ? new Date(goal.createdAt) : new Date(), updatedAt: goal.updatedAt ? new Date(goal.updatedAt) : new Date() } });
        }
        results.goals = data.goals.length;
      }

      // Import goal contributions
      if (data.goalContributions?.length) {
        for (const gc of data.goalContributions) {
          await tx.goalContribution.create({ data: { id: gc.id, goalId: gc.goalId, amount: gc.amount ?? 0, date: gc.date, notes: gc.notes || null, createdAt: gc.createdAt ? new Date(gc.createdAt) : new Date(), updatedAt: gc.updatedAt ? new Date(gc.updatedAt) : new Date() } });
        }
        results.goalContributions = data.goalContributions.length;
      }

      // Import budgets
      if (data.budgets?.length) {
        for (const budget of data.budgets) {
          await tx.budget.create({ data: { id: budget.id, month: budget.month, year: budget.year, categoryId: budget.categoryId, plannedAmount: budget.plannedAmount ?? 0, createdAt: budget.createdAt ? new Date(budget.createdAt) : new Date(), updatedAt: budget.updatedAt ? new Date(budget.updatedAt) : new Date() } });
        }
        results.budgets = data.budgets.length;
      }

      // Import subscriptions
      if (data.subscriptions?.length) {
        for (const sub of data.subscriptions) {
          await tx.subscription.create({ data: { id: sub.id, name: sub.name, amount: sub.amount ?? 0, frequency: sub.frequency || 'monthly', nextChargeDate: sub.nextChargeDate || null, paymentMethod: sub.paymentMethod || 'credit', categoryId: sub.categoryId || null, isEssential: sub.isEssential ?? false, status: sub.status || 'active', notes: sub.notes || null, createdAt: sub.createdAt ? new Date(sub.createdAt) : new Date(), updatedAt: sub.updatedAt ? new Date(sub.updatedAt) : new Date() } });
        }
        results.subscriptions = data.subscriptions.length;
      }

      // Import audio notes
      if (data.audioNotes?.length) {
        for (const an of data.audioNotes) {
          await tx.audioNote.create({ data: { id: an.id, transcript: an.transcript || '', parsedIntent: an.parsedIntent || '{}', confidence: an.confidence ?? 0, status: an.status || 'recorded', linkedType: an.linkedType || null, linkedId: an.linkedId || null, audioBlob: an.audioBlob || null, createdAt: an.createdAt ? new Date(an.createdAt) : new Date(), updatedAt: an.updatedAt ? new Date(an.updatedAt) : new Date() } });
        }
        results.audioNotes = data.audioNotes.length;
      }

      // Import import batches
      if (data.importBatches?.length) {
        for (const ib of data.importBatches) {
          await tx.importBatch.create({ data: { id: ib.id, source: ib.source || 'csv', filename: ib.filename || '', totalRows: ib.totalRows ?? 0, confirmedRows: ib.confirmedRows ?? 0, skippedRows: ib.skippedRows ?? 0, duplicateRows: ib.duplicateRows ?? 0, status: ib.status || 'pending', createdAt: ib.createdAt ? new Date(ib.createdAt) : new Date(), updatedAt: ib.updatedAt ? new Date(ib.updatedAt) : new Date() } });
        }
        results.importBatches = data.importBatches.length;
      }

      // Import import rules
      if (data.importRules?.length) {
        for (const ir of data.importRules) {
          await tx.importRule.create({ data: { id: ir.id, pattern: ir.pattern, categoryId: ir.categoryId || null, paymentMethod: ir.paymentMethod || 'other', type: ir.type || 'expense', priority: ir.priority ?? 0, createdAt: ir.createdAt ? new Date(ir.createdAt) : new Date(), updatedAt: ir.updatedAt ? new Date(ir.updatedAt) : new Date() } });
        }
        results.importRules = data.importRules.length;
      }

      // Import settings
      if (data.settings?.length) {
        for (const s of data.settings) {
          await tx.settings.create({ data: { id: s.id, key: s.key, value: s.value || '{}' } });
        }
        results.settings = data.settings.length;
      }
    });

    return NextResponse.json({
      message: 'Backup importado com sucesso',
      imported: results,
    });
  } catch (error) {
    console.error('Error importing backup:', error);
    return NextResponse.json(
      { error: 'Erro ao importar backup' },
      { status: 500 }
    );
  }
}
