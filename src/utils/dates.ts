const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getTodayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function parseISODateParts(
  iso: string
): { year: number; month: number; day: number } | null {
  const match = ISO_DATE_RE.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function isValidISODate(value: unknown): value is string {
  return typeof value === 'string' && parseISODateParts(value) !== null;
}

export function addDaysISO(baseISO: string, days: number): string {
  const parts = parseISODateParts(baseISO);
  if (!parts) return baseISO;
  const d = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days));
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

export function diffDaysFromToday(targetISO: string, todayISO: string = getTodayISO()): number {
  const target = parseISODateParts(targetISO);
  const today = parseISODateParts(todayISO);
  if (!target || !today) return 0;
  const targetUtc = Date.UTC(target.year, target.month - 1, target.day);
  const todayUtc = Date.UTC(today.year, today.month - 1, today.day);
  return Math.round((targetUtc - todayUtc) / 86_400_000);
}

const shortDateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

const fullDateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const weekdayHeaderFormatter = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

export function formatShortDateEs(iso: string): string {
  const parts = parseISODateParts(iso);
  if (!parts) return iso;
  const d = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  return shortDateFormatter.format(d).replace('.', '');
}

export function formatTimestampDateEs(ts: number): string {
  return fullDateFormatter.format(new Date(ts)).replace('.', '');
}

export function formatTodayHeaderEs(): string {
  const text = weekdayHeaderFormatter.format(new Date());
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export interface EventBadgeInfo {
  label: string;
  tone: 'today' | 'upcoming' | 'past';
  diff: number;
}

export function getEventBadgeInfo(
  eventDate: string,
  todayISO: string = getTodayISO()
): EventBadgeInfo {
  const diff = diffDaysFromToday(eventDate, todayISO);
  if (diff === 0) {
    return { label: 'Hoy', tone: 'today', diff };
  }
  if (diff === 1) {
    return { label: 'Mañana', tone: 'upcoming', diff };
  }
  if (diff > 1) {
    return { label: `En ${diff} días`, tone: 'upcoming', diff };
  }
  return { label: 'Fecha pasada', tone: 'past', diff };
}
