import upcomingData from './upcoming.json';

export interface UpcomingEventConfig {
  active: boolean;
  volume: number;
  slug: string;
  venue: string;
  address: string;
  city: string;
  date: string | null;
  startTime: string;
  endTime?: string;
  category?: 'bar' | 'cafe' | 'sports' | 'restaurant';
  description?: string;
}

export const upcomingConfig: UpcomingEventConfig =
  upcomingData as UpcomingEventConfig;

/** True when an announced upcoming event should appear as the first section. */
export const hasActiveUpcomingEvent = upcomingConfig.active;

export function formatVolumeNumber(volume: number): string {
  return String(volume).padStart(2, '0');
}

export function formatHoursRange(startTime?: string, endTime?: string): string {
  if (!startTime && !endTime) return '';
  if (startTime && endTime) return `${startTime} – ${endTime}`;
  return startTime ?? endTime ?? '';
}

/**
 * Formats an ISO date string (YYYY-MM-DD) as compact uppercase Italian badge text,
 * e.g. "DOM 15 NOV 2026" or "DOM 15 NOV".
 */
export function formatCompactItalianDate(
  iso: string,
  includeYear = false,
): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso.toUpperCase();
  const [year, month, day] = parts;
  const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const weekday = new Intl.DateTimeFormat('it-IT', {
    weekday: 'short',
    timeZone: 'Europe/Rome',
  })
    .format(utcDate)
    .replace('.', '');
  const monthLabel = new Intl.DateTimeFormat('it-IT', {
    month: 'short',
    timeZone: 'Europe/Rome',
  })
    .format(utcDate)
    .replace('.', '');

  const base = `${weekday} ${day} ${monthLabel}`.toUpperCase();
  return includeYear ? `${base} ${year}` : base;
}

/**
 * Converts a local date ("YYYY-MM-DD") and time ("HH:MM") in Europe/Rome to a Date.
 */
export function parseItalyDateTime(dateIso: string, time = '19:00'): Date | null {
  const dateParts = dateIso.split('-').map(Number);
  const timeParts = time.split(':').map(Number);
  if (dateParts.length !== 3 || dateParts.some(Number.isNaN)) return null;

  const [year, month, day] = dateParts;
  const hour = Number.isFinite(timeParts[0]) ? timeParts[0] : 19;
  const minute = Number.isFinite(timeParts[1]) ? timeParts[1] : 0;

  // Approximate in UTC, then adjust by Europe/Rome offset at that instant.
  const guessUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Rome',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(guessUtc));

  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  const romeHour = get('hour') === 24 ? 0 : get('hour');
  const asUtcInRome = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    romeHour,
    get('minute'),
    0,
  );
  const offsetMs = asUtcInRome - guessUtc;
  return new Date(guessUtc - offsetMs);
}
