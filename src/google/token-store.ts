import { promises as fs } from 'fs';
import * as path from 'path';
import * as os from 'os';
import type { Credentials } from 'google-auth-library';
import { ensureConfigDir } from '../core/config';

const STORAGE_DIR = path.join(os.homedir(), '.config', 'gcalctl');
const STORAGE_FILE = path.join(STORAGE_DIR, 'tokens.json');

export type StoredTokenEnvelope = {
  [accountLabel: string]: Credentials;
};

async function readStore(): Promise<StoredTokenEnvelope> {
  try {
    const raw = await fs.readFile(STORAGE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null) return parsed as StoredTokenEnvelope;
  } catch {
    return {};
  }
  return {};
}

export async function loadTokens(accountLabel: string): Promise<Credentials | undefined> {
  const store = await readStore();
  return store[accountLabel];
}

export async function saveTokens(accountLabel: string, tokens: Credentials): Promise<void> {
  await ensureConfigDir();
  const store = await readStore();
  store[accountLabel] = tokens;
  await fs.writeFile(
    STORAGE_FILE,
    `${JSON.stringify(store, null, 2)}\n`,
    { mode: 0o600 }
  );
}

export async function deleteTokens(accountLabel: string): Promise<void> {
  const store = await readStore();
  if (!store[accountLabel]) return;
  delete store[accountLabel];
  await fs.writeFile(STORAGE_FILE, `${JSON.stringify(store, null, 2)}\n`, { mode: 0o600 });
}

export function getTokenStorageMode(): 'file' {
  return 'file';
}

