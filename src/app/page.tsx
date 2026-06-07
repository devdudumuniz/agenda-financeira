'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, List, TrendingUp, TrendingDown, CreditCard,
  Target, PiggyBank, PieChart, RefreshCw, Mic, Inbox,
  BarChart3, Upload, Settings, Menu, X, Plus, ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useFinanceiroStore, type TabType } from '@/store/financeiro';
import { getCurrentMonth, getCurrentYear, getMonthShort } from '@/lib/financeiro';

import Dashboard from '@/components/financeiro/Dashboard';
import Lancamentos from '@/components/financeiro/Lancamentos';
import Receitas from '@/components/financeiro/Receitas';
import Despesas from '@/components/financeiro/Despesas';
import Dividas from '@/components/financeiro/Dividas';
import PlanoQuitacao from '@/components/financeiro/PlanoQuitacao';
import Investimentos from '@/components/financeiro/Investimentos';
import Orcamentos from '@/components/financeiro/Orcamentos';
import Assinaturas from '@/components/financeiro/Assinaturas';
import AudioNotas from '@/components/financeiro/AudioNotas';
import InboxFinanceira from '@/components/financeiro/InboxFinanceira';
import Relatorios from '@/components/financeiro/Relatorios';
import Importar from '@/components/financeiro/Importar';
import Configuracoes from '@/components/financeiro/Configuracoes';

const NAV_ITEMS: { id: TabType; label: string; icon: React.ElementType; section?: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'lancamentos', label: 'Lançamentos', icon: List },
  { id: 'receitas', label: 'Receitas', icon: TrendingUp, section: 'Entradas' },
  { id: 'despesas', label: 'Despesas', icon: TrendingDown },
  { id: 'dividas', label: 'Dívidas', icon: CreditCard },
  { id: 'plano-quitacao', label: 'Plano de Quitação', icon: Target },
  { id: 'investimentos', label: 'Investimentos', icon: PiggyBank, section: 'Planejamento' },
  { id: 'orcamentos', label: 'Orçamentos', icon: PieChart },
  { id: 'assinaturas', label: 'Assinaturas', icon: RefreshCw },
  { id: 'audio', label: 'Notas por Áudio', icon: Mic, section: 'Ferramentas' },
  { id: 'inbox', label: 'Inbox Financeira', icon: Inbox },
  { id: 'relatorios', label: 'Relatórios', icon: BarChart3 },
  { id: 'importar', label: 'Importar', icon: Upload },
  { id: 'configuracoes', label: 'Configurações', icon: Settings },
];

const MOBILE_NAV: TabType[] = ['dashboard', 'lancamentos', 'dividas', 'audio', 'configuracoes'];

