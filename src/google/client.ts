import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { AppConfig, requireCredentialsPath, accountLabelFromConfig } from '../core/config';
import { CliError } from '../core/errors';
import { loadCredentialsWithLabel } from './credentials';
import { loadTokens } from './token-store';

export async function resolveOAuth2Client(config: AppConfig): Promise<OAuth2Client> {
  const credentialPath = await requireCredentialsPath(config);
  const { clientId, clientSecret } = loadCredentialsWithLabel(credentialPath);
  const oauth2Client = new OAuth2Client({
    clientId,
    clientSecret,
  });

  const token = await loadTokens(accountLabelFromConfig(config));
  if (!token) {
    throw new CliError('auth_required', 'No stored token found. Run `gcalctl auth login`.');
  }

  oauth2Client.setCredentials(token);

  oauth2Client.on('tokens', async (tokens) => {
    // Persist refresh token updates lazily in auth.ts flow.
    if (tokens.refresh_token) {
      // ignored in this narrow path; kept to avoid unhandled event.
    }
  });

  await oauth2Client.getAccessToken();
  return oauth2Client;
}

export async function createClients(config: AppConfig): Promise<{
  calendar: ReturnType<typeof google.calendar>;
  oauth2Client: OAuth2Client;
  oauth2?: ReturnType<typeof google.oauth2>;
}> {
  const oauth2Client = await resolveOAuth2Client(config);
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
  const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });

  return { calendar, oauth2Client, oauth2 };
}
