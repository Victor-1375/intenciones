import Dexie, { type EntityTable } from 'dexie';
import type { Intention, Settings, StableList, Tag } from './types';

export class IntencionesDB extends Dexie {
  tags!: EntityTable<Tag, 'id'>;
  stableLists!: EntityTable<StableList, 'id'>;
  intentions!: EntityTable<Intention, 'id'>;
  settings!: EntityTable<Settings, 'id'>;

  constructor() {
    super('IntencionesDB');

    this.version(1).stores({
      tags: 'id, order, name',
      stableLists: 'id, order, name',
      intentions: 'id, status, eventDate, priorityDate, *tagIds, *listIds, createdAt, archivedAt',
      settings: 'id',
    });
  }
}

export const db = new IntencionesDB();