function MonthSelector() {
  const { selectedMonth, selectedYear, setSelectedMonth, setSelectedYear } = useFinanceiroStore();
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const years = [2024, 2025, 2026];

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="text-slate-300 hover:text-white hover:bg-slate-800 gap-1">
            {getMonthShort(selectedMonth)} {selectedYear}
            <ChevronDown className="h-3.5 w-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
          {years.map((y) =>
            months.map((m) => (
              <DropdownMenuItem
                key={`${y}-${m}`}
                onClick={() => { setSelectedMonth(m); setSelectedYear(y); }}
                className={selectedMonth === m && selectedYear === y ? 'bg-emerald-50' : ''}
              >
                {getMonthShort(m)} {y}
              </DropdownMenuItem>
            ))
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function TabContent({ activeTab }: { activeTab: TabType }) {
  const components: Record<TabType, React.ComponentType> = {
    dashboard: Dashboard,
    lancamentos: Lancamentos,
    receitas: Receitas,
    despesas: Despesas,
    dividas: Dividas,
    'plano-quitacao': PlanoQuitacao,
    investimentos: Investimentos,
    orcamentos: Orcamentos,
    assinaturas: Assinaturas,
    audio: AudioNotas,
    inbox: InboxFinanceira,
    relatorios: Relatorios,
    importar: Importar,
    configuracoes: Configuracoes,
  };
  const Component = components[activeTab];
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
      >
        <Component />
      </motion.div>
    </AnimatePresence>
  );
}

export default function Home() {
  const { activeTab, setActiveTab, fetchCategories, fetchDashboard } = useFinanceiroStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchDashboard();
  }, [fetchCategories, fetchDashboard]);

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  const currentLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Mobile Header */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-slate-900 text-white sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-white hover:bg-slate-800 -ml-2">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-64 bg-slate-900 border-slate-800">
              <SidebarContent onNavigate={handleTabChange} activeTab={activeTab} />
            </SheetContent>
          </Sheet>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center">
              <span className="text-white font-bold text-xs">FF</span>
            </div>
            <span className="font-bold text-base">{currentLabel}</span>
          </div>
        </div>
        <MonthSelector />
      </header>

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-64 bg-slate-900 text-white flex-col fixed inset-y-0 left-0 z-40">
          <SidebarContent onNavigate={handleTabChange} activeTab={activeTab} />
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-h-screen lg:ml-64">
          {/* Desktop top bar */}
          <div className="hidden lg:flex items-center justify-between px-8 py-4 bg-white border-b border-slate-200 sticky top-0 z-30">
            <h1 className="text-xl font-bold text-slate-800">{currentLabel}</h1>
            <MonthSelector />
          </div>

          <ScrollArea className="flex-1">
            <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto pb-20 lg:pb-0">
              <TabContent activeTab={activeTab} />
            </div>
          </ScrollArea>

          {/* Footer */}
          <footer className="mt-auto border-t border-slate-200 bg-white px-6 py-3">
            <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-muted-foreground">
              <p>FinanceFlow © 2025</p>
              <p className="hidden sm:block">Gestão Financeira Pessoal</p>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-50" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="flex items-center justify-around py-1">
          {MOBILE_NAV.map((tabId) => {
            const item = NAV_ITEMS.find((n) => n.id === tabId)!;
            const isActive = activeTab === tabId;
            return (
              <button
                key={tabId}
                onClick={() => handleTabChange(tabId)}
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-colors ${
                  isActive ? 'text-emerald-600' : 'text-slate-400'
                }`}
              >
                <item.icon className="h-5 w-5" />
                <span className="text-[10px] font-medium">{item.label.split(' ')[0]}</span>
              </button>
            );
          })}
          {/* More button */}
          <Sheet>
            <SheetTrigger asChild>
              <button className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg text-slate-400">
                <MoreIcon className="h-5 w-5" />
                <span className="text-[10px] font-medium">Mais</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-[60vh] rounded-t-2xl">
              <div className="grid grid-cols-3 gap-4 p-6">
                {NAV_ITEMS.filter((n) => !MOBILE_NAV.includes(n.id)).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleTabChange(item.id)}
                    className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                      <item.icon className="h-5 w-5 text-emerald-600" />
                    </div>
                    <span className="text-xs font-medium text-slate-600">{item.label}</span>
                  </button>
                ))}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>

      {/* Mobile FAB */}
      <div className="lg:hidden fixed bottom-20 right-4 z-50">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="icon"
              className="h-14 w-14 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/30"
            >
              <Plus className="h-6 w-6" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={() => handleTabChange('receitas')}>
              <TrendingUp className="h-4 w-4 mr-2 text-emerald-500" /> Receita
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleTabChange('despesas')}>
              <TrendingDown className="h-4 w-4 mr-2 text-orange-500" /> Despesa
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleTabChange('dividas')}>
              <CreditCard className="h-4 w-4 mr-2 text-red-500" /> Dívida
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleTabChange('audio')}>
              <Mic className="h-4 w-4 mr-2 text-purple-500" /> Áudio
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

function MoreIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="1" /><circle cx="12" cy="5" r="1" /><circle cx="12" cy="19" r="1" />
    </svg>
  );
}

function SidebarContent({ onNavigate, activeTab }: { onNavigate: (tab: TabType) => void; activeTab: TabType }) {
  // Group nav items by section
  const sectionedItems: { section: string | undefined; items: typeof NAV_ITEMS[number][] }[] = [];
  let currentSection: string | null = null; // Use null as sentinel so undefined !== null on first iteration

  for (const item of NAV_ITEMS) {
    if (item.section !== currentSection) {
      currentSection = item.section ?? undefined;
      sectionedItems.push({ section: currentSection, items: [item] });
    } else {
      const lastGroup = sectionedItems[sectionedItems.length - 1];
      if (lastGroup) {
        lastGroup.items = [...lastGroup.items, item];
      }
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-5 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
          <span className="text-white font-bold text-sm">FF</span>
        </div>
        <div>
          <h1 className="font-bold text-lg tracking-tight">FinanceFlow</h1>
          <p className="text-slate-400 text-[10px] uppercase tracking-widest">Gestão Financeira</p>
        </div>
      </div>

      <Separator className="bg-slate-700/50" />

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-0.5">
          {sectionedItems.map((group) => (
            <div key={group.section || `group-${group.items[0]?.id || 'main'}`}>
              {group.section && (
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-3 pt-4 pb-1">
                  {group.section}
                </p>
              )}
              {group.items.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                    }`}
                  >
                    <item.icon className={`h-4 w-4 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </ScrollArea>

      {/* Sidebar Footer */}
      <div className="p-4 border-t border-slate-700/50">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
            <span className="text-emerald-400 text-xs font-bold">U</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-300 truncate">Meu Painel</p>
            <p className="text-[10px] text-slate-500">Pessoal</p>
          </div>
        </div>
      </div>
    </div>
  );
}
