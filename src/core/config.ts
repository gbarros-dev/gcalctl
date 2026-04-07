import { promises as fs } from 'fs';
import * as path from 'path';
import * as os from 'os';
import { z } from 'zod';
import { CliError } from './errors';

export type TokenStorageMode = 'file' | 'keychain';

export type AppConfig = {
  credentialsPath?: string;
  defaultCalendarId?: string;
  accountLabel?: string;
  tokenStorage?: TokenStorageMode;
};

const configSchema = z.object({
  credentialsPath: z.string().optional(),
  defaultCalendarId: z.string().optional(),
  accountLabel: z.string().optional(),
  tokenStorage: z.union([z.literal('file'), z.literal('keychain')]).optional(),
});

export const CONFIG_DIR = path.join(os.homedir(), '.config', 'gcalctl');
export const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

export async function readConfigFile(): Promise<AppConfig> {
  try {
    const raw = await fs.readFile(CONFIG_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const parsedConfig = configSchema.parse(parsed);
    return parsedConfig;
  } catch (error: unknown) {
    return {};
  }
}

export async function writeConfig(updates: Partial<AppConfig>): Promise<AppConfig> {
  await fs.mkdir(CONFIG_DIR, { recursive: true });
  const current = await readConfigFile();
  const next = { ...current, ...updates } as AppConfig;

  await fs.writeFile(
    CONFIG_FILE,
    `${JSON.stringify(next, null, 2)}\n`,
    { mode: 0o600 }
  );

  return next;
}

export async function ensureConfigDir(): Promise<void> {
  await fs.mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
}

export function normalizeLabel(label?: string): string {
  return label?.trim() || 'default';
}

export async function hasCredentialsConfigured(config: AppConfig): Promise<boolean> {
  if (!config.credentialsPath) return false;
  try {
    await fs.access(config.credentialsPath);
    return true;
  } catch {
    return false;
  }
}

export async function requireCredentialsPath(config: AppConfig): Promise<string> {
  if (!config.credentialsPath) {
    throw new CliError(
      'config_missing',
      'No credentialsPath configured. Run `gcalctl auth login --credentials <path>`.'
    );
  }

  const exists = await hasCredentialsConfigured(config);
  if (!exists) {
    throw new CliError('config_missing', `Configured credentialsPath does not exist: ${config.credentialsPath}`);
  }

  return config.credentialsPath;
}

export function accountLabelFromConfig(config: AppConfig): string {
  return normalizeLabel(config.accountLabel);
}
