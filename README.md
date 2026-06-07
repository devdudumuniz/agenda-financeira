# FinanceFlow - Gestão Financeira Pessoal

Sistema completo de gestão financeira pessoal com análise de temperatura financeira, plano de quitação de dívidas e lançamento por áudio.

## Funcionalidades

- 📊 **Dashboard** com KPIs, gráficos e insights automáticos
- 🌡️ **Temperatura Financeira** (Seguro → Atenção → Quente → Crítico)
- 💰 **Receitas e Despesas** com categorias e formas de pagamento
- 💳 **Dívidas** com acompanhamento de pagamentos e juros
- 🎯 **Plano de Quitação** (Avalanche, Bola de Neve, Híbrido)
- 🐷 **Investimentos & Metas** com aportes e progresso
- 📋 **Orçamentos** por categoria com alertas de extrapolação
- 🔄 **Assinaturas** com sugestão de corte
- 🎤 **Notas por Áudio** com transcrição e interpretação IA
- 📥 **Inbox Financeira** para itens que precisam de revisão
- 📈 **Relatórios** com gráficos interativos e exportação CSV
- 📤 **Importar** extratos CSV
- ⚙️ **Backup** completo em JSON (exportar/importar)
- ⚙️ **Configurações** com temperatura financeira e categorias

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4 + shadcn/ui
- **Database**: PostgreSQL + Prisma ORM
- **State**: Zustand
- **Charts**: Recharts
- **Animations**: Framer Motion
- **Forms**: React Hook Form + Zod
- **AI (opcional)**: z-ai-web-dev-sdk (transcrição de áudio + LLM)

## Pré-requisitos

- Node.js 18+ ou Bun
- PostgreSQL 14+

## Instalação

1. Clone o repositório:
```bash
git clone https://github.com/devdudumuniz/agenda-financeira.git
cd agenda-financeira
```

2. Instale as dependências:
```bash
bun install
# ou
npm install
```

3. Configure o banco de dados:

Crie um banco PostgreSQL:
```bash
createdb financeflow
```

Ou use Docker:
```bash
docker compose up -d
```

Copie o arquivo de exemplo e configure:
```bash
cp .env.example .env
```

Edite o `.env` com sua connection string:
```
DATABASE_URL="postgresql://postgres:sua_senha@localhost:5432/financeflow?schema=public"
```

4. Execute as migrations:
```bash
bun run db:push
# ou
npx prisma db push
```

5. (Opcional) Crie as categorias padrão:
Acesse a aplicação e vá em Configurações → Criar Categorias Padrão

6. Inicie o servidor:
```bash
bun run dev
# ou
npm run dev
```

Acesse http://localhost:3000

## IA de Áudio (Opcional)

O sistema funciona sem IA. Se o `z-ai-web-dev-sdk` estiver disponível, a transcrição e interpretação de áudio serão feitas por IA. Caso contrário, o sistema usa parsing por regex como fallback.

## Scripts

- `bun run dev` - Servidor de desenvolvimento
- `bun run build` - Build de produção
- `bun run lint` - Verificar qualidade do código
- `bun run db:push` - Sincronizar schema com o banco
- `bun run db:generate` - Gerar Prisma Client
- `bun run db:migrate` - Criar migration
- `bun run db:reset` - Resetar banco de dados
- `bun run db:studio` - Abrir Prisma Studio

## Estrutura do Projeto

```
src/
├── app/
│   ├── page.tsx              # Página principal
│   ├── layout.tsx            # Layout global
│   └── api/                  # API Routes
│       ├── dashboard/
│       ├── transactions/
│       ├── dividas/
│       ├── goals/
│       ├── budgets/
│       ├── subscriptions/
│       ├── categories/
│       ├── accounts/
│       ├── notas-audio/
│       ├── audio-transcribe/
│       ├── backup/
│       └── relatorio/
├── components/
│   ├── financeiro/           # Componentes de negócio
│   └── ui/                   # shadcn/ui components
├── store/
│   └── financeiro.ts         # Zustand store
├── lib/
│   ├── financeiro.ts         # Lógica de negócio
│   ├── db.ts                 # Prisma client singleton
│   └── utils.ts              # Utilitários
└── hooks/
    ├── use-toast.ts
    └── use-mobile.ts
```

## Temperatura Financeira

| Nível | Cor | Valor | Orçamento | Dívida |
|-------|-----|-------|-----------|--------|
| Seguro | 🟢 | Até R$ 99 | ≤ 50% | Em dia |
| Atenção | 🟡 | R$ 100-499 | 51-80% | Vence em 7 dias |
| Quente | 🟠 | R$ 500-999 | 81-100% | Atrasada |
| Crítico | 🔴 | Acima R$ 1.000 | > 100% | Atrasada + juros alto |

## Licença

MIT
