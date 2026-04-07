import { CalendarSummary, EventSummary } from './types';

function normalizeStartEnd(value: any): { start: string; end: string; allDay: boolean } {
  const startRaw = value.start ?? {};
  const endRaw = value.end ?? {};

  if (startRaw.date) {
    return {
      start: startRaw.date,
      end: endRaw.date || startRaw.date,
      allDay: true,
    };
  }

  return {
    start: startRaw.dateTime ?? startRaw, // fallback
    end: endRaw.dateTime ?? endRaw,
    allDay: false,
  };
}

function toEvent(item: any, calendarId: string, calendarTitle?: string): EventSummary {
  const timing = normalizeStartEnd(item);
  return {
    id: item.id,
    calendarId,
    calendar: calendarTitle,
    title: item.summary || '',
    start: timing.start,
    end: timing.end,
    allDay: timing.allDay,
    readOnly: Boolean(item.readOnly),
    location: item.location,
    notes: item.description,
    url: item.htmlLink || item.hangoutLink,
  };
}

export async function queryAgenda(
  calendarClient: ReturnType<typeof import('googleapis').google.calendar>,
  options: {
    calendarId: string;
    timeMin: string;
    timeMax: string;
    limit?: number;
    includeDetails?: boolean;
    includeLocation?: boolean;
    includeNotes?: boolean;
    includeUrl?: boolean;
  }
): Promise<EventSummary[]> {
  const response = await calendarClient.events.list({
    calendarId: options.calendarId,
    timeMin: options.timeMin,
    timeMax: options.timeMax,
    orderBy: 'startTime',
    singleEvents: true,
    maxResults: options.limit,
    showDeleted: false,
  });

  const raw = response.data.items ?? [];
  const selected = raw
    .map((item: any) => toEvent(item, options.calendarId))
    .filter((event: any) => Boolean(event.id));

  return selected.map((event: EventSummary) => {
    const detailEvent: EventSummary = {
      ...event,
      ...(options.includeLocation ? { location: event.location } : {}),
      ...(options.includeNotes ? { notes: event.notes } : {}),
      ...(options.includeUrl ? { url: event.url } : {}),
    };
    return detailEvent;
  });
}

export async function searchEvents(
  calendarClient: ReturnType<typeof import('googleapis').google.calendar>,
  options: {
    calendarId: string;
    query: string;
    limit?: number;
    includeLocation?: boolean;
    includeNotes?: boolean;
    includeUrl?: boolean;
  }
): Promise<EventSummary[]> {
  const response = await calendarClient.events.list({
    calendarId: options.calendarId,
    q: options.query,
    maxResults: options.limit,
    singleEvents: true,
    orderBy: 'startTime',
    showDeleted: false,
  });

  const raw = response.data.items ?? [];
  const events = raw
    .map((item: any) => {
      const event = toEvent(item, options.calendarId);
      if (!options.includeLocation) delete event.location;
      if (!options.includeNotes) delete event.notes;
      if (!options.includeUrl) delete event.url;
      return event;
    })
    .filter((event: EventSummary) => Boolean(event.id));

  return events;
}
