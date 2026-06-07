import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Create the aporte
    const aporte = await db.aporteInvestimento.create({
      data: { ...body, investimentoId: id },
    });

    // Update the investimento's totalInvestido and saldo
    const investimento = await db.investimento.findUnique({ where: { id }, include: { aportes: true } });
    if (investimento) {
      const totalAportes = investimento.aportes.reduce((sum, a) => sum + a.valor, 0);
      await db.investimento.update({
        where: { id },
        data: { totalInvestido: totalAportes, saldo: totalAportes },
      });
    }

    return NextResponse.json(aporte, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao adicionar aporte' }, { status: 500 });
  }
}
