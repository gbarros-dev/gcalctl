import { OAuth2Client, Credentials } from 'google-auth-library';
import { google } from 'googleapis';
import * as http from 'http';
import { URL } from 'url';
import { spawn } from 'child_process';
import { CliError } from '../core/errors';
import { AppConfig, accountLabelFromConfig, requireCredentialsPath } from '../core/config';
import { loadTokens, saveTokens } from './token-store';
import type { ParsedCredentialConfig } from './credentials';
import { loadCredentialsWithLabel } from './credentials';

export const CALENDAR_SCOPES = [
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
];

function createOAuthClient(config: ParsedCredentialConfig, redirectUri: string): OAuth2Client {
  return new OAuth2Client({
    clientId: config.clientId,
    clientSecret: config.clientSecret,
    redirectUri,
  });
}

function openUrlInBrowser(url: string): void {
  const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start' : 'xdg-open';
  try {
    const child = spawn(opener, [url], {
      detached: true,
      stdio: 'ignore',
    });
    child.unref();
  } catch {
    // ignore, fallback to manual copy
  }
}

function waitForAuthCode(port: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      if (!req.url) {
        res.statusCode = 400;
        res.end('Bad Request');
        return;
      }
      const parsed = new URL(req.url, `http://127.0.0.1:${port}`);
      if (parsed.pathname !== '/oauth2callback') {
        res.statusCode = 404;
        res.end('Not Found');
        return;
      }

      const code = parsed.searchParams.get('code');
      const error = parsed.searchParams.get('error');
      if (error) {
        res.statusCode = 200;
        res.end('Authorization failed. You can close this tab.');
        reject(new CliError('auth_invalid', `OAuth error: ${error}`));
        server.close();
        return;
      }

      if (!code) {
        res.statusCode = 400;
        res.end('Missing code');
        return;
      }

      res.statusCode = 200;
      res.end('Authentication succeeded. You can close this tab.');
      resolve(code);
      server.close();
    });

    server.listen(port, '127.0.0.1');

    const timeout = setTimeout(() => {
      reject(new CliError('auth_invalid', 'Timed out waiting for auth code callback.'));
      server.close();
    }, 5 * 60 * 1000);

    server.on('close', () => clearTimeout(timeout));
  });
}

export async function loginWithGoogle(config: AppConfig): Promise<{ account: string | undefined; credentials: ParsedCredentialConfig }> {
  const credentialsPath = await requireCredentialsPath(config);
  const parsed = loadCredentialsWithLabel(credentialsPath);

  const authServer = await new Promise<{ port: number }>((resolve, reject) => {
    const server = http.createServer(() => {});
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        reject(new CliError('api_error', 'Could not start localhost auth server.'));
        return;
      }
      server.close();
      resolve({ port: address.port });
    });
  });

  const redirectUri = `http://127.0.0.1:${authServer.port}/oauth2callback`;
  const oauth2Client = createOAuthClient(parsed, redirectUri);

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: CALENDAR_SCOPES,
    include_granted_scopes: true,
    prompt: 'consent',
  });

  console.log('Open this URL in your browser:\n' + authUrl);
  console.log('If the browser does not open automatically, paste the URL manually.');
  openUrlInBrowser(authUrl);

  const code = await waitForAuthCode(authServer.port);
  const tokensResp = await oauth2Client.getToken(code);
  const tokens = tokensResp.tokens as Credentials;

  if (!tokens.refresh_token) {
    throw new CliError('auth_invalid', 'Login succeeded but no refresh token was returned.');
  }

  const label = accountLabelFromConfig(config);
  await saveTokens(label, tokens);

  oauth2Client.setCredentials(tokens);
  const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
  let account: string | undefined;
  try {
    const me = await oauth2.userinfo.get();
    account = me.data.email ?? undefined;
  } catch {
    account = undefined;
  }

  return { account, credentials: parsed };
}

export async function loadSavedCredentials(config: AppConfig): Promise<Credentials | undefined> {
  const label = accountLabelFromConfig(config);
  return loadTokens(label);
}
