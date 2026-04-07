# gcalctl

Google Calendar CLI (TypeScript).

## What this is

`gcalctl` is a lightweight terminal tool for interacting with Google Calendar:

- Authentication via OAuth desktop credentials
- Scriptable JSON output for automation
- Human-friendly defaults
- Predictable command structure and error payloads

## Installation

```bash
npm install
npm run build
```

Run directly with:

```bash
npm start -- doctor --json
```

Or from a build/package install:

```bash
node dist/cli.js --help
```

## Quick setup

Each user still needs to authenticate once, but teams usually share one OAuth client config.

1. Download the OAuth client JSON from Google Cloud Console (desktop app / installed app).
2. Save it as `google.json` in the project directory (or any path you prefer).
3. Run:

```bash
gcalctl auth login --credentials google.json --account-label default --json
```

4. Open the browser URL to grant access and complete the OAuth callback.

Required token and runtime config are stored only in your user home config:

- `~/.config/gcalctl/config.json`
- `~/.config/gcalctl/tokens.json` (file mode `0600`)

## Commands

- `gcalctl doctor`
- `gcalctl auth login --credentials <path> [--account-label <label>]`
- `gcalctl auth status`
- `gcalctl auth logout`
- `gcalctl calendars [--limit <n>]`
- `gcalctl agenda [--today|--tomorrow|--week|--from --to|--calendar ...]`
- `gcalctl search <query> [--calendar-id|--calendar <name>]`

Global output flags:

- `--json`: pretty JSON output
- `--plain`: one-line JSON output
- `--quiet` / `-q`: suppress success output

## Secure project setup (for OSS usage)

- Do **not** commit real OAuth credentials or tokens.
- Keep `google.json` local and out of source control (ignored by git).
- Share credentials through a secret manager or secure internal process.
- If you need to publish example config, copy `google.example.json` and replace placeholder values.

## Security

See [SECURITY.md](SECURITY.md) and [LICENSE](LICENSE) for policy and terms.
