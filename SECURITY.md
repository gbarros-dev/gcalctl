# Security Policy

## Reporting security issues

Please do not open public issues for security-sensitive disclosures.

- Email security reports to: _[to be configured by maintainer]_  
- Use a clear subject like `[SECURITY] gcalctl`.
- Include reproduction steps and impact.

## Sensitive material handling

This project uses Google OAuth credentials and user tokens.

Do not commit or share:

- Google OAuth client secrets (`google.json`)
- User token caches (`~/.config/gcalctl/tokens.json`)
- Any real calendar identifiers tied to private environments

## Supported security model

- OAuth credentials are read from the configured file path (`google.json` by default in setup).
- Per-user tokens are persisted per-account under the user config directory:
  - `~/.config/gcalctl/tokens.json`
- Tokens are not printed by default and can be cleared with:

```bash
gcalctl auth logout
```

## Disclosure response

Known vulnerabilities should be acknowledged and triaged as quickly as possible.
