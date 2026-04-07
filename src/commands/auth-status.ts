import { GlobalOptions } from '../core/output';
import { AppConfig } from '../core/config';
import { loadSavedCredentials } from '../google/auth';
import { createClients } from '../google/client';

export async function runAuthStatus(config: AppConfig, global: GlobalOptions) {
  const tokens = await loadSavedCredentials(config);
  if (!tokens) {
    return { authenticated: false };
  }

  try {
    const { oauth2 } = await createClients(config);
    const me = await oauth2!.userinfo.get();
    return {
      authenticated: true,
      account: me.data.email,
      hasRefreshToken: Boolean(tokens.refresh_token),
      expiryDate: tokens.expiry_date,
      scopes: tokens.scope ? String(tokens.scope).split(' ') : [],
    };
  } catch {
    return { authenticated: false };
  }
}
