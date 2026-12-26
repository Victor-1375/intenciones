import type { TagColor } from '../db/types';

export interface TagColorStyle {
  label: string;
  dot: string;
  pillSubtle: string;
  pillSelected: string;
  ring: string;
}

export const TAG_COLORS: Record<TagColor, TagColorStyle> = {
  amber: {
    label: 'Ámbar',
    dot: 'bg-amber-500 dark:bg-amber-400',
    pillSubtle:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/60',
    pillSelected:
      'bg-amber-600 text-white border-amber-600 dark:bg-amber-500 dark:text-stone-950 dark:border-amber-500',
    ring: 'ring-amber-500',
  },
  indigo: {
    label: 'Índigo',
    dot: 'bg-indigo-500 dark:bg-indigo-400',
    pillSubtle:
      'bg-indigo-50 text-indigo-800 border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-800/60',
    pillSelected:
      'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:text-white dark:border-indigo-500',
    ring: 'ring-indigo-500',
  },
  emerald: {
    label: 'Salvia',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
    pillSubtle:
      'bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800/60',
    pillSelected:
      'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:text-stone-950 dark:border-emerald-500',
    ring: 'ring-emerald-500',
  },
  stone: {
    label: 'Piedra',
    dot: 'bg-stone-500 dark:bg-stone-400',
    pillSubtle:
      'bg-stone-100 text-stone-700 border-stone-200 dark:bg-stone-800/80 dark:text-stone-200 dark:border-stone-700',
    pillSelected:
      'bg-stone-800 text-stone-50 border-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:border-stone-100',
    ring: 'ring-stone-500',
  },
  rose: {
    label: 'Rosa',
    dot: 'bg-rose-500 dark:bg-rose-400',
    pillSubtle:
      'bg-rose-50 text-rose-800 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800/60',
    pillSelected:
      'bg-rose-600 text-white border-rose-600 dark:bg-rose-500 dark:text-white dark:border-rose-500',
    ring: 'ring-rose-500',
  },
  sky: {
    label: 'Cielo',
    dot: 'bg-sky-500 dark:bg-sky-400',
    pillSubtle:
      'bg-sky-50 text-sky-800 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-800/60',
    pillSelected:
      'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:text-stone-950 dark:border-sky-500',
    ring: 'ring-sky-500',
  },
  violet: {
    label: 'Lavanda',
    dot: 'bg-violet-500 dark:bg-violet-400',
    pillSubtle:
      'bg-violet-50 text-violet-800 border-violet-200/80 dark:bg-violet-950/50 dark:text-violet-200 dark:border-violet-800/60',
    pillSelected:
      'bg-violet-600 text-white border-violet-600 dark:bg-violet-500 dark:text-white dark:border-violet-500',
    ring: 'ring-violet-500',
  },
};

export const TAG_COLOR_KEYS: TagColor[] = [
  'amber',
  'indigo',
  'emerald',
  'stone',
  'rose',
  'sky',
  'violet',
];
