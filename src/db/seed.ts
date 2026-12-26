import { addDaysISO, getTodayISO } from '../utils/dates';
import { db } from './database';
import { SETTINGS_ID, type Intention, type Settings, type StableList, type Tag } from './types';

export const DEFAULT_SETTINGS: Settings = {
  id: SETTINGS_ID,
  upcomingDaysThreshold: 3,
  theme: 'system',
};

const TAG_ANTES_MISA = 'tag-antes-misa';
const TAG_DESPUES_MISA = 'tag-despues-misa';
const TAG_TRABAJO = 'tag-trabajo';
const TAG_GENERAL = 'tag-general';

const LIST_FAMILIA = 'list-familia';
const LIST_AMIGOS = 'list-amigos';
const LIST_DIFUNTOS = 'list-difuntos';

function buildInitialTags(): Tag[] {
  return [
    { id: TAG_ANTES_MISA, name: 'Antes de Misa', color: 'amber', order: 0 },
    { id: TAG_DESPUES_MISA, name: 'Después de Misa', color: 'indigo', order: 1 },
    { id: TAG_TRABAJO, name: 'Trabajo', color: 'emerald', order: 2 },
    { id: TAG_GENERAL, name: 'General', color: 'stone', order: 3 },
  ];
}

function buildInitialLists(): StableList[] {
  return [
    {
      id: LIST_FAMILIA,
      name: 'Familia',
      description: 'Padres, hermanos y familia cercana',
      order: 0,
    },
    {
      id: LIST_AMIGOS,
      name: 'Amigos',
      description: 'Amistades y personas cercanas',
      order: 1,
    },
    {
      id: LIST_DIFUNTOS,
      name: 'Difuntos',
      description: 'Por el eterno descanso de quienes nos precedieron',
      order: 2,
    },
  ];
}

function buildSampleIntentions(): Intention[] {
  const today = getTodayISO();
  const now = Date.now();

  return [
    {
      id: 'sample-int-1',
      title: 'Por la recuperación de Marta tras su operación',
      details: 'Que la intervención salga bien, con paz para ella y su familia durante el postoperatorio.',
      eventDate: addDaysISO(today, 2),
      priorityDate: null,
      tagIds: [TAG_ANTES_MISA, TAG_GENERAL],
      listIds: [],
      status: 'active',
      createdAt: now - 1000 * 60 * 60 * 24 * 2,
      archivedAt: null,
      isSample: true,
    },
    {
      id: 'sample-int-2',
      title: 'Claridad y serenidad para la reunión clave del equipo',
      details: 'Saber escuchar, tomar decisiones justas y trabajar con espíritu de servicio.',
      eventDate: null,
      priorityDate: today,
      tagIds: [TAG_TRABAJO],
      listIds: [],
      status: 'active',
      createdAt: now - 1000 * 60 * 60 * 14,
      archivedAt: null,
      isSample: true,
    },
    {
      id: 'sample-int-3',
      title: 'Acción de gracias por la semana y fortaleza para perseverar',
      details: 'Agradecer los pequeños bienes recibidos y pedir un corazón atento en lo cotidiano.',
      eventDate: null,
      priorityDate: null,
      tagIds: [TAG_DESPUES_MISA],
      listIds: [],
      status: 'active',
      createdAt: now - 1000 * 60 * 60 * 24 * 4,
      archivedAt: null,
      isSample: true,
    },
    {
      id: 'sample-int-4',
      title: 'Por el examen final de Javier',
      details: 'Ejemplo de fecha reciente pasada: puedes archivarla en un toque cuando quieras.',
      eventDate: addDaysISO(today, -1),
      priorityDate: null,
      tagIds: [TAG_GENERAL],
      listIds: [],
      status: 'active',
      createdAt: now - 1000 * 60 * 60 * 24 * 5,
      archivedAt: null,
      isSample: true,
    },
    {
      id: 'sample-int-5',
      title: 'Por la salud y la unión de mis padres',
      details: 'Paz, paciencia y acompañamiento en esta etapa.',
      eventDate: null,
      priorityDate: null,
      tagIds: [],
      listIds: [LIST_FAMILIA],
      status: 'active',
      createdAt: now - 1000 * 60 * 60 * 24 * 12,
      archivedAt: null,
      isSample: true,
    },
    {
      id: 'sample-int-6',
      title: 'Por Lucía y Andrés en su búsqueda de un nuevo hogar',
      details: 'Que encuentren un lugar adecuado y vivan este proceso con confianza.',
      eventDate: null,
      priorityDate: null,
      tagIds: [],
      listIds: [LIST_AMIGOS],
      status: 'active',
      createdAt: now - 1000 * 60 * 60 * 24 * 10,
      archivedAt: null,
      isSample: true,
    },
    {
      id: 'sample-int-7',
      title: 'Por los abuelos y familiares difuntos',
      details: 'Descansen en paz y brillen en la luz eterna.',
      eventDate: null,
      priorityDate: null,
      tagIds: [],
      listIds: [LIST_DIFUNTOS],
      status: 'active',
      createdAt: now - 1000 * 60 * 60 * 24 * 20,
      archivedAt: null,
      isSample: true,
    },
    {
      id: 'sample-int-8',
      title: 'Por el proyecto de fin de trimestre',
      details: 'Cerrado satisfactoriamente. Se conserva aquí como recuerdo de acción de gracias.',
      eventDate: addDaysISO(today, -6),
      priorityDate: null,
      tagIds: [TAG_TRABAJO],
      listIds: [],
      status: 'archived',
      createdAt: now - 1000 * 60 * 60 * 24 * 15,
      archivedAt: now - 1000 * 60 * 60 * 24 * 3,
      isSample: true,
    },
  ];
}

export async function ensureDatabaseSeeded(): Promise<void> {
  await db.transaction(
    'rw',
    [db.tags, db.stableLists, db.intentions, db.settings],
    async () => {
      const existingSettings = await db.settings.get(SETTINGS_ID);
      if (existingSettings) {
        return;
      }

      const [tagCount, listCount, intentionCount] = await Promise.all([
        db.tags.count(),
        db.stableLists.count(),
        db.intentions.count(),
      ]);

      await db.settings.put(DEFAULT_SETTINGS);

      if (tagCount === 0 && listCount === 0 && intentionCount === 0) {
        await db.tags.bulkAdd(buildInitialTags());
        await db.stableLists.bulkAdd(buildInitialLists());
        await db.intentions.bulkAdd(buildSampleIntentions());
      }
    }
  );
}
