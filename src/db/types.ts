export type TagColor =
  | 'amber'
  | 'indigo'
  | 'stone'
  | 'emerald'
  | 'rose'
  | 'sky'
  | 'violet';

export type IntentionStatus = 'active' | 'archived';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface Tag {
  id: string;
  name: string;
  color: TagColor;
  order: number;
}

export interface StableList {
  id: string;
  name: string;
  description?: string;
  order: number;
}

export interface Intention {
  id: string;
  title: string;
  details: string;
  eventDate: string | null;
  priorityDate: string | null;
  tagIds: string[];
  listIds: string[];
  status: IntentionStatus;
  createdAt: number;
  archivedAt: number | null;
  isSample?: boolean;
}

export interface Settings {
  id: 'app-settings';
  upcomingDaysThreshold: number;
  theme: ThemePreference;
}

export const SETTINGS_ID = 'app-settings' as const;
