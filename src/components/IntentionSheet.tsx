import { BookHeart, Calendar, ChevronDown, Star, X } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import type { Intention, StableList, Tag } from '../db/types';
import type { IntentionInput } from '../hooks/useAppData';
import { TAG_COLORS } from '../utils/colors';
import { formatShortDateEs, getTodayISO } from '../utils/dates';

interface IntentionSheetProps {
  isOpen: boolean;
  editingIntention: Intention | null;
  tags: Tag[];
  stableLists: StableList[];
  defaultTagIds?: string[];
  defaultListIds?: string[];
  onClose: () => void;
  onSave: (input: IntentionInput, editingId?: string) => Promise<void>;
}

export function IntentionSheet({
  isOpen,
  editingIntention,
  tags,
  stableLists,
  defaultTagIds = [],
  defaultListIds = [],
  onClose,
  onSave,
}: IntentionSheetProps) {
  const todayISO = getTodayISO();
  const titleRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [selectedListIds, setSelectedListIds] = useState<string[]>([]);
  const [eventDate, setEventDate] = useState('');
  const [priorityDate, setPriorityDate] = useState('');
  const [showCustomPriority, setShowCustomPriority] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (editingIntention) {
      setTitle(editingIntention.title);
      setDetails(editingIntention.details);
      setShowDetails(Boolean(editingIntention.details.trim()));
      setSelectedTagIds(editingIntention.tagIds);
      setSelectedListIds(editingIntention.listIds);
      setEventDate(editingIntention.eventDate ?? '');
      setPriorityDate(editingIntention.priorityDate ?? '');
      setShowCustomPriority(
        Boolean(editingIntention.priorityDate && editingIntention.priorityDate !== todayISO)
      );
    } else {
      setTitle('');
      setDetails('');
      setShowDetails(false);
      setSelectedTagIds(defaultTagIds);
      setSelectedListIds(defaultListIds);
      setEventDate('');
      setPriorityDate('');
      setShowCustomPriority(false);
    }

    const timer = window.setTimeout(() => {
      titleRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingIntention]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isPriorityToday = priorityDate === todayISO;

  const toggleTag = (id: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleList = (id: string) => {
    setSelectedListIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleTogglePriorityToday = () => {
    if (isPriorityToday) {
      setPriorityDate('');
    } else {
      setPriorityDate(todayISO);
      setShowCustomPriority(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || saving) return;

    setSaving(true);
    try {
      await onSave(
        {
          title: trimmed,
          details: details.trim(),
          eventDate: eventDate || null,
          priorityDate: priorityDate || null,
          tagIds: selectedTagIds,
          listIds: selectedListIds,
        },
        editingIntention?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="intention-sheet-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      {/* Sheet / Modal */}
      <form
        onSubmit={handleSubmit}
        className="animate-sheet-up relative z-10 max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-stone-200 bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl md:max-w-lg md:rounded-2xl md:p-6 dark:border-stone-800 dark:bg-stone-900"
      >
        {/* Mobile grab handle */}
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-stone-300 md:hidden dark:bg-stone-700" />

        <div className="mb-3 flex items-center justify-between gap-2">
          <h2
            id="intention-sheet-title"
            className="font-serif-calm text-lg text-stone-900 dark:text-stone-100"
          >
            {editingIntention ? 'Editar intención' : 'Nueva intención'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex min-h-[44px] min-w-[44px] -mr-2 items-center justify-center rounded-xl text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 dark:text-stone-500 dark:hover:bg-stone-800 dark:hover:text-stone-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Title (auto-focus, Enter saves immediately) */}
        <input
          ref={titleRef}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="¿Por quién o qué quieres rezar?"
          required
          autoComplete="off"
          enterKeyHint="done"
          className="min-h-[48px] w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 text-base font-medium text-stone-900 placeholder:font-normal placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-stone-700 dark:bg-stone-950/60 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:bg-stone-950"
        />

        {/* Quick 1-click options */}
        <div className="mt-4 space-y-4">
          {/* Tags multiselect */}
          {tags.length > 0 && (
            <div>
              <span className="mb-1.5 block text-xs font-medium text-stone-500 dark:text-stone-400">
                Etiquetas / Momentos
              </span>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => {
                  const selected = selectedTagIds.includes(tag.id);
                  const color = TAG_COLORS[tag.color] ?? TAG_COLORS.stone;
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition active:scale-95 ${
                        selected ? color.pillSelected : color.pillSubtle
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${selected ? 'bg-current opacity-80' : color.dot}`}
                      />
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Priority & Event Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-stone-500 dark:text-stone-400">
                Prioridad
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleTogglePriorityToday}
                  className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition active:scale-95 ${
                    isPriorityToday
                      ? 'border-amber-500 bg-amber-50 text-amber-800 dark:border-amber-500/80 dark:bg-amber-950/50 dark:text-amber-300'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800/70 dark:text-stone-200 dark:hover:bg-stone-800'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${isPriorityToday ? 'fill-current' : ''}`} />
                  <span>{isPriorityToday ? 'Prioridad hoy' : 'Priorizar hoy'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCustomPriority((prev) => !prev)}
                  title="Elegir otro día"
                  className={`inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border px-3 text-xs font-medium transition active:scale-95 ${
                    priorityDate && !isPriorityToday
                      ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/50 dark:text-amber-300'
                      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800/70 dark:text-stone-300 dark:hover:bg-stone-800'
                  }`}
                >
                  {priorityDate && !isPriorityToday ? formatShortDateEs(priorityDate) : 'Otro día'}
                </button>
              </div>
              {showCustomPriority && (
                <div className="flex items-center gap-1.5 pt-1">
                  <input
                    type="date"
                    value={priorityDate}
                    onChange={(e) => setPriorityDate(e.target.value)}
                    aria-label="Fecha de prioridad"
                    className="min-h-[44px] flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
                  />
                  {priorityDate && (
                    <button
                      type="button"
                      onClick={() => setPriorityDate('')}
                      aria-label="Quitar prioridad"
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="intention-event-date"
                className="flex items-center gap-1.5 text-xs font-medium text-stone-500 dark:text-stone-400"
              >
                <Calendar className="h-3.5 w-3.5" />
                Fecha de evento (opcional)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="intention-event-date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="min-h-[44px] flex-1 rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-900 focus:border-indigo-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800/70 dark:text-stone-100"
                />
                {eventDate && (
                  <button
                    type="button"
                    onClick={() => setEventDate('')}
                    aria-label="Quitar fecha de evento"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Stable lists selector */}
          {stableLists.length > 0 && (
            <div>
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-stone-500 dark:text-stone-400">
                <BookHeart className="h-3.5 w-3.5" />
                Listas estables (opcional)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {stableLists.map((list) => {
                  const selected = selectedListIds.includes(list.id);
                  return (
                    <button
                      key={list.id}
                      type="button"
                      onClick={() => toggleList(list.id)}
                      className={`inline-flex min-h-[44px] items-center rounded-xl border px-3.5 text-xs font-medium transition active:scale-95 ${
                        selected
                          ? 'border-stone-900 bg-stone-900 text-stone-50 dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800/70 dark:text-stone-200 dark:hover:bg-stone-800'
                      }`}
                    >
                      {list.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Expandable details */}
          <div>
            {!showDetails ? (
              <button
                type="button"
                onClick={() => setShowDetails(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-xs font-medium text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-200"
              >
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Añadir detalles u observaciones</span>
              </button>
            ) : (
              <div className="space-y-1.5">
                <label
                  htmlFor="intention-details"
                  className="block text-xs font-medium text-stone-500 dark:text-stone-400"
                >
                  Detalles / observaciones
                </label>
                <textarea
                  id="intention-details"
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Contexto, nombre completo, motivo concreto..."
                  className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-stone-700 dark:bg-stone-950/60 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:bg-stone-950"
                />
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-5 flex items-center justify-end gap-2 border-t border-stone-100 pt-4 dark:border-stone-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-stone-600 transition hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!title.trim() || saving}
            className="min-h-[44px] rounded-xl bg-stone-900 px-5 text-sm font-medium text-stone-50 shadow-sm transition hover:bg-stone-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
          >
            {editingIntention ? 'Guardar cambios' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  );
}
