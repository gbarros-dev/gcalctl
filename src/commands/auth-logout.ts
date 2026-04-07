import { GlobalOptions } from '../core/output';
import { AppConfig, accountLabelFromConfig } from '../core/config';
import { deleteTokens } from '../google/token-store';

export async function runAuthLogout(config: AppConfig, options: unknown, global: GlobalOptions) {
  const label = accountLabelFromConfig(config);
  await deleteTokens(label);
  return { loggedOut: true };
}
