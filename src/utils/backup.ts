import { db } from '../db/database';
import { DEFAULT_SETTINGS } from '../db/seed';
import {
  SETTINGS_ID,
  type Intention,
  type Settings,
  type StableList,
  type Tag,
  type TagColor,
  type ThemePreference,
} from '../db/types';
import { getTodayISO, isValidISODate } from './dates';

const VALID_TAG_COLORS = new Set<TagColor>([
  'amber',
  'indigo',
  'stone',
  'emerald',
  'rose',
  'sky',
  'violet',
]);

const VALID_THEMES = new Set<ThemePreference>(['light', 'dark', 'system']);

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  data: {
    tags: Tag[];
    stableLists: StableList[];
    intentions: Intention[];
    settings: Settings;
  };
}

export async function exportBackupJson(): Promise<void> {
  const [tags, stableLists, intentions, storedSettings] = await Promise.all([
    db.tags.orderBy('order').toArray(),
    db.stableLists.orderBy('order').toArray(),
    db.intentions.toArray(),
    db.settings.get(SETTINGS_ID),
  ]);

  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      tags,
      stableLists,
      intentions,
      settings: storedSettings ?? DEFAULT_SETTINGS,
    },
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `intenciones-respaldo-${getTodayISO()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function parseAndValidateBackup(
  rawText: string
): { ok: true; payload: BackupPayload } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'El archivo no contiene JSON válido.' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Estructura de respaldo inválida.' };
  }

  if (parsed.version !== 1) {
    return {
      ok: false,
      error: 'Versión de respaldo no compatible (se esperaba versión 1).',
    };
  }

  if (!isRecord(parsed.data)) {
    return { ok: false, error: 'Falta el bloque "data" en el respaldo.' };
  }

  const { tags, stableLists, intentions, settings } = parsed.data;

  if (!Array.isArray(tags) || !Array.isArray(stableLists) || !Array.isArray(intentions)) {
    return {
      ok: false,
      error: 'El respaldo debe incluir listas válidas de etiquetas, listas estables e intenciones.',
    };
  }

  const validatedTags: Tag[] = [];
  for (let i = 0; i < tags.length; i++) {
    const item = tags[i];
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      !item.id.trim() ||
      typeof item.name !== 'string' ||
      !item.name.trim()
    ) {
      return { ok: false, error: `Etiqueta inválida en la posición ${i + 1}.` };
    }
    const color: TagColor =
      typeof item.color === 'string' && VALID_TAG_COLORS.has(item.color as TagColor)
        ? (item.color as TagColor)
        : 'stone';
    const order = typeof item.order === 'number' && Number.isFinite(item.order) ? item.order : i;
    validatedTags.push({
      id: item.id,
      name: item.name.trim(),
      color,
      order,
    });
  }

  const validatedLists: StableList[] = [];
  for (let i = 0; i < stableLists.length; i++) {
    const item = stableLists[i];
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      !item.id.trim() ||
      typeof item.name !== 'string' ||
      !item.name.trim()
    ) {
      return { ok: false, error: `Lista estable inválida en la posición ${i + 1}.` };
    }
    const order = typeof item.order === 'number' && Number.isFinite(item.order) ? item.order : i;
    validatedLists.push({
      id: item.id,
      name: item.name.trim(),
      description: typeof item.description === 'string' ? item.description.trim() : undefined,
      order,
    });
  }

  const validatedIntentions: Intention[] = [];
  for (let i = 0; i < intentions.length; i++) {
    const item = intentions[i];
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      !item.id.trim() ||
      typeof item.title !== 'string' ||
      !item.title.trim()
    ) {
      return { ok: false, error: `Intención inválida en la posición ${i + 1}.` };
    }

    if (item.status !== 'active' && item.status !== 'archived') {
      return { ok: false, error: `Estado inválido en la intención "${item.title}".` };
    }

    if (item.eventDate !== null && item.eventDate !== undefined && !isValidISODate(item.eventDate)) {
      return {
        ok: false,
        error: `Fecha de evento inválida en la intención "${item.title}".`,
      };
    }

    if (
      item.priorityDate !== null &&
      item.priorityDate !== undefined &&
      !isValidISODate(item.priorityDate)
    ) {
      return {
        ok: false,
        error: `Fecha de prioridad inválida en la intención "${item.title}".`,
      };
    }

    if (item.tagIds !== undefined && !isStringArray(item.tagIds)) {
      return { ok: false, error: `Etiquetas inválidas en la intención "${item.title}".` };
    }

    if (item.listIds !== undefined && !isStringArray(item.listIds)) {
      return { ok: false, error: `Listas inválidas en la intención "${item.title}".` };
    }

    const createdAt =
      typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
        ? item.createdAt
        : Date.now();
    const archivedAt =
      item.archivedAt === null || item.archivedAt === undefined
        ? null
        : typeof item.archivedAt === 'number' && Number.isFinite(item.archivedAt)
          ? item.archivedAt
          : null;

    validatedIntentions.push({
      id: item.id,
      title: item.title.trim(),
      details: typeof item.details === 'string' ? item.details : '',
      eventDate: item.eventDate ?? null,
      priorityDate: item.priorityDate ?? null,
      tagIds: item.tagIds ?? [],
      listIds: item.listIds ?? [],
      status: item.status,
      createdAt,
      archivedAt,
      ...(item.isSample === true ? { isSample: true } : {}),
    });
  }

  let validatedSettings: Settings = { ...DEFAULT_SETTINGS };
  if (isRecord(settings)) {
    const threshold =
      typeof settings.upcomingDaysThreshold === 'number' &&
      Number.isFinite(settings.upcomingDaysThreshold)
        ? Math.min(30, Math.max(0, Math.round(settings.upcomingDaysThreshold)))
        : DEFAULT_SETTINGS.upcomingDaysThreshold;
    const theme: ThemePreference =
      typeof settings.theme === 'string' && VALID_THEMES.has(settings.theme as ThemePreference)
        ? (settings.theme as ThemePreference)
        : DEFAULT_SETTINGS.theme;
    validatedSettings = {
      id: SETTINGS_ID,
      upcomingDaysThreshold: threshold,
      theme,
    };
  }

  return {
    ok: true,
    payload: {
      version: 1,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      data: {
        tags: validatedTags,
        stableLists: validatedLists,
        intentions: validatedIntentions,
        settings: validatedSettings,
      },
    },
  };
}

export async function importBackup(
  payload: BackupPayload,
  mode: 'merge' | 'replace'
): Promise<void> {
  await db.transaction(
    'rw',
    [db.tags, db.stableLists, db.intentions, db.settings],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.tags.clear(),
          db.stableLists.clear(),
          db.intentions.clear(),
          db.settings.clear(),
        ]);
      }

      if (payload.data.tags.length > 0) {
        await db.tags.bulkPut(payload.data.tags);
      }
      if (payload.data.stableLists.length > 0) {
        await db.stableLists.bulkPut(payload.data.stableLists);
      }
      if (payload.data.intentions.length > 0) {
        await db.intentions.bulkPut(payload.data.intentions);
      }

      if (mode === 'replace') {
        await db.settings.put({ ...payload.data.settings, id: SETTINGS_ID });
      } else {
        const existing = await db.settings.get(SETTINGS_ID);
        if (!existing) {
          await db.settings.put({ ...payload.data.settings, id: SETTINGS_ID });
        }
      }
    }
  );
}
