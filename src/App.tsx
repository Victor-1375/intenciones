import { Flame } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ArchiveView } from './components/ArchiveView';
import { IntentionSheet } from './components/IntentionSheet';
import { type ActiveTab, Layout } from './components/Layout';
import { ListsView } from './components/ListsView';
import { PrayView } from './components/PrayView';
import { SettingsView } from './components/SettingsView';
import { Toast, type ToastData } from './components/Toast';
import { ensureDatabaseSeeded } from './db/seed';
import type { Intention } from './db/types';
import { type IntentionInput, useAppData } from './hooks/useAppData';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useTheme } from './hooks/useTheme';
import { getTodayISO } from './utils/dates';

export function App() {
  const [seeded, setSeeded] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('pray');
  const [selectedTagId, setSelectedTagId] = useState<string>('all');

  // Search UI state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchFocusToken, setSearchFocusToken] = useState(0);

  // Sheet / Modal state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingIntention, setEditingIntention] = useState<Intention | null>(null);
  const [sheetDefaultTagIds, setSheetDefaultTagIds] = useState<string[]>([]);
  const [sheetDefaultListIds, setSheetDefaultListIds] = useState<string[]>([]);

  // Toast feedback
  const [toast, setToast] = useState<ToastData | null>(null);

  const notify = useCallback(
    (message: string, actionLabel?: string, onAction?: () => void) => {
      setToast({
        id: Date.now(),
        message,
        actionLabel,
        onAction,
      });
    },
    []
  );

  useEffect(() => {
    ensureDatabaseSeeded()
      .catch((err) => {
        console.error('Error inicializando IndexedDB:', err);
      })
      .finally(() => {
        setSeeded(true);
      });
  }, []);

  const data = useAppData();
  useTheme(data.settings.theme);

  const openNewIntention = useCallback(
    (options?: { tagIds?: string[]; listIds?: string[] }) => {
      setEditingIntention(null);
      if (options?.tagIds) {
        setSheetDefaultTagIds(options.tagIds);
      } else if (activeTab === 'pray' && selectedTagId !== 'all') {
        setSheetDefaultTagIds([selectedTagId]);
      } else {
        setSheetDefaultTagIds([]);
      }
      setSheetDefaultListIds(options?.listIds ?? []);
      setSheetOpen(true);
    },
    [activeTab, selectedTagId]
  );

  const openEditIntention = useCallback((intention: Intention) => {
    setEditingIntention(intention);
    setSheetDefaultTagIds([]);
    setSheetDefaultListIds([]);
    setSheetOpen(true);
  }, []);

  const handleSearchTrigger = useCallback(() => {
    if (activeTab === 'settings') {
      setActiveTab('pray');
    }
    setSearchOpen(true);
    setSearchFocusToken((prev) => prev + 1);
  }, [activeTab]);

  const handleEscape = useCallback(() => {
    if (sheetOpen) {
      setSheetOpen(false);
      return;
    }
    if (searchOpen) {
      setSearchOpen(false);
    }
  }, [sheetOpen, searchOpen]);

  useKeyboardShortcuts({
    onNewIntention: () => openNewIntention(),
    onSearch: handleSearchTrigger,
    onEscape: handleEscape,
  });

  const handleSaveIntention = useCallback(
    async (input: IntentionInput, editingId?: string) => {
      if (editingId) {
        await data.updateIntention(editingId, input);
        notify('Intención actualizada.');
      } else {
        await data.createIntention(input);
        notify('Intención guardada.');
      }
    },
    [data, notify]
  );

  const handleTogglePriorityToday = useCallback(
    async (intention: Intention) => {
      const todayISO = getTodayISO();
      const next = intention.priorityDate === todayISO ? null : todayISO;
      await data.setIntentionPriorityDate(intention.id, next);
      notify(next ? 'Fijada como prioridad para hoy.' : 'Prioridad de hoy retirada.');
    },
    [data, notify]
  );

  const handleSetPriorityDate = useCallback(
    async (intention: Intention, date: string | null) => {
      await data.setIntentionPriorityDate(intention.id, date);
      notify(date ? 'Día de prioridad guardado.' : 'Prioridad retirada.');
    },
    [data, notify]
  );

  const handleArchiveIntention = useCallback(
    async (intention: Intention) => {
      await data.archiveIntention(intention.id);
      notify('Intención archivada.', 'Deshacer', () => {
        void data.restoreIntention(intention.id);
      });
    },
    [data, notify]
  );

  const handleRestoreIntention = useCallback(
    async (intention: Intention) => {
      await data.restoreIntention(intention.id);
      notify('Intención restaurada.');
    },
    [data, notify]
  );

  const handleDeleteIntention = useCallback(
    async (intention: Intention) => {
      await data.deleteIntention(intention.id);
      notify('Intención eliminada.');
    },
    [data, notify]
  );

  const handleQuickAddToList = useCallback(
    async (listId: string, title: string) => {
      await data.createIntention({ title, listIds: [listId] });
      notify('Añadida a la lista.');
    },
    [data, notify]
  );

  if (!seeded || !data.isReady) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-stone-50 dark:bg-stone-950">
        <div className="flex flex-col items-center gap-3 text-stone-400 dark:text-stone-500">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-stone-900 text-amber-400 dark:bg-stone-100 dark:text-amber-600">
            <Flame className="h-5 w-5" />
          </span>
          <span className="font-serif-calm text-sm">Cargando intenciones…</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <Layout
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          if (tab !== 'pray' && tab !== 'lists') {
            setSearchOpen(false);
          }
        }}
        onNewIntention={() => openNewIntention()}
        onSearchTrigger={handleSearchTrigger}
        showSearchButton={activeTab === 'pray' || activeTab === 'lists'}
      >
        {activeTab === 'pray' && (
          <PrayView
            tags={data.tags}
            stableLists={data.stableLists}
            intentions={data.intentions}
            settings={data.settings}
            selectedTagId={selectedTagId}
            onSelectTagId={setSelectedTagId}
            searchOpen={searchOpen}
            onCloseSearch={() => setSearchOpen(false)}
            searchFocusToken={searchFocusToken}
            onNewIntention={() => openNewIntention()}
            onTogglePriorityToday={handleTogglePriorityToday}
            onSetPriorityDate={handleSetPriorityDate}
            onEdit={openEditIntention}
            onArchive={handleArchiveIntention}
            onDelete={handleDeleteIntention}
            onCalendarDownload={() => notify('Archivo .ics descargado.')}
          />
        )}

        {activeTab === 'lists' && (
          <ListsView
            tags={data.tags}
            stableLists={data.stableLists}
            intentions={data.intentions}
            searchOpen={searchOpen}
            onCloseSearch={() => setSearchOpen(false)}
            searchFocusToken={searchFocusToken}
            onCreateList={async (name, description) => {
              await data.createStableList(name, description);
              notify('Lista creada.');
            }}
            onUpdateList={async (id, changes) => {
              await data.updateStableList(id, changes);
              notify('Lista actualizada.');
            }}
            onReorderList={data.reorderStableList}
            onDeleteList={async (id) => {
              await data.deleteStableList(id);
              notify('Lista eliminada.');
            }}
            onQuickAddItem={handleQuickAddToList}
            onOpenFullCreateForList={(listId) =>
              openNewIntention({ tagIds: [], listIds: [listId] })
            }
            onTogglePriorityToday={handleTogglePriorityToday}
            onSetPriorityDate={handleSetPriorityDate}
            onEditIntention={openEditIntention}
            onArchiveIntention={handleArchiveIntention}
            onDeleteIntention={handleDeleteIntention}
            onCalendarDownload={() => notify('Archivo .ics descargado.')}
          />
        )}

        {activeTab === 'archive' && (
          <ArchiveView
            tags={data.tags}
            intentions={data.intentions}
            searchFocusToken={searchFocusToken}
            onRestore={handleRestoreIntention}
            onDelete={handleDeleteIntention}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            tags={data.tags}
            intentions={data.intentions}
            settings={data.settings}
            onUpdateSettings={data.updateSettings}
            onCreateTag={async (name, color) => {
              await data.createTag(name, color);
            }}
            onUpdateTag={data.updateTag}
            onReorderTag={data.reorderTag}
            onDeleteTag={data.deleteTag}
            onClearSamples={data.clearSampleIntentions}
            onNotify={(msg) => notify(msg)}
          />
        )}
      </Layout>

      <IntentionSheet
        isOpen={sheetOpen}
        editingIntention={editingIntention}
        tags={data.tags}
        stableLists={data.stableLists}
        defaultTagIds={sheetDefaultTagIds}
        defaultListIds={sheetDefaultListIds}
        onClose={() => setSheetOpen(false)}
        onSave={handleSaveIntention}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}

export default App;
