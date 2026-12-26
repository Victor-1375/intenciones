import { Archive, BookHeart, Flame, Plus, Search, Settings } from 'lucide-react';
import type { ReactNode } from 'react';

export type ActiveTab = 'pray' | 'lists' | 'archive' | 'settings';

interface LayoutProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onNewIntention: () => void;
  onSearchTrigger: () => void;
  showSearchButton: boolean;
  children: ReactNode;
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof Flame }[] = [
  { id: 'pray', label: 'Orar', icon: Flame },
  { id: 'lists', label: 'Listas', icon: BookHeart },
  { id: 'archive', label: 'Archivo', icon: Archive },
  { id: 'settings', label: 'Ajustes', icon: Settings },
];

const TAB_TITLES: Record<ActiveTab, string> = {
  pray: 'Intenciones',
  lists: 'Listas estables',
  archive: 'Archivo',
  settings: 'Ajustes',
};

export function Layout({
  activeTab,
  onTabChange,
  onNewIntention,
  onSearchTrigger,
  showSearchButton,
  children,
}: LayoutProps) {
  return (
    <div className="min-h-dvh bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      {/* Desktop Header */}
      <header className="sticky top-0 z-30 hidden border-b border-stone-200/70 bg-stone-50/90 backdrop-blur-md md:block dark:border-stone-800/80 dark:bg-stone-950/90">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-4 px-6">
          <button
            type="button"
            onClick={() => onTabChange('pray')}
            className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-1 text-left transition hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-stone-900 text-amber-400 dark:bg-stone-100 dark:text-amber-600">
              <Flame className="h-4 w-4" />
            </span>
            <span className="font-serif-calm text-lg tracking-tight text-stone-900 dark:text-stone-100">
              Intenciones
            </span>
          </button>

          <nav aria-label="Navegación principal" className="flex items-center gap-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  className={`flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    active
                      ? 'bg-stone-200/70 text-stone-900 dark:bg-stone-800 dark:text-stone-50'
                      : 'text-stone-600 hover:bg-stone-200/40 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800/50 dark:hover:text-stone-100'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${active ? 'text-amber-600 dark:text-amber-400' : ''}`}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {showSearchButton && (
              <button
                type="button"
                onClick={onSearchTrigger}
                title="Buscar (/)"
                aria-label="Buscar"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-600 transition hover:bg-stone-200/50 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
              >
                <Search className="h-[18px] w-[18px]" />
              </button>
            )}
            <button
              type="button"
              onClick={onNewIntention}
              title="Nueva intención (N)"
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-stone-900 px-4 text-sm font-medium text-stone-50 shadow-sm transition hover:bg-stone-800 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white"
            >
              <Plus className="h-4 w-4" />
              <span>Nueva</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/60 bg-stone-50/90 backdrop-blur-md md:hidden dark:border-stone-800/70 dark:bg-stone-950/90">
        <div className="flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            {activeTab === 'pray' && (
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-900 text-amber-400 dark:bg-stone-100 dark:text-amber-600">
                <Flame className="h-4 w-4" />
              </span>
            )}
            <h1 className="font-serif-calm text-xl tracking-tight text-stone-900 dark:text-stone-100">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>
          {showSearchButton && (
            <button
              type="button"
              onClick={onSearchTrigger}
              aria-label="Buscar"
              className="flex min-h-[44px] min-w-[44px] -mr-2 items-center justify-center rounded-xl text-stone-600 transition hover:bg-stone-200/50 active:scale-95 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              <Search className="h-5 w-5" />
            </button>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto w-full max-w-2xl px-4 pb-[calc(7.5rem+env(safe-area-inset-bottom))] pt-5 md:px-6 md:pb-16 md:pt-8">
        {children}
      </main>

      {/* Mobile Floating Action Button (+) */}
      <button
        type="button"
        onClick={onNewIntention}
        aria-label="Nueva intención"
        className="fixed bottom-[calc(4.9rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-stone-900 text-stone-50 shadow-lg shadow-stone-900/20 transition hover:bg-stone-800 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 md:hidden dark:bg-amber-500 dark:text-stone-950 dark:shadow-black/40 dark:hover:bg-amber-400"
      >
        <Plus className="h-6 w-6 stroke-[2.25]" />
      </button>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navegación inferior"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200/80 bg-white/95 backdrop-blur-md md:hidden dark:border-stone-800 dark:bg-stone-900/95"
      >
        <div className="grid grid-cols-4 pb-[env(safe-area-inset-bottom)]">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition active:scale-95 ${
                  active
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
