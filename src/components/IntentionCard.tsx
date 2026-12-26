import {
  Archive,
  Calendar,
  CalendarPlus,
  ChevronDown,
  Download,
  ExternalLink,
  Pencil,
  Star,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type { Intention, Tag } from '../db/types';
import {
  buildGoogleCalendarUrl,
  buildIcsForIntention,
  downloadIcsFile,
  slugifyFilename,
} from '../utils/calendar';
import { TAG_COLORS } from '../utils/colors';
import { formatShortDateEs, getEventBadgeInfo } from '../utils/dates';

interface IntentionCardProps {
  intention: Intention;
  tagsById: Map<string, Tag>;
  todayISO: string;
  showQuickArchiveForPast?: boolean;
  onTogglePriorityToday: (intention: Intention) => void;
  onSetPriorityDate: (intention: Intention, date: string | null) => void;
  onEdit: (intention: Intention) => void;
  onArchive: (intention: Intention) => void;
  onDelete: (intention: Intention) => void;
  onCalendarDownload?: () => void;
}

export function IntentionCard({
  intention,
  tagsById,
  todayISO,
  showQuickArchiveForPast = false,
  onTogglePriorityToday,
  onSetPriorityDate,
  onEdit,
  onArchive,
  onDelete,
  onCalendarDownload,
}: IntentionCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showCalendarOptions, setShowCalendarOptions] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isPriorityToday = intention.priorityDate === todayISO;
  const hasFuturePriority =
    intention.priorityDate !== null && intention.priorityDate > todayISO;
  const eventInfo = intention.eventDate
    ? getEventBadgeInfo(intention.eventDate, todayISO)
    : null;
  const isPastEvent = eventInfo?.tone === 'past';

  const resolvedTags = intention.tagIds
    .map((id) => tagsById.get(id))
    .filter((tag): tag is Tag => tag !== undefined);

  const handleToggleExpand = () => {
    setExpanded((prev) => {
      if (prev) {
        setShowDatePicker(false);
        setShowCalendarOptions(false);
        setConfirmDelete(false);
      }
      return !prev;
    });
  };

  const handleDownloadIcs = () => {
    const ics = buildIcsForIntention(intention, true);
    const filename = `intencion-${slugifyFilename(intention.title)}-${intention.eventDate}.ics`;
    downloadIcsFile(ics, filename);
    onCalendarDownload?.();
  };

  const showBadges =
    isPriorityToday || hasFuturePriority || eventInfo !== null || resolvedTags.length > 0;

  return (
    <article
      className={`rounded-2xl border bg-white transition-colors dark:bg-stone-900 ${
        isPriorityToday
          ? 'border-amber-300/80 dark:border-amber-700/60'
          : eventInfo?.tone === 'today'
            ? 'border-amber-200 dark:border-amber-800/60'
            : 'border-stone-200/80 dark:border-stone-800'
      }`}
    >
      {/* Collapsed Header Row */}
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={handleToggleExpand}
          aria-expanded={expanded}
          className="flex min-h-[52px] flex-1 flex-col justify-center gap-2 rounded-2xl px-4 py-3.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-[15.5px] font-medium leading-snug text-stone-900 dark:text-stone-100">
              {intention.title}
            </h3>
            <ChevronDown
              className={`mt-0.5 h-4 w-4 shrink-0 text-stone-400 transition-transform duration-200 dark:text-stone-500 ${
                expanded ? 'rotate-180' : ''
              }`}
            />
          </div>

          {showBadges && (
            <div className="flex flex-wrap items-center gap-1.5">
              {isPriorityToday && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11.5px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                  <Star className="h-3 w-3 fill-current" />
                  Prioridad hoy
                </span>
              )}

              {eventInfo && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${
                    eventInfo.tone === 'today'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                      : eventInfo.tone === 'upcoming'
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400'
                  }`}
                >
                  <Calendar className="h-3 w-3" />
                  {eventInfo.label}
                  {intention.eventDate && (
                    <span className="opacity-75">· {formatShortDateEs(intention.eventDate)}</span>
                  )}
                </span>
              )}

              {hasFuturePriority && intention.priorityDate && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11.5px] font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                  Fijada {formatShortDateEs(intention.priorityDate)}
                </span>
              )}

              {resolvedTags.map((tag) => {
                const color = TAG_COLORS[tag.color] ?? TAG_COLORS.stone;
                return (
                  <span
                    key={tag.id}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${color.pillSubtle}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${color.dot}`} />
                    {tag.name}
                  </span>
                );
              })}
            </div>
          )}
        </button>

        {showQuickArchiveForPast && isPastEvent && !expanded && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onArchive(intention);
            }}
            title="Archivar intención pasada"
            className="mr-2 mt-2.5 flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 active:scale-95 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700 dark:hover:text-stone-100"
          >
            <Archive className="h-3.5 w-3.5" />
            <span>Archivar</span>
          </button>
        )}
      </div>

      {/* Expandable Details & Quick Actions */}
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-3 border-t border-stone-100 px-4 pb-3.5 pt-3 dark:border-stone-800/80">
            {intention.details.trim() ? (
              <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-stone-600 dark:text-stone-300">
                {intention.details}
              </p>
            ) : (
              <p className="text-xs italic text-stone-400 dark:text-stone-500">
                Sin observaciones adicionales.
              </p>
            )}

            {/* Inline Priority Date Picker */}
            {showDatePicker && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-stone-50 p-2.5 dark:bg-stone-800/60">
                <label className="text-xs font-medium text-stone-600 dark:text-stone-300">
                  Fijar para el día:
                </label>
                <input
                  type="date"
                  value={intention.priorityDate ?? ''}
                  onChange={(e) => {
                    onSetPriorityDate(intention, e.target.value || null);
                    setShowDatePicker(false);
                  }}
                  className="min-h-[44px] flex-1 rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
                {intention.priorityDate && (
                  <button
                    type="button"
                    onClick={() => {
                      onSetPriorityDate(intention, null);
                      setShowDatePicker(false);
                    }}
                    className="min-h-[44px] rounded-xl px-3 text-xs font-medium text-stone-600 hover:bg-stone-200/70 dark:text-stone-300 dark:hover:bg-stone-700"
                  >
                    Quitar
                  </button>
                )}
              </div>
            )}

            {/* Inline Calendar Options */}
            {showCalendarOptions && intention.eventDate && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-indigo-50/60 p-2.5 dark:bg-indigo-950/30">
                <a
                  href={buildGoogleCalendarUrl(intention)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-3.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-50 dark:border-indigo-800/70 dark:bg-stone-900 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Google Calendar</span>
                </a>
                <button
                  type="button"
                  onClick={handleDownloadIcs}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-3.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-50 dark:border-indigo-800/70 dark:bg-stone-900 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Descargar .ics</span>
                </button>
              </div>
            )}

            {/* Quick Action Bar */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => onTogglePriorityToday(intention)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition active:scale-95 ${
                  isPriorityToday
                    ? 'bg-amber-100 text-amber-800 hover:bg-amber-200/80 dark:bg-amber-900/50 dark:text-amber-200 dark:hover:bg-amber-900/70'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200/70 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${isPriorityToday ? 'fill-current' : ''}`} />
                <span>{isPriorityToday ? 'Quitar hoy' : 'Priorizar hoy'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowDatePicker((prev) => !prev)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-stone-100 px-3 text-xs font-medium text-stone-700 transition hover:bg-stone-200/70 active:scale-95 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>Elegir día</span>
              </button>

              {intention.eventDate && (
                <button
                  type="button"
                  onClick={() => setShowCalendarOptions((prev) => !prev)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition active:scale-95 ${
                    showCalendarOptions
                      ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200/70 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700'
                  }`}
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  <span>Calendario</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onEdit(intention)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-stone-100 px-3 text-xs font-medium text-stone-700 transition hover:bg-stone-200/70 active:scale-95 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Editar</span>
              </button>

              <button
                type="button"
                onClick={() => onArchive(intention)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-stone-100 px-3 text-xs font-medium text-stone-700 transition hover:bg-stone-200/70 active:scale-95 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
              >
                <Archive className="h-3.5 w-3.5" />
                <span>Archivar</span>
              </button>

              {confirmDelete ? (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onDelete(intention)}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-rose-600 px-3 text-xs font-medium text-white transition hover:bg-rose-700 active:scale-95"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="inline-flex min-h-[44px] items-center rounded-xl px-2.5 text-xs font-medium text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label="Eliminar intención"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-400 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95 dark:text-stone-500 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
