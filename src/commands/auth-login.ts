import { GlobalOptions } from '../core/output';
import { AppConfig, writeConfig } from '../core/config';
import { loginWithGoogle } from '../google/auth';

export async function runAuthLogin(config: AppConfig, options: { credentials?: string; accountLabel?: string }, global: GlobalOptions) {
  const nextConfig: Partial<AppConfig> = {};
  if (options.credentials) nextConfig.credentialsPath = options.credentials;
  if (options.accountLabel) nextConfig.accountLabel = options.accountLabel;

  if (Object.keys(nextConfig).length > 0) {
    config = await writeConfig(nextConfig);
  }

  const result = await loginWithGoogle(config);

  return {
    authenticated: true,
    account: result.account,
    credentialsPath: config.credentialsPath,
    tokenStorage: 'file',
  };
}
