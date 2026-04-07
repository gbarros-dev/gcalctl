import { CalendarSummary } from './types';

function toCalendarSummary(item: any): CalendarSummary {
  const accessRole = item.accessRole as string | undefined;
  const readOnly = accessRole !== 'writer' && accessRole !== 'owner';
  return {
    id: item.id as string,
    calendar: item.summary as string,
    readOnly,
    accessRole,
    primary: Boolean(item.primary),
  };
}

export async function listCalendars(calendarClient: ReturnType<typeof import('googleapis').google.calendar>): Promise<CalendarSummary[]> {
  const response = await calendarClient.calendarList.list({ showHidden: false, maxResults: 250 });
  const items = response.data.items ?? [];
  return items.map(toCalendarSummary);
}

export function findCalendarIdByName(items: CalendarSummary[], name: string): string {
  const normalized = name.toLowerCase().trim();
  const exact = items.filter((item) => item.calendar.toLowerCase() === normalized);

  if (exact.length === 1) return exact[0].id;
  if (exact.length > 1) {
    throw new Error('AMBIGUOUS_CALENDAR');
  }

  const prefix = items.filter((item) => item.calendar.toLowerCase().includes(normalized));
  if (prefix.length === 1) return prefix[0].id;
  if (prefix.length > 1) {
    throw new Error('AMBIGUOUS_CALENDAR');
  }

  if (items.some((item) => item.id?.toLowerCase() === normalized)) {
    const hit = items.find((item) => item.id?.toLowerCase() === normalized);
    return hit!.id;
  }

  throw new Error('CALENDAR_NOT_FOUND');
}
