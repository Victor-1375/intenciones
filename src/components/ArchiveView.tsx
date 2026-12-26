import { Archive, Calendar, ChevronDown, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Intention, Tag } from '../db/types';
import { TAG_COLORS } from '../utils/colors';
import { formatShortDateEs, formatTimestampDateEs } from '../utils/dates';

interface ArchiveViewProps {
  tags: Tag[];
  intentions: Intention[];
  searchFocusToken: number;
  onRestore: (intention: Intention) => void;
  onDelete: (intention: Intention) => void;
}

export function ArchiveView({
  tags,
  intentions,
  searchFocusToken,
  onRestore,
  onDelete,
}: ArchiveViewProps) {
  const tagsById = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchFocusToken > 0) {
      searchInputRef.current?.focus();
    }
  }, [searchFocusToken]);

  const archived = useMemo(() => {
    const q = query.trim().toLowerCase();
    return intentions
      .filter((item) => item.status === 'archived')
      .filter((item) => {
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.details.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.archivedAt ?? b.createdAt) - (a.archivedAt ?? a.createdAt));
  }, [intentions, query]);

  const totalArchived = useMemo(
    () => intentions.filter((item) => item.status === 'archived').length,
    [intentions]
  );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="hidden font-serif-calm text-2xl tracking-tight text-stone-900 md:block dark:text-stone-100">
          Archivo
        </h2>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Memoria agradecida de intenciones ya rezadas o cerradas ({totalArchived}).
        </p>
      </div>

      {/* Search bar */}
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-stone-400" />
        <input
          ref={searchInputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar en el archivo…"
          className="min-h-[46px] w-full rounded-2xl border border-stone-200 bg-white pl-10 pr-12 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:placeholder:text-stone-500"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Limpiar búsqueda"
            className="absolute right-1 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {archived.length > 0 ? (
        <div className="space-y-2.5">
          {archived.map((item) => {
            const expanded = expandedId === item.id;
            const confirming = confirmDeleteId === item.id;
            const resolvedTags = item.tagIds
              .map((id) => tagsById.get(id))
              .filter((tag): tag is Tag => tag !== undefined);

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-stone-200/80 bg-white dark:border-stone-800 dark:bg-stone-900"
              >
                <button
                  type="button"
                  onClick={() => {
                    setExpandedId((prev) => (prev === item.id ? null : item.id));
                    setConfirmDeleteId(null);
                  }}
                  aria-expanded={expanded}
                  className="flex min-h-[52px] w-full flex-col gap-2 rounded-2xl px-4 py-3.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-[15px] font-medium leading-snug text-stone-800 dark:text-stone-200">
                      {item.title}
                    </h3>
                    <ChevronDown
                      className={`mt-0.5 h-4 w-4 shrink-0 text-stone-400 transition-transform duration-200 ${
                        expanded ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-stone-500 dark:text-stone-400">
                    <span className="inline-flex items-center gap-1">
                      <Archive className="h-3 w-3" />
                      Archivada {formatTimestampDateEs(item.archivedAt ?? item.createdAt)}
                    </span>
                    {item.eventDate && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 dark:bg-stone-800">
                        <Calendar className="h-3 w-3" />
                        {formatShortDateEs(item.eventDate)}
                      </span>
                    )}
                    {resolvedTags.map((tag) => {
                      const color = TAG_COLORS[tag.color] ?? TAG_COLORS.stone;
                      return (
                        <span
                          key={tag.id}
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium opacity-80 ${color.pillSubtle}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${color.dot}`} />
                          {tag.name}
                        </span>
                      );
                    })}
                  </div>
                </button>

                {expanded && item.details.trim() && (
                  <div className="border-t border-stone-100 px-4 pt-3 text-sm leading-relaxed text-stone-600 dark:border-stone-800 dark:text-stone-300">
                    <p className="whitespace-pre-wrap">{item.details}</p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 px-3 py-2 dark:border-stone-800/70">
                  <button
                    type="button"
                    onClick={() => onRestore(item)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-stone-100 px-3.5 text-xs font-medium text-stone-700 transition hover:bg-stone-200/80 active:scale-95 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restaurar</span>
                  </button>

                  {confirming ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(item);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[44px] rounded-xl bg-rose-600 px-3.5 text-xs font-medium text-white transition hover:bg-rose-700"
                      >
                        Eliminar definitivo
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[44px] rounded-xl px-2.5 text-xs font-medium text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-stone-500 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95 dark:text-stone-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Eliminar</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-stone-200 bg-white/60 px-5 py-12 text-center dark:border-stone-800 dark:bg-stone-900/40">
          <Archive className="mx-auto mb-2 h-6 w-6 text-stone-300 dark:text-stone-600" />
          <p className="font-serif-calm text-[15px] text-stone-600 dark:text-stone-300">
            {query.trim()
              ? 'No hay intenciones archivadas que coincidan.'
              : 'Tu archivo está vacío por ahora.'}
          </p>
        </div>
      )}
    </div>
  );
}
