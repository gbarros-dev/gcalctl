import { GlobalOptions } from '../core/output';
import { AppConfig } from '../core/config';
import { createClients } from '../google/client';
import { listCalendars } from '../google/calendars';

export async function runCalendars(config: AppConfig, options: { limit?: number }, global: GlobalOptions) {
  const { calendar } = await createClients(config);
  const calendars = await listCalendars(calendar);
  const trimmed = options.limit ? calendars.slice(0, options.limit) : calendars;
  return trimmed;
}
