import type { Intention } from '../db/types';
import { addDaysISO, isValidISODate } from './dates';

function toCompactDate(iso: string): string {
  return iso.replaceAll('-', '');
}

function toUtcStamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

export function buildGoogleCalendarUrl(intention: Intention): string {
  if (!intention.eventDate || !isValidISODate(intention.eventDate)) {
    return 'https://calendar.google.com/calendar/render';
  }
  const start = toCompactDate(intention.eventDate);
  const end = toCompactDate(addDaysISO(intention.eventDate, 1));
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: intention.title,
    dates: `${start}/${end}`,
  });
  if (intention.details.trim()) {
    params.set('details', intention.details.trim());
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function escapeIcsText(text: string): string {
  return text
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,')
    .replaceAll('\r\n', '\\n')
    .replaceAll('\n', '\\n')
    .replaceAll('\r', '\\n');
}

export function foldIcsLine(line: string): string {
  // RFC 5545 line folding at 75 octets using UTF-8 byte length awareness
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;

  const chunks: string[] = [];
  let current = '';
  let currentBytes = 0;

  for (const char of line) {
    const charBytes = encoder.encode(char).length;
    const limit = chunks.length === 0 ? 75 : 74; // account for leading space on continuation
    if (currentBytes + charBytes > limit) {
      chunks.push(current);
      current = char;
      currentBytes = charBytes;
    } else {
      current += char;
      currentBytes += charBytes;
    }
  }
  if (current) {
    chunks.push(current);
  }
  return chunks.join('\r\n ');
}

export function buildVEvent(intention: Intention, includeReminder = true): string {
  if (!intention.eventDate || !isValidISODate(intention.eventDate)) {
    return '';
  }

  const dtStart = toCompactDate(intention.eventDate);
  const dtEnd = toCompactDate(addDaysISO(intention.eventDate, 1));
  const lines: string[] = [
    'BEGIN:VEVENT',
    foldIcsLine(`UID:${intention.id}@intenciones-pwa.local`),
    `DTSTAMP:${toUtcStamp()}`,
    `DTSTART;VALUE=DATE:${dtStart}`,
    `DTEND;VALUE=DATE:${dtEnd}`,
    foldIcsLine(`SUMMARY:${escapeIcsText(intention.title)}`),
  ];

  if (intention.details.trim()) {
    lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(intention.details.trim())}`));
  }

  if (includeReminder) {
    lines.push(
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      foldIcsLine(`DESCRIPTION:${escapeIcsText(`Intención: ${intention.title}`)}`),
      'TRIGGER;RELATED=START:PT8H',
      'END:VALARM'
    );
  }

  lines.push('END:VEVENT');
  return lines.join('\r\n');
}

function wrapCalendar(events: string[]): string {
  const header = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Intenciones PWA//Oracion Personal//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Intenciones de Oración',
  ].join('\r\n');

  const body = events.filter(Boolean).join('\r\n');
  return body ? `${header}\r\n${body}\r\nEND:VCALENDAR\r\n` : `${header}\r\nEND:VCALENDAR\r\n`;
}

export function buildIcsForIntention(intention: Intention, includeReminder = true): string {
  return wrapCalendar([buildVEvent(intention, includeReminder)]);
}

export function buildIcsForIntentions(intentions: Intention[], includeReminder = true): string {
  const events = intentions
    .filter((item) => item.eventDate !== null && isValidISODate(item.eventDate))
    .map((item) => buildVEvent(item, includeReminder));
  return wrapCalendar(events);
}

export function slugifyFilename(title: string): string {
  const clean = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return clean || 'intencion';
}

export function downloadIcsFile(icsContent: string, filename: string): void {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
