import { CliError } from './errors';

export type AgendaFlags = {
  today?: boolean;
  tomorrow?: boolean;
  week?: boolean;
  from?: string;
  to?: string;
};

export type AgendaRange = {
  timeMin: string;
  timeMax: string;
};

function toIso(date: Date): string {
  return date.toISOString();
}

export function parseDateTime(input: string): Date {
  const normalized = input.includes(' ') ? input.replace(' ', 'T') : input;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    throw new CliError('invalid_date_time', `Cannot parse date/time: ${input}`);
  }
  return parsed;
}

export function computeAgendaRange(flags: AgendaFlags, now = new Date()): AgendaRange {
  const explicitMode = Boolean(flags.today || flags.tomorrow || flags.week);
  const hasFromTo = Boolean(flags.from || flags.to);

  if (explicitMode && hasFromTo) {
    throw new CliError('invalid_date_time', 'Use either --from/--to or one of --today/--tomorrow/--week, not both.');
  }

  let from: Date;
  let to: Date;

  if (flags.from || flags.to) {
    if (!flags.from) {
      throw new CliError('invalid_date_time', '--to requires --from.');
    }
    from = parseDateTime(flags.from);
    to = flags.to ? parseDateTime(flags.to) : new Date(from.getTime() + 24 * 60 * 60 * 1000);
    if (to <= from) {
      throw new CliError('invalid_date_time', '--to must be after --from.');
    }
    return { timeMin: toIso(from), timeMax: toIso(to) };
  }

  if (flags.tomorrow) {
    const start = new Date(now);
    start.setDate(start.getDate() + 1);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { timeMin: toIso(start), timeMax: toIso(end) };
  }

  if (flags.week) {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return { timeMin: toIso(start), timeMax: toIso(end) };
  }

  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { timeMin: toIso(start), timeMax: toIso(end) };
}
