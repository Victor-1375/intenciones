import { BookHeart, ChevronDown, Flame, Plus, Search, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Intention, Settings, StableList, Tag } from '../db/types';
import { TAG_COLORS } from '../utils/colors';
import { diffDaysFromToday, formatTodayHeaderEs, getTodayISO } from '../utils/dates';
import { IntentionCard } from './IntentionCard';

interface PrayViewProps {
  tags: Tag[];
  stableLists: StableList[];
  intentions: Intention[];
  settings: Settings;
  selectedTagId: string;
  onSelectTagId: (tagId: string) => void;
  searchOpen: boolean;
  onCloseSearch: () => void;
  searchFocusToken: number;
  onNewIntention: () => void;
  onTogglePriorityToday: (intention: Intention) => void;
  onSetPriorityDate: (intention: Intention, date: string | null) => void;
  onEdit: (intention: Intention) => void;
  onArchive: (intention: Intention) => void;
  onDelete: (intention: Intention) => void;
  onCalendarDownload: () => void;
}

export function PrayView({
  tags,
  stableLists,
  intentions,
  settings,
  selectedTagId,
  onSelectTagId,
  searchOpen,
  onCloseSearch,
  searchFocusToken,
  onNewIntention,
  onTogglePriorityToday,
  onSetPriorityDate,
  onEdit,
  onArchive,
  onDelete,
  onCalendarDownload,
}: PrayViewProps) {
  const todayISO = getTodayISO();
  const [searchQuery, setSearchQuery] = useState('');
  const [stableSectionOpen, setStableSectionOpen] = useState(false);
  const [openListIds, setOpenListIds] = useState<string[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      const timer = window.setTimeout(() => searchInputRef.current?.focus(), 20);
      return () => window.clearTimeout(timer);
    }
  }, [searchOpen, searchFocusToken]);

  useEffect(() => {
    if (selectedTagId !== 'all' && !tags.some((t) => t.id === selectedTagId)) {
      onSelectTagId('all');
    }
  }, [selectedTagId, tags, onSelectTagId]);

  const tagsById = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const matchesQuery = (intention: Intention) => {
    if (!normalizedQuery) return true;
    return (
      intention.title.toLowerCase().includes(normalizedQuery) ||
      intention.details.toLowerCase().includes(normalizedQuery)
    );
  };

  const activeIntentions = useMemo(
    () => intentions.filter((item) => item.status === 'active'),
    [intentions]
  );

  // Block 1: Today & Upcoming (ALWAYS shown regardless of selected tag)
  const { priorityAndUpcoming, priorityAndUpcomingIds } = useMemo(() => {
    const items = activeIntentions.filter((item) => {
      const isPriorityToday = item.priorityDate === todayISO;
      const qualifiesByEvent =
        item.eventDate !== null &&
        diffDaysFromToday(item.eventDate, todayISO) <= settings.upcomingDaysThreshold;
      return (isPriorityToday || qualifiesByEvent) && matchesQuery(item);
    });

    const getSortKey = (item: Intention): [number, number] => {
      const isPriToday = item.priorityDate === todayISO;
      const diff = item.eventDate !== null ? diffDaysFromToday(item.eventDate, todayISO) : null;
      if (isPriToday || diff === 0) return [0, 0]; // Today first
      if (diff !== null && diff > 0) return [1, diff]; // Upcoming ascending
      if (diff !== null && diff < 0) return [2, Math.abs(diff)]; // Past most recent first
      return [3, 0];
    };

    items.sort((a, b) => {
      const [ga, va] = getSortKey(a);
      const [gb, vb] = getSortKey(b);
      if (ga !== gb) return ga - gb;
      if (va !== vb) return va - vb;
      return b.createdAt - a.createdAt;
    });

    return {
      priorityAndUpcoming: items,
      priorityAndUpcomingIds: new Set(items.map((item) => item.id)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIntentions, todayISO, settings.upcomingDaysThreshold, normalizedQuery]);

  // Block 2: Particular intentions (exclude list-only items and Block 1 duplicates)
  const particularIntentions = useMemo(() => {
    return activeIntentions
      .filter((item) => {
        const isListOnly = item.listIds.length > 0 && item.tagIds.length === 0;
        if (isListOnly) return false;
        if (priorityAndUpcomingIds.has(item.id)) return false;
        if (selectedTagId !== 'all' && !item.tagIds.includes(selectedTagId)) return false;
        return matchesQuery(item);
      })
      .sort((a, b) => b.createdAt - a.createdAt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIntentions, priorityAndUpcomingIds, selectedTagId, normalizedQuery]);

  const hasAnyForSelectedTagInBlock1 = useMemo(() => {
    if (selectedTagId === 'all') return priorityAndUpcoming.length > 0;
    return priorityAndUpcoming.some((item) => item.tagIds.includes(selectedTagId));
  }, [priorityAndUpcoming, selectedTagId]);

  const listItemsMap = useMemo(() => {
    const map = new Map<string, Intention[]>();
    for (const list of stableLists) {
      map.set(
        list.id,
        activeIntentions
          .filter((item) => item.listIds.includes(list.id) && matchesQuery(item))
          .sort((a, b) => a.createdAt - b.createdAt)
      );
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stableLists, activeIntentions, normalizedQuery]);

  const totalStableActive = useMemo(
    () =>
      activeIntentions.filter((item) => item.listIds.length > 0 && matchesQuery(item)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeIntentions, normalizedQuery]
  );

  const toggleOpenList = (listId: string) => {
    setOpenListIds((prev) =>
      prev.includes(listId) ? prev.filter((id) => id !== listId) : [...prev, listId]
    );
  };

  const todayHeader = formatTodayHeaderEs();

  return (
    <div className="space-y-7">
      {/* Subtle serif date header + optional search */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-serif-calm text-[15px] text-stone-500 dark:text-stone-400">
            {todayHeader}
          </p>
          {normalizedQuery && (
            <span className="text-xs text-stone-500 dark:text-stone-400">
              Filtrando: «{searchQuery.trim()}»
            </span>
          )}
        </div>

        {searchOpen && (
          <div className="animate-fade-in-up relative flex items-center">
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-stone-400" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar intenciones... (Esc para cerrar)"
              className="min-h-[46px] w-full rounded-2xl border border-stone-200 bg-white pl-10 pr-12 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:placeholder:text-stone-500"
            />
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onCloseSearch();
              }}
              aria-label="Cerrar búsqueda"
              className="absolute right-1 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Horizontal Context Selector (Tag Pills) */}
        <div
          role="tablist"
          aria-label="Filtrar por momento o etiqueta"
          className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedTagId === 'all'}
            onClick={() => onSelectTagId('all')}
            className={`min-h-[44px] shrink-0 rounded-full border px-4 text-xs font-medium transition active:scale-95 ${
              selectedTagId === 'all'
                ? 'border-stone-900 bg-stone-900 text-stone-50 dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900'
                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            Todas
          </button>

          {tags.map((tag) => {
            const active = selectedTagId === tag.id;
            const color = TAG_COLORS[tag.color] ?? TAG_COLORS.stone;
            return (
              <button
                key={tag.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectTagId(tag.id)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-medium transition active:scale-95 ${
                  active ? color.pillSelected : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300 dark:hover:bg-stone-800'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${active ? 'bg-current opacity-80' : color.dot}`}
                />
                <span>{tag.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Block 1: Hoy y próximas fechas */}
      {priorityAndUpcoming.length > 0 && (
        <section aria-labelledby="section-today-heading" className="space-y-3">
          <div className="flex items-center gap-2 px-0.5">
            <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <h2
              id="section-today-heading"
              className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400"
            >
              Hoy y próximas fechas
            </h2>
            <span className="rounded-full bg-amber-100/80 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
              {priorityAndUpcoming.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {priorityAndUpcoming.map((intention) => (
              <IntentionCard
                key={intention.id}
                intention={intention}
                tagsById={tagsById}
                todayISO={todayISO}
                showQuickArchiveForPast
                onTogglePriorityToday={onTogglePriorityToday}
                onSetPriorityDate={onSetPriorityDate}
                onEdit={onEdit}
                onArchive={onArchive}
                onDelete={onDelete}
                onCalendarDownload={onCalendarDownload}
              />
            ))}
          </div>
        </section>
      )}

      {/* Block 2: Intenciones particulares */}
      <section aria-labelledby="section-particular-heading" className="space-y-3">
        <div className="flex items-center gap-2 px-0.5">
          <Flame className="h-4 w-4 text-stone-400 dark:text-stone-500" />
          <h2
            id="section-particular-heading"
            className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400"
          >
            Intenciones particulares
          </h2>
          {particularIntentions.length > 0 && (
            <span className="rounded-full bg-stone-200/80 px-2 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
              {particularIntentions.length}
            </span>
          )}
        </div>

        {particularIntentions.length > 0 ? (
          <div className="space-y-2.5">
            {particularIntentions.map((intention) => (
              <IntentionCard
                key={intention.id}
                intention={intention}
                tagsById={tagsById}
                todayISO={todayISO}
                onTogglePriorityToday={onTogglePriorityToday}
                onSetPriorityDate={onSetPriorityDate}
                onEdit={onEdit}
                onArchive={onArchive}
                onDelete={onDelete}
                onCalendarDownload={onCalendarDownload}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-stone-200 bg-white/60 px-5 py-8 text-center dark:border-stone-800 dark:bg-stone-900/40">
            <p className="font-serif-calm text-[15px] text-stone-600 dark:text-stone-300">
              {normalizedQuery
                ? 'No hay intenciones que coincidan con tu búsqueda.'
                : hasAnyForSelectedTagInBlock1
                  ? 'Todas las intenciones de este momento están arriba en «Hoy y próximas fechas».'
                  : selectedTagId === 'all'
                    ? 'Aún no hay intenciones particulares activas.'
                    : 'No hay más intenciones con esta etiqueta.'}
            </p>
            {!normalizedQuery && (
              <button
                type="button"
                onClick={onNewIntention}
                className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-stone-100 px-4 text-xs font-medium text-stone-700 transition hover:bg-stone-200/80 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Añadir intención</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Block 3: Listas estables de apoyo */}
      {stableLists.length > 0 && (
        <section
          aria-labelledby="section-stable-heading"
          className="border-t border-stone-200/70 pt-5 dark:border-stone-800/80"
        >
          <button
            type="button"
            onClick={() => setStableSectionOpen((prev) => !prev)}
            aria-expanded={stableSectionOpen}
            className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl px-3 py-2 text-left transition hover:bg-stone-200/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:hover:bg-stone-900"
          >
            <div className="flex items-center gap-2.5">
              <BookHeart className="h-4 w-4 text-amber-600/80 dark:text-amber-400/80" />
              <span
                id="section-stable-heading"
                className="font-serif-calm text-[15px] text-stone-700 dark:text-stone-300"
              >
                Tirar de listas estables
              </span>
              <span className="rounded-full bg-stone-200/70 px-2 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                {totalStableActive}
              </span>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-stone-400 transition-transform duration-200 ${
                stableSectionOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
              stableSectionOpen ? 'mt-3 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="space-y-2.5 overflow-hidden">
              {stableLists.map((list) => {
                const items = listItemsMap.get(list.id) ?? [];
                const isOpen = openListIds.includes(list.id);
                return (
                  <div
                    key={list.id}
                    className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white/80 dark:border-stone-800 dark:bg-stone-900/70"
                  >
                    <button
                      type="button"
                      onClick={() => toggleOpenList(list.id)}
                      aria-expanded={isOpen}
                      className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-stone-50 dark:hover:bg-stone-800/60"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-stone-900 dark:text-stone-100">
                            {list.name}
                          </span>
                          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-500 dark:bg-stone-800 dark:text-stone-400">
                            {items.length}
                          </span>
                        </div>
                        {list.description && (
                          <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                            {list.description}
                          </p>
                        )}
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-stone-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="space-y-2 border-t border-stone-100 bg-stone-50/60 p-3 dark:border-stone-800 dark:bg-stone-950/40">
                        {items.length > 0 ? (
                          items.map((intention) => (
                            <IntentionCard
                              key={intention.id}
                              intention={intention}
                              tagsById={tagsById}
                              todayISO={todayISO}
                              onTogglePriorityToday={onTogglePriorityToday}
                              onSetPriorityDate={onSetPriorityDate}
                              onEdit={onEdit}
                              onArchive={onArchive}
                              onDelete={onDelete}
                              onCalendarDownload={onCalendarDownload}
                            />
                          ))
                        ) : (
                          <p className="px-2 py-3 text-center text-xs text-stone-500 dark:text-stone-400">
                            Esta lista está vacía. Puedes añadir intenciones desde la pestaña Listas.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
