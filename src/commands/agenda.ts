import { GlobalOptions } from '../core/output';
import { AppConfig } from '../core/config';
import { computeAgendaRange } from '../core/dates';
import { createClients } from '../google/client';
import { findCalendarIdByName, listCalendars } from '../google/calendars';
import { queryAgenda } from '../google/events';
import { CliError } from '../core/errors';

export async function runAgenda(
  config: AppConfig,
  options: {
    today?: boolean;
    tomorrow?: boolean;
    week?: boolean;
    from?: string;
    to?: string;
    calendarId?: string;
    calendar?: string;
    limit?: number;
    includeLocation?: boolean;
    includeNotes?: boolean;
    includeUrl?: boolean;
  },
  global: GlobalOptions
) {
  const range = computeAgendaRange({
    today: options.today,
    tomorrow: options.tomorrow,
    week: options.week,
    from: options.from,
    to: options.to,
  });

  const { calendar } = await createClients(config);
  const calendars = await listCalendars(calendar);

  let resolvedCalendarId = options.calendarId || config.defaultCalendarId || 'primary';
  if (!options.calendarId && options.calendar) {
    try {
      resolvedCalendarId = findCalendarIdByName(calendars, options.calendar);
    } catch (err: unknown) {
      if (err instanceof Error) {
        if (err.message === 'AMBIGUOUS_CALENDAR') {
          throw new CliError('ambiguous_calendar', `Calendar '${options.calendar}' is ambiguous`);
        }
        throw new CliError('calendar_not_found', `Calendar '${options.calendar}' not found`);
      }
      throw err;
    }
  }

  const events = await queryAgenda(calendar, {
    calendarId: resolvedCalendarId,
    timeMin: range.timeMin,
    timeMax: range.timeMax,
    limit: options.limit,
    includeLocation: options.includeLocation,
    includeNotes: options.includeNotes,
    includeUrl: options.includeUrl,
  });

  return {
    calendarId: resolvedCalendarId,
    timeMin: range.timeMin,
    timeMax: range.timeMax,
    events,
  };
}
