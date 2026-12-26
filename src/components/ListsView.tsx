import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  BookHeart,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import type { Intention, StableList, Tag } from '../db/types';
import { getTodayISO } from '../utils/dates';
import { IntentionCard } from './IntentionCard';

interface ListsViewProps {
  tags: Tag[];
  stableLists: StableList[];
  intentions: Intention[];
  searchOpen: boolean;
  onCloseSearch: () => void;
  searchFocusToken: number;
  onCreateList: (name: string, description?: string) => Promise<void>;
  onUpdateList: (id: string, changes: { name?: string; description?: string }) => Promise<void>;
  onReorderList: (id: string, direction: 'up' | 'down') => Promise<void>;
  onDeleteList: (id: string) => Promise<void>;
  onQuickAddItem: (listId: string, title: string) => Promise<void>;
  onOpenFullCreateForList: (listId: string) => void;
  onTogglePriorityToday: (intention: Intention) => void;
  onSetPriorityDate: (intention: Intention, date: string | null) => void;
  onEditIntention: (intention: Intention) => void;
  onArchiveIntention: (intention: Intention) => void;
  onDeleteIntention: (intention: Intention) => void;
  onCalendarDownload: () => void;
}

export function ListsView({
  tags,
  stableLists,
  intentions,
  searchOpen,
  onCloseSearch,
  searchFocusToken,
  onCreateList,
  onUpdateList,
  onReorderList,
  onDeleteList,
  onQuickAddItem,
  onOpenFullCreateForList,
  onTogglePriorityToday,
  onSetPriorityDate,
  onEditIntention,
  onArchiveIntention,
  onDeleteIntention,
  onCalendarDownload,
}: ListsViewProps) {
  const todayISO = getTodayISO();
  const tagsById = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const [expandedListId, setExpandedListId] = useState<string | null>(
    stableLists[0]?.id ?? null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Create new list form
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  // Edit existing list
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  // Delete confirmation
  const [confirmDeleteListId, setConfirmDeleteListId] = useState<string | null>(null);

  // Quick-add input values per list
  const [quickAddValues, setQuickAddValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (searchOpen) {
      const timer = window.setTimeout(() => searchInputRef.current?.focus(), 20);
      return () => window.clearTimeout(timer);
    }
  }, [searchOpen, searchFocusToken]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const listItemsMap = useMemo(() => {
    const active = intentions.filter((item) => item.status === 'active');
    const map = new Map<string, Intention[]>();
    for (const list of stableLists) {
      map.set(
        list.id,
        active
          .filter((item) => item.listIds.includes(list.id))
          .sort((a, b) => a.createdAt - b.createdAt)
      );
    }
    return map;
  }, [intentions, stableLists]);

  const filteredLists = useMemo(() => {
    if (!normalizedQuery) return stableLists;
    return stableLists.filter((list) => {
      const nameHit =
        list.name.toLowerCase().includes(normalizedQuery) ||
        (list.description ?? '').toLowerCase().includes(normalizedQuery);
      const itemHit = (listItemsMap.get(list.id) ?? []).some(
        (item) =>
          item.title.toLowerCase().includes(normalizedQuery) ||
          item.details.toLowerCase().includes(normalizedQuery)
      );
      return nameHit || itemHit;
    });
  }, [stableLists, listItemsMap, normalizedQuery]);

  const handleCreateList = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await onCreateList(newName.trim(), newDesc.trim() || undefined);
    setNewName('');
    setNewDesc('');
    setShowNewForm(false);
  };

  const startEdit = (list: StableList) => {
    setEditingListId(list.id);
    setEditName(list.name);
    setEditDesc(list.description ?? '');
    setConfirmDeleteListId(null);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingListId || !editName.trim()) return;
    await onUpdateList(editingListId, {
      name: editName.trim(),
      description: editDesc.trim(),
    });
    setEditingListId(null);
  };

  const handleQuickAdd = async (e: FormEvent, listId: string) => {
    e.preventDefault();
    const text = (quickAddValues[listId] ?? '').trim();
    if (!text) return;
    await onQuickAddItem(listId, text);
    setQuickAddValues((prev) => ({ ...prev, [listId]: '' }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="hidden font-serif-calm text-2xl tracking-tight text-stone-900 md:block dark:text-stone-100">
            Listas estables
          </h2>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Intenciones permanentes que acompañan tu oración (familia, amigos, difuntos…).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewForm((prev) => !prev)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 text-sm font-medium text-stone-800 shadow-xs transition hover:bg-stone-50 active:scale-95 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800"
        >
          <Plus className="h-4 w-4" />
          <span>Nueva lista</span>
        </button>
      </div>

      {searchOpen && (
        <div className="animate-fade-in-up relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-stone-400" />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar listas o ítems..."
            className="min-h-[46px] w-full rounded-2xl border border-stone-200 bg-white pl-10 pr-12 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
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

      {/* New list inline form */}
      {showNewForm && (
        <form
          onSubmit={handleCreateList}
          className="animate-fade-in-up space-y-3 rounded-2xl border border-amber-200 bg-white p-4 dark:border-amber-800/60 dark:bg-stone-900"
        >
          <div className="space-y-2.5">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nombre de la lista (ej. Parroquia)"
              autoFocus
              required
              className="min-h-[44px] w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Descripción breve (opcional)"
              className="min-h-[44px] w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowNewForm(false);
                setNewName('');
                setNewDesc('');
              }}
              className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!newName.trim()}
              className="min-h-[44px] rounded-xl bg-stone-900 px-4 text-sm font-medium text-stone-50 disabled:opacity-40 dark:bg-amber-500 dark:text-stone-950"
            >
              Crear lista
            </button>
          </div>
        </form>
      )}

      {/* List cards */}
      {filteredLists.length > 0 ? (
        <div className="space-y-3">
          {filteredLists.map((list) => {
            const index = stableLists.findIndex((l) => l.id === list.id);
            const allItems = listItemsMap.get(list.id) ?? [];
            const visibleItems = normalizedQuery
              ? allItems.filter(
                  (item) =>
                    item.title.toLowerCase().includes(normalizedQuery) ||
                    item.details.toLowerCase().includes(normalizedQuery) ||
                    list.name.toLowerCase().includes(normalizedQuery)
                )
              : allItems;
            const isExpanded = expandedListId === list.id || Boolean(normalizedQuery);
            const isEditing = editingListId === list.id;
            const isConfirmingDelete = confirmDeleteListId === list.id;

            return (
              <section
                key={list.id}
                className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white dark:border-stone-800 dark:bg-stone-900"
              >
                {isEditing ? (
                  <form onSubmit={handleSaveEdit} className="space-y-2.5 p-4">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      required
                      autoFocus
                      className="min-h-[44px] w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-sm font-medium text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
                    />
                    <input
                      type="text"
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      placeholder="Descripción opcional"
                      className="min-h-[44px] w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingListId(null)}
                        className="min-h-[44px] rounded-xl px-3.5 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-stone-900 px-4 text-xs font-medium text-stone-50 dark:bg-amber-500 dark:text-stone-950"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Guardar
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-start justify-between gap-2 px-4 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedListId((prev) => (prev === list.id ? null : list.id))
                      }
                      aria-expanded={isExpanded}
                      className="flex min-h-[48px] flex-1 items-center justify-between gap-3 text-left focus:outline-none"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <BookHeart className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          <h3 className="truncate text-[16px] font-medium text-stone-900 dark:text-stone-100">
                            {list.name}
                          </h3>
                          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-500 dark:bg-stone-800 dark:text-stone-400">
                            {allItems.length}
                          </span>
                        </div>
                        {list.description && (
                          <p className="mt-0.5 pl-6 text-xs text-stone-500 dark:text-stone-400">
                            {list.description}
                          </p>
                        )}
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-stone-400 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                )}

                {isExpanded && !isEditing && (
                  <div className="space-y-3 border-t border-stone-100 bg-stone-50/60 p-3.5 dark:border-stone-800 dark:bg-stone-950/40">
                    {/* List management actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onReorderList(list.id, 'up')}
                          disabled={index <= 0}
                          aria-label={`Subir ${list.name}`}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-500 transition hover:bg-stone-200/70 disabled:opacity-30 dark:text-stone-400 dark:hover:bg-stone-800"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onReorderList(list.id, 'down')}
                          disabled={index === stableLists.length - 1}
                          aria-label={`Bajar ${list.name}`}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-500 transition hover:bg-stone-200/70 disabled:opacity-30 dark:text-stone-400 dark:hover:bg-stone-800"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(list)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-stone-600 transition hover:bg-stone-200/70 dark:text-stone-300 dark:hover:bg-stone-800"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Editar lista
                        </button>
                      </div>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] text-rose-600 dark:text-rose-400">
                            ¿Borrar lista e ítems exclusivos?
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteList(list.id);
                              setConfirmDeleteListId(null);
                            }}
                            className="min-h-[44px] rounded-xl bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-700"
                          >
                            Sí
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteListId(null)}
                            className="min-h-[44px] rounded-xl px-2.5 text-xs font-medium text-stone-500 hover:bg-stone-200/60 dark:hover:bg-stone-800"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteListId(list.id)}
                          aria-label={`Eliminar lista ${list.name}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {/* Quick add input */}
                    <form
                      onSubmit={(e) => handleQuickAdd(e, list.id)}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={quickAddValues[list.id] ?? ''}
                        onChange={(e) =>
                          setQuickAddValues((prev) => ({ ...prev, [list.id]: e.target.value }))
                        }
                        placeholder={`Añadir intención a ${list.name}...`}
                        className="min-h-[44px] flex-1 rounded-xl border border-stone-200 bg-white px-3.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                      />
                      <button
                        type="submit"
                        disabled={!(quickAddValues[list.id] ?? '').trim()}
                        aria-label={`Añadir a ${list.name}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-stone-900 text-stone-50 transition hover:bg-stone-800 active:scale-95 disabled:opacity-35 dark:bg-amber-500 dark:text-stone-950"
                      >
                        <Plus className="h-5 w-5" />
                      </button>
                    </form>

                    {/* List items */}
                    {visibleItems.length > 0 ? (
                      <div className="space-y-2">
                        {visibleItems.map((intention) => (
                          <IntentionCard
                            key={intention.id}
                            intention={intention}
                            tagsById={tagsById}
                            todayISO={todayISO}
                            onTogglePriorityToday={onTogglePriorityToday}
                            onSetPriorityDate={onSetPriorityDate}
                            onEdit={onEditIntention}
                            onArchive={onArchiveIntention}
                            onDelete={onDeleteIntention}
                            onCalendarDownload={onCalendarDownload}
                          />
                        ))}
                      </div>
                    ) : (
                      <p className="py-3 text-center text-xs text-stone-500 dark:text-stone-400">
                        Sin intenciones en esta lista todavía.
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenFullCreateForList(list.id)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-xs font-medium text-stone-500 transition hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Añadir con fecha o detalles…</span>
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-stone-200 bg-white/60 px-5 py-10 text-center dark:border-stone-800 dark:bg-stone-900/40">
          <p className="font-serif-calm text-[15px] text-stone-600 dark:text-stone-300">
            {normalizedQuery
              ? 'No se encontraron listas con esa búsqueda.'
              : 'Todavía no tienes listas estables.'}
          </p>
        </div>
      )}
    </div>
  );
}
