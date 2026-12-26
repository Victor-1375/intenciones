import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';
import { db } from '../db/database';
import { DEFAULT_SETTINGS } from '../db/seed';
import {
  SETTINGS_ID,
  type Intention,
  type Settings,
  type StableList,
  type Tag,
  type TagColor,
} from '../db/types';

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface IntentionInput {
  title: string;
  details?: string;
  eventDate?: string | null;
  priorityDate?: string | null;
  tagIds?: string[];
  listIds?: string[];
}

export function useAppData() {
  const tagsQuery = useLiveQuery(() => db.tags.orderBy('order').toArray(), []);
  const listsQuery = useLiveQuery(() => db.stableLists.orderBy('order').toArray(), []);
  const intentionsQuery = useLiveQuery(() => db.intentions.toArray(), []);
  const settingsQuery = useLiveQuery(() => db.settings.get(SETTINGS_ID), []);

  const isReady =
    tagsQuery !== undefined &&
    listsQuery !== undefined &&
    intentionsQuery !== undefined &&
    settingsQuery !== undefined;

  const tags: Tag[] = tagsQuery ?? [];
  const stableLists: StableList[] = listsQuery ?? [];
  const intentions: Intention[] = intentionsQuery ?? [];
  const settings: Settings = settingsQuery ?? DEFAULT_SETTINGS;

  // --- Intentions CRUD ---
  const createIntention = useCallback(async (input: IntentionInput): Promise<Intention> => {
    const newIntention: Intention = {
      id: generateId(),
      title: input.title.trim(),
      details: (input.details ?? '').trim(),
      eventDate: input.eventDate || null,
      priorityDate: input.priorityDate || null,
      tagIds: input.tagIds ? Array.from(new Set(input.tagIds)) : [],
      listIds: input.listIds ? Array.from(new Set(input.listIds)) : [],
      status: 'active',
      createdAt: Date.now(),
      archivedAt: null,
    };
    await db.intentions.add(newIntention);
    return newIntention;
  }, []);

  const updateIntention = useCallback(
    async (id: string, changes: Partial<IntentionInput>): Promise<void> => {
      const patch: Partial<Intention> = {};
      if (changes.title !== undefined) patch.title = changes.title.trim();
      if (changes.details !== undefined) patch.details = changes.details.trim();
      if (changes.eventDate !== undefined) patch.eventDate = changes.eventDate || null;
      if (changes.priorityDate !== undefined) patch.priorityDate = changes.priorityDate || null;
      if (changes.tagIds !== undefined) patch.tagIds = Array.from(new Set(changes.tagIds));
      if (changes.listIds !== undefined) patch.listIds = Array.from(new Set(changes.listIds));
      await db.intentions.update(id, patch);
    },
    []
  );

  const setIntentionPriorityDate = useCallback(
    async (id: string, priorityDate: string | null): Promise<void> => {
      await db.intentions.update(id, { priorityDate: priorityDate || null });
    },
    []
  );

  const archiveIntention = useCallback(async (id: string): Promise<void> => {
    await db.intentions.update(id, {
      status: 'archived',
      archivedAt: Date.now(),
    });
  }, []);

  const restoreIntention = useCallback(async (id: string): Promise<void> => {
    await db.intentions.update(id, {
      status: 'active',
      archivedAt: null,
    });
  }, []);

  const deleteIntention = useCallback(async (id: string): Promise<void> => {
    await db.intentions.delete(id);
  }, []);

  const clearSampleIntentions = useCallback(async (): Promise<number> => {
    const all = await db.intentions.toArray();
    const sampleIds = all.filter((item) => item.isSample === true).map((item) => item.id);
    if (sampleIds.length > 0) {
      await db.intentions.bulkDelete(sampleIds);
    }
    return sampleIds.length;
  }, []);

  // --- Tags CRUD ---
  const createTag = useCallback(async (name: string, color: TagColor): Promise<Tag> => {
    const current = await db.tags.orderBy('order').toArray();
    const maxOrder = current.length > 0 ? current[current.length - 1].order : -1;
    const tag: Tag = {
      id: generateId(),
      name: name.trim(),
      color,
      order: maxOrder + 1,
    };
    await db.tags.add(tag);
    return tag;
  }, []);

  const updateTag = useCallback(
    async (id: string, changes: { name?: string; color?: TagColor }): Promise<void> => {
      const patch: Partial<Tag> = {};
      if (changes.name !== undefined) patch.name = changes.name.trim();
      if (changes.color !== undefined) patch.color = changes.color;
      await db.tags.update(id, patch);
    },
    []
  );

  const reorderTag = useCallback(async (id: string, direction: 'up' | 'down'): Promise<void> => {
    await db.transaction('rw', db.tags, async () => {
      const ordered = await db.tags.orderBy('order').toArray();
      const idx = ordered.findIndex((t) => t.id === id);
      if (idx === -1) return;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= ordered.length) return;
      const next = [...ordered];
      [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
      await db.tags.bulkPut(next.map((t, i) => ({ ...t, order: i })));
    });
  }, []);

  const deleteTag = useCallback(async (id: string): Promise<void> => {
    await db.transaction('rw', [db.tags, db.intentions], async () => {
      await db.tags.delete(id);
      const linked = await db.intentions.where('tagIds').equals(id).toArray();
      if (linked.length > 0) {
        await db.intentions.bulkPut(
          linked.map((item) => ({
            ...item,
            tagIds: item.tagIds.filter((tid) => tid !== id),
          }))
        );
      }
    });
  }, []);

  // --- Stable Lists CRUD ---
  const createStableList = useCallback(
    async (name: string, description?: string): Promise<StableList> => {
      const current = await db.stableLists.orderBy('order').toArray();
      const maxOrder = current.length > 0 ? current[current.length - 1].order : -1;
      const list: StableList = {
        id: generateId(),
        name: name.trim(),
        description: description?.trim() || undefined,
        order: maxOrder + 1,
      };
      await db.stableLists.add(list);
      return list;
    },
    []
  );

  const updateStableList = useCallback(
    async (id: string, changes: { name?: string; description?: string }): Promise<void> => {
      const patch: Partial<StableList> = {};
      if (changes.name !== undefined) patch.name = changes.name.trim();
      if (changes.description !== undefined) {
        patch.description = changes.description.trim() || undefined;
      }
      await db.stableLists.update(id, patch);
    },
    []
  );

  const reorderStableList = useCallback(
    async (id: string, direction: 'up' | 'down'): Promise<void> => {
      await db.transaction('rw', db.stableLists, async () => {
        const ordered = await db.stableLists.orderBy('order').toArray();
        const idx = ordered.findIndex((l) => l.id === id);
        if (idx === -1) return;
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= ordered.length) return;
        const next = [...ordered];
        [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
        await db.stableLists.bulkPut(next.map((l, i) => ({ ...l, order: i })));
      });
    },
    []
  );

  const deleteStableList = useCallback(async (id: string): Promise<void> => {
    await db.transaction('rw', [db.stableLists, db.intentions], async () => {
      await db.stableLists.delete(id);
      const linked = await db.intentions.where('listIds').equals(id).toArray();
      const toDelete: string[] = [];
      const toUpdate: Intention[] = [];

      for (const item of linked) {
        const remainingLists = item.listIds.filter((lid) => lid !== id);
        if (remainingLists.length === 0 && item.tagIds.length === 0) {
          toDelete.push(item.id);
        } else {
          toUpdate.push({ ...item, listIds: remainingLists });
        }
      }

      if (toDelete.length > 0) {
        await db.intentions.bulkDelete(toDelete);
      }
      if (toUpdate.length > 0) {
        await db.intentions.bulkPut(toUpdate);
      }
    });
  }, []);

  // --- Settings ---
  const updateSettings = useCallback(
    async (partial: Partial<Omit<Settings, 'id'>>): Promise<void> => {
      const current = (await db.settings.get(SETTINGS_ID)) ?? DEFAULT_SETTINGS;
      const next: Settings = {
        ...current,
        ...partial,
        id: SETTINGS_ID,
      };
      await db.settings.put(next);
    },
    []
  );

  return {
    isReady,
    tags,
    stableLists,
    intentions,
    settings,
    createIntention,
    updateIntention,
    setIntentionPriorityDate,
    archiveIntention,
    restoreIntention,
    deleteIntention,
    clearSampleIntentions,
    createTag,
    updateTag,
    reorderTag,
    deleteTag,
    createStableList,
    updateStableList,
    reorderStableList,
    deleteStableList,
    updateSettings,
  };
}
