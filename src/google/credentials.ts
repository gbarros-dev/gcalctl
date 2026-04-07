import { readFileSync } from 'fs';
import { CliError } from '../core/errors';

export interface ParsedCredentialConfig {
  clientId: string;
  clientSecret: string;
  redirectUris?: string[];
}

function extractClient(raw: unknown): ParsedCredentialConfig | null {
  if (!raw || typeof raw !== 'object') return null;

  const asObj = raw as Record<string, unknown>;
  const direct = (entry: Record<string, unknown>): ParsedCredentialConfig | null => {
    if (typeof entry.client_id === 'string' && typeof entry.client_secret === 'string') {
      const redirects = Array.isArray(entry.redirect_uris) ? entry.redirect_uris.filter((value) => typeof value === 'string') as string[] : [];
      return { clientId: entry.client_id, clientSecret: entry.client_secret, redirectUris: redirects };
    }
    return null;
  };

  if (asObj.installed && typeof asObj.installed === 'object') {
    const hit = direct(asObj.installed as Record<string, unknown>);
    if (hit) return hit;
  }

  if (asObj.web && typeof asObj.web === 'object') {
    const hit = direct(asObj.web as Record<string, unknown>);
    if (hit) return hit;
  }

  const directRoot = direct(asObj);
  if (directRoot) return directRoot;

  if (Array.isArray((asObj as { data?: unknown[] }).data)) {
    for (const item of (asObj as { data: unknown[] }).data) {
      if (!item || typeof item !== 'object') continue;
      const hit = direct(item as Record<string, unknown>);
      if (hit) return hit;
    }
  }

  if (Array.isArray(asObj)) {
    for (const item of asObj) {
      if (!item || typeof item !== 'object') continue;
      const hit = direct(item as Record<string, unknown>);
      if (hit) return hit;
    }
  }

  return null;
}

function parseJsonCandidates(content: string): unknown[] {
  try {
    return [JSON.parse(content)];
  } catch {
    // continue and attempt multi-object extraction
  }

  const candidates: unknown[] = [];
  const text = content;
  let index = 0;

  while (index < text.length) {
    while (index < text.length && /\s/.test(text[index])) index += 1;
    if (index >= text.length) break;
    if (text[index] !== '{' && text[index] !== '[') {
      index += 1;
      continue;
    }

    const openChar = text[index];
    const closeChar = openChar === '{' ? '}' : ']';
    let depth = 0;
    let inString = false;
    let escaped = false;
    const start = index;

    for (; index < text.length; index += 1) {
      const ch = text[index];
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === '"') {
          inString = false;
        }
        continue;
      }

      if (ch === '"') {
        inString = true;
        continue;
      }

      if (ch === openChar) depth += 1;
      if (ch === closeChar) {
        depth -= 1;
        if (depth === 0) {
          const chunk = text.slice(start, index + 1);
          try {
            candidates.push(JSON.parse(chunk));
          } catch {
            // ignore invalid chunks
          }
          index += 1;
          break;
        }
      }
    }
  }

  return candidates;
}

function loadCredentialCandidatesFromContent(content: string): ParsedCredentialConfig[] {
  const parsed = parseJsonCandidates(content);
  const results: ParsedCredentialConfig[] = [];
  for (const candidate of parsed) {
    const client = extractClient(candidate);
    if (client) results.push(client);
    if (Array.isArray(candidate as unknown[])) {
      for (const nested of candidate as unknown[]) {
        const nestedClient = extractClient(nested);
        if (nestedClient) results.push(nestedClient);
      }
    }
    if (candidate && typeof candidate === 'object' && ('data' in candidate)) {
      const maybeData = (candidate as { data?: unknown }).data;
      if (Array.isArray(maybeData)) {
        for (const nested of maybeData) {
          const nestedClient = extractClient(nested as Record<string, unknown>);
          if (nestedClient) results.push(nestedClient);
        }
      }
    }
  }
  return results;
}

export function loadCredentialsWithLabel(path: string): ParsedCredentialConfig {
  const raw = readFileSync(path, 'utf8');
  const candidates = loadCredentialCandidatesFromContent(raw);
  const found = candidates.find((item) => Boolean(item.clientId && item.clientSecret));
  if (!found) {
    throw new CliError('invalid_config', 'Credentials file does not contain supported OAuth client credentials.');
  }
  return found;
}
