import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CalendarArrowDown,
  Check,
  Download,
  Minus,
  Monitor,
  Moon,
  Pencil,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, useMemo, useRef, useState } from 'react';
import type { Intention, Settings, Tag, TagColor, ThemePreference } from '../db/types';
import {
  type BackupPayload,
  exportBackupJson,
  importBackup,
  parseAndValidateBackup,
} from '../utils/backup';
import { buildIcsForIntentions, downloadIcsFile } from '../utils/calendar';
import { TAG_COLOR_KEYS, TAG_COLORS } from '../utils/colors';
import { getTodayISO, isValidISODate } from '../utils/dates';

interface SettingsViewProps {
  tags: Tag[];
  intentions: Intention[];
  settings: Settings;
  onUpdateSettings: (partial: Partial<Omit<Settings, 'id'>>) => Promise<void>;
  onCreateTag: (name: string, color: TagColor) => Promise<void>;
  onUpdateTag: (id: string, changes: { name?: string; color?: TagColor }) => Promise<void>;
  onReorderTag: (id: string, direction: 'up' | 'down') => Promise<void>;
  onDeleteTag: (id: string) => Promise<void>;
  onClearSamples: () => Promise<number>;
  onNotify: (message: string) => void;
}

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Oscuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
];

export function SettingsView({
  tags,
  intentions,
  settings,
  onUpdateSettings,
  onCreateTag,
  onUpdateTag,
  onReorderTag,
  onDeleteTag,
  onClearSamples,
  onNotify,
}: SettingsViewProps) {
  // Tag creation state
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState<TagColor>('amber');

  // Tag editing state
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [editTagName, setEditTagName] = useState('');
  const [editTagColor, setEditTagColor] = useState<TagColor>('stone');
  const [confirmDeleteTagId, setConfirmDeleteTagId] = useState<string | null>(null);

  // Backup import state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingBackup, setPendingBackup] = useState<BackupPayload | null>(null);

  // Sample data confirmation
  const [confirmClearSamples, setConfirmClearSamples] = useState(false);

  const datedActiveIntentions = useMemo(
    () =>
      intentions.filter(
        (item) =>
          item.status === 'active' &&
          item.eventDate !== null &&
          isValidISODate(item.eventDate)
      ),
    [intentions]
  );

  const sampleCount = useMemo(
    () => intentions.filter((item) => item.isSample === true).length,
    [intentions]
  );

  const handleThresholdChange = (delta: number) => {
    const next = Math.min(30, Math.max(0, settings.upcomingDaysThreshold + delta));
    onUpdateSettings({ upcomingDaysThreshold: next });
  };

  const handleExportAllIcs = () => {
    if (datedActiveIntentions.length === 0) return;
    const ics = buildIcsForIntentions(datedActiveIntentions, true);
    downloadIcsFile(ics, `intenciones-fechas-${getTodayISO()}.ics`);
    onNotify(`Exportadas ${datedActiveIntentions.length} intenciones con fecha (.ics).`);
  };

  const handleCreateTag = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    await onCreateTag(newTagName.trim(), newTagColor);
    setNewTagName('');
    onNotify('Etiqueta creada.');
  };

  const startEditTag = (tag: Tag) => {
    setEditingTagId(tag.id);
    setEditTagName(tag.name);
    setEditTagColor(tag.color);
    setConfirmDeleteTagId(null);
  };

  const handleSaveTagEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingTagId || !editTagName.trim()) return;
    await onUpdateTag(editingTagId, {
      name: editTagName.trim(),
      color: editTagColor,
    });
    setEditingTagId(null);
    onNotify('Etiqueta actualizada.');
  };

  const handleExportJson = async () => {
    await exportBackupJson();
    onNotify('Respaldo JSON descargado.');
  };

  const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setPendingBackup(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseAndValidateBackup(text);
      if (!result.ok) {
        setImportError(result.error);
        return;
      }
      setPendingBackup(result.payload);
    } catch {
      setImportError('No se pudo leer el archivo seleccionado.');
    }
  };

  const handleConfirmImport = async (mode: 'merge' | 'replace') => {
    if (!pendingBackup) return;
    await importBackup(pendingBackup, mode);
    setPendingBackup(null);
    onNotify(
      mode === 'replace'
        ? 'Respaldo restaurado (datos reemplazados).'
        : 'Respaldo fusionado con tus datos actuales.'
    );
  };

  const handleClearSamples = async () => {
    const removed = await onClearSamples();
    setConfirmClearSamples(false);
    onNotify(
      removed > 0
        ? `Se borraron ${removed} intenciones de ejemplo.`
        : 'No había datos de ejemplo.'
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="hidden font-serif-calm text-2xl tracking-tight text-stone-900 md:block dark:text-stone-100">
          Ajustes
        </h2>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Todo se guarda localmente en tu navegador (IndexedDB), 100% offline.
        </p>
      </div>

      {/* 1. Apariencia */}
      <section className="space-y-3 rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Apariencia</h3>
        <div
          role="radiogroup"
          aria-label="Tema de la aplicación"
          className="grid grid-cols-3 gap-2 rounded-xl bg-stone-100 p-1 dark:bg-stone-950"
        >
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
            const active = settings.theme === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onUpdateSettings({ theme: value })}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg text-xs font-medium transition ${
                  active
                    ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-800 dark:text-stone-100'
                    : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Oración y Calendario */}
      <section className="space-y-4 rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
          Fechas y calendario
        </h3>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-stone-800 dark:text-stone-200">
              Días de aviso previo
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Antelación con la que las intenciones con fecha aparecen arriba en «Orar».
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleThresholdChange(-1)}
              disabled={settings.upcomingDaysThreshold <= 0}
              aria-label="Reducir días"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 transition hover:bg-stone-100 disabled:opacity-35 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-[3.2rem] text-center text-sm font-semibold tabular-nums text-stone-900 dark:text-stone-100">
              {settings.upcomingDaysThreshold} {settings.upcomingDaysThreshold === 1 ? 'día' : 'días'}
            </span>
            <button
              type="button"
              onClick={() => handleThresholdChange(1)}
              disabled={settings.upcomingDaysThreshold >= 30}
              aria-label="Aumentar días"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 transition hover:bg-stone-100 disabled:opacity-35 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="border-t border-stone-100 pt-4 dark:border-stone-800">
          <button
            type="button"
            onClick={handleExportAllIcs}
            disabled={datedActiveIntentions.length === 0}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 text-sm font-medium text-indigo-800 transition hover:bg-indigo-100/80 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 dark:border-indigo-800/60 dark:bg-indigo-950/40 dark:text-indigo-200 dark:hover:bg-indigo-950/70"
          >
            <CalendarArrowDown className="h-4 w-4" />
            <span>
              Exportar todas las intenciones con fecha (.ics) · {datedActiveIntentions.length}
            </span>
          </button>
        </div>
      </section>

      {/* 3. Etiquetas / Momentos */}
      <section className="space-y-4 rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 dark:border-stone-800 dark:bg-stone-900">
        <div>
          <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
            Etiquetas / Momentos
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Personaliza el orden, el nombre y el color de los contextos de oración.
          </p>
        </div>

        <div className="space-y-2">
          {tags.map((tag, index) => {
            const color = TAG_COLORS[tag.color] ?? TAG_COLORS.stone;
            const isEditing = editingTagId === tag.id;
            const isConfirmingDelete = confirmDeleteTagId === tag.id;

            return (
              <div
                key={tag.id}
                className="rounded-xl border border-stone-200/70 bg-stone-50/60 p-2.5 dark:border-stone-800 dark:bg-stone-950/40"
              >
                {isEditing ? (
                  <form onSubmit={handleSaveTagEdit} className="space-y-2.5">
                    <input
                      type="text"
                      value={editTagName}
                      onChange={(e) => setEditTagName(e.target.value)}
                      autoFocus
                      required
                      className="min-h-[44px] w-full rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      {TAG_COLOR_KEYS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setEditTagColor(c)}
                          title={TAG_COLORS[c].label}
                          aria-label={TAG_COLORS[c].label}
                          className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                            editTagColor === c
                              ? `border-stone-900 ring-2 ring-offset-2 ${TAG_COLORS[c].ring} dark:border-stone-100 dark:ring-offset-stone-900`
                              : 'border-transparent hover:scale-105'
                          }`}
                        >
                          <span className={`h-5 w-5 rounded-full ${TAG_COLORS[c].dot}`} />
                        </button>
                      ))}
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingTagId(null)}
                        className="min-h-[44px] rounded-xl px-3 text-xs font-medium text-stone-600 hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-stone-800"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-stone-900 px-3.5 text-xs font-medium text-stone-50 dark:bg-amber-500 dark:text-stone-950"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Guardar
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5 pl-1.5">
                      <span className={`h-3 w-3 shrink-0 rounded-full ${color.dot}`} />
                      <span className="truncate text-sm font-medium text-stone-800 dark:text-stone-200">
                        {tag.name}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onReorderTag(tag.id, 'up')}
                        disabled={index === 0}
                        aria-label={`Subir ${tag.name}`}
                        className="flex min-h-[44px] min-w-[40px] items-center justify-center rounded-xl text-stone-400 transition hover:bg-stone-200/70 hover:text-stone-700 disabled:opacity-25 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onReorderTag(tag.id, 'down')}
                        disabled={index === tags.length - 1}
                        aria-label={`Bajar ${tag.name}`}
                        className="flex min-h-[44px] min-w-[40px] items-center justify-center rounded-xl text-stone-400 transition hover:bg-stone-200/70 hover:text-stone-700 disabled:opacity-25 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditTag(tag)}
                        aria-label={`Editar ${tag.name}`}
                        className="flex min-h-[44px] min-w-[40px] items-center justify-center rounded-xl text-stone-400 transition hover:bg-stone-200/70 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      {isConfirmingDelete ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteTag(tag.id);
                            setConfirmDeleteTagId(null);
                            onNotify('Etiqueta eliminada.');
                          }}
                          className="min-h-[44px] rounded-xl bg-rose-600 px-2.5 text-xs font-medium text-white"
                        >
                          Borrar
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTagId(tag.id)}
                          aria-label={`Eliminar ${tag.name}`}
                          className="flex min-h-[44px] min-w-[40px] items-center justify-center rounded-xl text-stone-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Add new tag form */}
        <form
          onSubmit={handleCreateTag}
          className="space-y-3 border-t border-stone-100 pt-4 dark:border-stone-800"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="Nueva etiqueta (ej. Rosario)"
              className="min-h-[44px] flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
            />
            <button
              type="submit"
              disabled={!newTagName.trim()}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-stone-900 px-4 text-xs font-medium text-stone-50 transition hover:bg-stone-800 disabled:opacity-35 dark:bg-amber-500 dark:text-stone-950"
            >
              <Plus className="h-4 w-4" />
              <span>Añadir</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {TAG_COLOR_KEYS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setNewTagColor(c)}
                title={TAG_COLORS[c].label}
                aria-label={`Color ${TAG_COLORS[c].label}`}
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                  newTagColor === c
                    ? `border-stone-900 ring-2 ring-offset-2 ${TAG_COLORS[c].ring} dark:border-stone-100 dark:ring-offset-stone-900`
                    : 'border-transparent hover:scale-105'
                }`}
              >
                <span className={`h-5 w-5 rounded-full ${TAG_COLORS[c].dot}`} />
              </button>
            ))}
          </div>
        </form>
      </section>

      {/* 4. Respaldo JSON */}
      <section className="space-y-4 rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 dark:border-stone-800 dark:bg-stone-900">
        <div>
          <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
            Respaldo local (JSON)
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Exporta o restaura tus intenciones, etiquetas y listas entre dispositivos.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 text-sm font-medium text-stone-800 transition hover:bg-stone-100 active:scale-[0.99] dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700"
          >
            <Download className="h-4 w-4" />
            <span>Exportar JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 text-sm font-medium text-stone-800 transition hover:bg-stone-100 active:scale-[0.99] dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700"
          >
            <Upload className="h-4 w-4" />
            <span>Importar JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileSelected}
            className="hidden"
          />
        </div>

        {importError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{importError}</span>
          </div>
        )}

        {pendingBackup && (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-800/60 dark:bg-amber-950/30">
            <p className="text-xs font-medium text-amber-900 dark:text-amber-200">
              Respaldo válido detectado: {pendingBackup.data.intentions.length} intenciones,{' '}
              {pendingBackup.data.tags.length} etiquetas y {pendingBackup.data.stableLists.length}{' '}
              listas estables.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleConfirmImport('merge')}
                className="min-h-[44px] flex-1 rounded-xl bg-stone-900 px-3.5 text-xs font-medium text-stone-50 transition hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900"
              >
                Fusionar con actuales
              </button>
              <button
                type="button"
                onClick={() => handleConfirmImport('replace')}
                className="min-h-[44px] flex-1 rounded-xl bg-amber-600 px-3.5 text-xs font-medium text-white transition hover:bg-amber-700"
              >
                Reemplazar todo
              </button>
              <button
                type="button"
                onClick={() => setPendingBackup(null)}
                className="min-h-[44px] rounded-xl px-3 text-xs font-medium text-stone-600 hover:bg-stone-200/70 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 5. Datos de ejemplo */}
      <section className="space-y-3 rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-stone-900 dark:text-stone-100">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Datos de ejemplo
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {sampleCount > 0
                ? `Hay ${sampleCount} intenciones de ejemplo precargadas. Tus etiquetas y listas se conservarán.`
                : 'No quedan datos de ejemplo en la base de datos.'}
            </p>
          </div>
        </div>

        {confirmClearSamples ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleClearSamples}
              className="min-h-[44px] rounded-xl bg-rose-600 px-4 text-xs font-medium text-white hover:bg-rose-700"
            >
              Confirmar borrado ({sampleCount})
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearSamples(false)}
              className="min-h-[44px] rounded-xl px-3 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={sampleCount === 0}
            onClick={() => setConfirmClearSamples(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 text-xs font-medium text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          >
            <Trash2 className="h-4 w-4" />
            <span>Borrar datos de ejemplo</span>
          </button>
        )}
      </section>
    </div>
  );
}
