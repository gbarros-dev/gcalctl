import { AppConfig, hasCredentialsConfigured, normalizeLabel } from '../core/config';
import { GlobalOptions } from '../core/output';
import { createClients } from '../google/client';
import { listCalendars } from '../google/calendars';
import { getTokenStorageMode } from '../google/token-store';
import { CliError } from '../core/errors';

export async function runDoctor(config: AppConfig, options: GlobalOptions) {
  const tokenStorage = getTokenStorageMode();
  const hasCredentials = await hasCredentialsConfigured(config);
  const activeAccount = normalizeLabel(config.accountLabel);
  const configPresent = Boolean(config.credentialsPath || config.defaultCalendarId || config.accountLabel || config.tokenStorage);

  const base = {
    backend: 'google-calendar-api',
    authenticated: false,
    account: activeAccount,
    tokenStorage,
    defaultCalendarId: config.defaultCalendarId || 'primary',
    credentialPath: config.credentialsPath || null,
    configPresent,
  };

  if (!hasCredentials) {
    return {
      ...base,
      authenticated: false,
      error: {
        code: 'auth_required',
      },
    };
  }

  let calendarCount = 0;
  try {
    const { calendar } = await createClients(config);
    const calendars = await listCalendars(calendar);
    calendarCount = calendars.length;
    let account: string | undefined;
    return {
      ...base,
      authenticated: calendarCount > 0,
      account,
      calendarCount,
      tokenStorage,
    };
  } catch (error: unknown) {
    if (error instanceof CliError && error.code === 'auth_required') {
      return {
        ...base,
        authenticated: false,
        calendarCount: 0,
        error: {
          code: error.code,
          message: error.message,
        },
      };
    }
    throw error;
  }

  return {
    ...base,
    authenticated: false,
    calendarCount,
  };
}
