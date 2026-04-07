#!/usr/bin/env node

import { Command } from 'commander';
import {
  runAgenda,
  runAuthLogin,
  runAuthLogout,
  runAuthStatus,
  runCalendars,
  runDoctor,
  runSearch,
} from './commands';
import { readConfigFile, writeConfig } from './core/config';
import { printErrorPayload, printOutput, GlobalOptions } from './core/output';
import { CliError } from './core/errors';

const program = new Command();

const BASE_OPTIONS = [
  ['--json', 'Output machine-readable JSON.'],
  ['--plain', 'Output plain text JSON on one line.'],
  ['-q, --quiet', 'Suppress success output.'],
] as const;

function globalOptions(cmd: Command): Command {
  for (const [flag, desc] of BASE_OPTIONS) {
    cmd.option(flag, desc);
  }
  return cmd;
}

function getGlobalOpts(): GlobalOptions {
  return {
    json: program.opts().json,
    plain: program.opts().plain,
    quiet: program.opts().quiet,
  };
}

async function runCommand<T>(callback: () => Promise<T>): Promise<void> {
  const global = getGlobalOpts();
  try {
    const result = await callback();
    if (!global.quiet) printOutput(result, global);
  } catch (error) {
    printErrorPayload(error, getGlobalOpts());
    if (error instanceof CliError) {
      process.exit(error.exitCode);
    }
    process.exit(1);
  }
}

program
  .name('gcalctl')
  .description('Google Calendar CLI')
  .version('0.1.0');

globalOptions(program);

program
  .command('doctor')
  .description('Run health checks and auth status checks')
  .action(async () => {
    await runCommand(async () => {
      const config = await readConfigFile();
      return runDoctor(config, getGlobalOpts());
    });
  });

const auth = program.command('auth');

auth
  .command('login')
  .description('Perform OAuth login')
  .option('--credentials <path>', 'Path to Google OAuth client JSON')
  .option('--account-label <label>', 'Optional account label')
  .action(async (options: { credentials?: string; accountLabel?: string }) => {
    await runCommand(async () => {
      let config = await readConfigFile();
      if (options.credentials || options.accountLabel) {
        config = await writeConfig({
          credentialsPath: options.credentials ?? config.credentialsPath,
          accountLabel: options.accountLabel ?? config.accountLabel,
        });
      }
      return runAuthLogin(config, options, getGlobalOpts());
    });
  });

auth
  .command('status')
  .description('Show authentication status')
  .action(async () => {
    await runCommand(async () => {
      const config = await readConfigFile();
      return runAuthStatus(config, getGlobalOpts());
    });
  });

auth
  .command('logout')
  .description('Delete stored credentials for the configured account')
  .action(async () => {
    await runCommand(async () => {
      const config = await readConfigFile();
      return runAuthLogout(config, {}, getGlobalOpts());
    });
  });

program
  .command('calendars')
  .description('List calendars visible to account')
  .option('--limit <n>', 'Maximum number of calendars', parseInt)
  .action(async (options: { limit?: number }) => {
    await runCommand(async () => {
      const config = await readConfigFile();
      return runCalendars(config, options, getGlobalOpts());
    });
  });

program
  .command('agenda')
  .description('List events in a date range')
  .option('--today', 'Show today agenda (default)')
  .option('--tomorrow', 'Show tomorrow agenda')
  .option('--week', 'Show next 7 days')
  .option('--from <iso>', 'Start date/time')
  .option('--to <iso>', 'End date/time')
  .option('--calendar-id <id>', 'Calendar id to read')
  .option('--calendar <name>', 'Resolve calendar by name')
  .option('--limit <n>', 'Maximum number of events', parseInt)
  .option('--include-location', 'Include location')
  .option('--include-notes', 'Include notes')
  .option('--include-url', 'Include event URL')
  .action(
    async (options: {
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
    }) => {
      await runCommand(async () => {
        const config = await readConfigFile();
        return runAgenda(config, options, getGlobalOpts());
      });
    }
  );

program
  .command('search')
  .description('Search events')
  .argument('<query>', 'Text query')
  .option('--calendar-id <id>', 'Calendar id to search')
  .option('--calendar <name>', 'Resolve calendar by name')
  .option('--limit <n>', 'Maximum number of events', parseInt)
  .option('--include-location', 'Include location')
  .option('--include-notes', 'Include notes')
  .option('--include-url', 'Include event URL')
  .action(
    async (
      query: string,
      options: {
        calendarId?: string;
        calendar?: string;
        limit?: number;
        includeLocation?: boolean;
        includeNotes?: boolean;
        includeUrl?: boolean;
      }
    ) => {
      await runCommand(async () => {
        const config = await readConfigFile();
        return runSearch(
          config,
          {
            ...options,
            query,
          },
          getGlobalOpts()
        );
      });
    }
  );

program.parse(process.argv);
