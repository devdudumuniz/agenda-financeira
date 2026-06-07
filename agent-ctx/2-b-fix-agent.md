---
Task ID: 2-b
Agent: Fix Agent
Task: Fix ALL component issues across 15 files

Work Log:

1. **Orcamentos.tsx** - Fixed budget usage to filter by selectedMonth/selectedYear (extracted month/year from transaction date string). Removed unused `copyFromPrev` state. Changed 3-column text row to `flex-wrap` for mobile responsiveness. Added loading spinner and error display.

2. **InboxFinanceira.tsx** - Imported `updateTransaction` and `deleteTransaction` from store. Fixed Confirm button to use `updateTransaction(item.id, { status: 'confirmed' })`. Fixed Discard button to use `deleteTransaction(item.id)`. Wrapped `JSON.parse` calls in `safeParse` helper with try/catch. Added loading spinner and error display.

3. **PlanoQuitacao.tsx** - Changed `grid-cols-3` to `grid-cols-1 sm:grid-cols-3` for responsive stats section. Added loading spinner and error display.

4. **Lancamentos.tsx** - Replaced custom `TrendingUpIcon`/`TrendingDownIcon` SVG components with lucide-react `TrendingUp`/`TrendingDown` imports. Removed custom SVG function components. Removed unused `categories` from store destructuring. Added loading spinner and error display. Changed `max-h-[60vh]` to `max-h-[calc(60vh-4rem)] lg:max-h-[60vh]`.

5. **Assinaturas.tsx** - Fixed weekly→monthly conversion from `s.amount * 4` to `s.amount * 4.33`. Fixed cancellation savings from `c.amount * 52` to `c.amount * 52.17` for weekly frequency. Added loading spinner and error display. Changed `max-h-[55vh]` to `max-h-[calc(55vh-4rem)] lg:max-h-[55vh]`.

6. **Configuracoes.tsx** - Fixed temperature threshold display: "Seguro" → "Até R$ 99,99", "Atenção" → "R$ 100 a R$ 499,99", "Quente" → "R$ 500 a R$ 999,99", "Crítico" → "Acima de R$ 1.000". Added `confirm()` dialog before backup import.

7. **Importar.tsx** - Imported `importTransactions` from store. Changed `handleImport` to use batch `importTransactions({ transactions: rows.map(...) })` instead of one-by-one loop. Removed local duplicate `formatCurrency` function, imported from `@/lib/financeiro`. Added error display.

8. **AudioNotas.tsx** - Added `safeParse` helper function with try/catch for JSON.parse. Replaced `JSON.parse(n.parsedIntent || '{}')` with `safeParse(n.parsedIntent)`. Added error display for store errors. Imported `loading` and `error` from store.

9. **Dashboard.tsx** - Imported `subscriptions`, `fetchSubscriptions`, `loading`, `error` from store. Added `fetchSubscriptions()` to useEffect. Calculated `subscriptionsTotal` from store subscription data (with proper weekly 4.33 conversion). Calculated `previousMonthExpenses` from `dashboard.expensesByMonth` by finding previous month entry. Added error display. Added `Button` import.

10. **Receitas.tsx** - Added loading spinner and error display. Changed `max-h-[65vh]` to `max-h-[calc(65vh-4rem)] lg:max-h-[65vh]`.

11. **Despesas.tsx** - Added loading spinner and error display. Changed `max-h-[65vh]` to `max-h-[calc(65vh-4rem)] lg:max-h-[65vh]`.

12. **Dividas.tsx** - Added loading spinner and error display. Changed `max-h-[65vh]` to `max-h-[calc(65vh-4rem)] lg:max-h-[65vh]`. Changed dialog grid layouts from `grid-cols-3` to `grid-cols-1 sm:grid-cols-3` and `grid-cols-2` to `grid-cols-1 sm:grid-cols-2` for mobile support.

13. **Investimentos.tsx** - Added loading spinner and error display. Added delete button for goals using `deleteGoal` from store.

14. **Relatorios.tsx** - Added error display. Changed all chart heights from `height={350}` to `height={280}` with corresponding placeholder heights.

15. **page.tsx** - Changed mobile bottom nav to use `style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}` for iOS safe area. Added `pb-20 lg:pb-0` to content div inside ScrollArea. Changed FAB position from `bottom-16` to `bottom-20`.

All changes verified with `bun run lint` - no errors.
