import { GlobalOptions } from '../core/output';
import { AppConfig } from '../core/config';
import { createClients } from '../google/client';
import { listCalendars, findCalendarIdByName } from '../google/calendars';
import { searchEvents } from '../google/events';
import { CliError } from '../core/errors';

export async function runSearch(
  config: AppConfig,
  options: {
    query?: string;
    calendarId?: string;
    calendar?: string;
    limit?: number;
    includeLocation?: boolean;
    includeNotes?: boolean;
    includeUrl?: boolean;
  },
  global: GlobalOptions
) {
  if (!options.query || !options.query.trim()) {
    throw new CliError('invalid_date_time', 'query is required');
  }

  const { calendar } = await createClients(config);
  const calendars = await listCalendars(calendar);
  let resolvedCalendarId = options.calendarId || config.defaultCalendarId;

  if (!resolvedCalendarId && options.calendar) {
    try {
      resolvedCalendarId = findCalendarIdByName(calendars, options.calendar);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'AMBIGUOUS_CALENDAR') {
        throw new CliError('ambiguous_calendar', `Calendar '${options.calendar}' is ambiguous`);
      }
      throw new CliError('calendar_not_found', `Calendar '${options.calendar}' not found`);
    }
  }

  const collectFrom = resolvedCalendarId
    ? [resolvedCalendarId]
    : calendars.map((entry) => entry.id);

  const result: any[] = [];
  for (const calId of collectFrom) {
    const hits = await searchEvents(calendar, {
      calendarId: calId,
      query: options.query,
      limit: options.limit,
      includeLocation: options.includeLocation,
      includeNotes: options.includeNotes,
      includeUrl: options.includeUrl,
    });
    result.push(...hits);
    if (options.limit && result.length >= options.limit) break;
  }

  const limited = options.limit ? result.slice(0, options.limit) : result;
  return limited;
}
