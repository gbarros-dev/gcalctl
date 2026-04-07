# gcalctl — Google Calendar CLI plan

## Why this should exist

We already have a native Apple Calendar CLI (`calctl`) for EventKit/macOS.
What we need now is the equivalent for Google Calendar:

- stable
- scriptable
- JSON-first
- automation-friendly
- suitable for OpenClaw and other agents

This should not depend on `gcalcli` as the long-term foundation.
The right move is to build our own CLI directly on the Google Calendar API.

---

## Project goal

Build a clean open-source Google Calendar CLI called **`gcalctl`**.

It should:

- authenticate with Google cleanly
- expose a predictable command surface
- provide stable JSON output
- support both human and automation workflows
- mirror the good ergonomics of `calctl`

---

## Product goals

### Must have

- doctor / health check
- OAuth login flow
- list calendars
- agenda/date-range views
- search events
- create events
- update events
- delete events
- JSON output

### Should have

- stable event identifiers
- calendar selection by ID
- dry-run for mutations
- explicit recurrence-scope handling
- free/busy queries
- predictable exit codes
- machine-readable errors

### Nice to have

- shell completions
- token storage in macOS Keychain
- Homebrew install story
- multiple Google accounts
- colors/human-readable pretty output

---

## Non-goals for v1

Do **not** overbuild early.

Avoid in v1:

- Outlook/Microsoft support
- CalDAV support
- a sync daemon
- a GUI app
- a merged Apple+Google calendar abstraction
- team/admin enterprise policy tooling

---

## Architecture recommendation

## Core recommendation

Build `gcalctl` in **TypeScript / Node.js**.

Why:

- Google auth flows are straightforward there
- official client libraries are mature enough
- much faster iteration than Swift here
- cross-platform by default
- simpler packaging for an OSS CLI

### Proposed stack

- **Language:** TypeScript
- **Runtime:** Node.js
- **CLI framework:** `commander` or `yargs`
- **Google API client:** `googleapis`
- **Auth helper:** `google-auth-library`
- **Validation:** `zod` for config/response shaping
- **Output:** custom JSON/plain formatting layer

My default recommendation:

- `commander`
- `googleapis`
- `zod`

---

## Authentication model

This is the most important design choice.

## Recommended auth path

Use:

- **Google OAuth desktop app credentials**
- **offline access / refresh token**
- local secure token storage

We already validated that the Google credential file on this machine is the right kind of OAuth client for this plan.

## Desired UX

```bash
gcalctl doctor
gcalctl auth login
gcalctl auth status
gcalctl calendars --json
```

### `auth login` flow

1. Read client credentials from configured path
2. Generate consent URL
3. Open browser or print URL
4. Receive callback or paste auth code
5. Exchange for tokens
6. Persist refresh token securely

## Token storage recommendation

### Best practical choice on macOS

- store refresh token in **macOS Keychain**
- store non-secret config in a local config file

### Acceptable fallback for early development

- store token JSON in a local config directory with restrictive permissions

Recommended split:

- client credentials path in config
- refresh/access token in Keychain or dedicated auth file

---

## Config model

Suggested config location:

```text
~/.config/gcalctl/config.json
```

Suggested structure:

```json
{
  "credentialsPath": "/Users/gbarros-mini/Developer/secrets/google-oauth.json",
  "defaultCalendarId": "primary",
  "accountLabel": "personal"
}
```

If using local token-file fallback:

```text
~/.config/gcalctl/tokens.json
```

If using Keychain:
- token material stored by service name like `gcalctl`
- keyed by account/profile label

---

## Command surface

## Core commands

```bash
gcalctl doctor
gcalctl auth login
gcalctl auth status
gcalctl auth logout
gcalctl calendars
gcalctl agenda --today
gcalctl agenda --tomorrow
gcalctl agenda --week
gcalctl agenda --from 2026-04-07 --to 2026-04-14
gcalctl search dentist
gcalctl add --calendar-id primary --title "Call" --start "2026-04-08 15:00" --end "2026-04-08 15:30"
gcalctl update --id <event-id> --title "Updated title"
gcalctl delete --id <event-id>
gcalctl freebusy --from 2026-04-08T09:00:00+02:00 --to 2026-04-08T18:00:00+02:00
```

## Output flags

```bash
--json
--plain
--quiet
```

## Filtering flags

```bash
--calendar <name>
--calendar-id <id>
--limit <n>
--details
--include-location
--include-notes
--include-url
```

## Mutation-safety flags

```bash
--dry-run
--this-event
--this-and-future
--entire-series
```

---

## Output model

Same philosophy as `calctl`:

- human-readable by default
- stable JSON for automation
- slim JSON by default
- detailed fields opt-in

### Default event JSON

```json
{
  "id": "abc123",
  "calendarId": "primary",
  "calendar": "Personal",
  "title": "Call",
  "start": "2026-04-08T15:00:00+02:00",
  "end": "2026-04-08T15:30:00+02:00",
  "allDay": false,
  "readOnly": false
}
```

### Optional fields only when requested

- location
- notes/description
- url / hangout link / conference metadata if needed

---

## Data model decisions

## Calendar targeting

Support both:

- `--calendar <name>`
- `--calendar-id <id>`

Prefer `--calendar-id` for automation.

If name matches multiple calendars:
- fail with an ambiguity error
- include matching candidates in JSON error details

## Event identifiers

Use the native Google Calendar event ID.

Also include:
- calendar ID
- recurring event metadata when relevant

---

## Recurrence strategy

Recurring events must be handled conservatively.

### v1 policy

Allow reading recurring instances normally.

For mutation:
- require explicit scope on recurring targets:
  - `--this-event`
  - `--this-and-future`
  - `--entire-series`

Do not silently guess.

---

## Error model

Need clear machine-readable errors.

Suggested categories:

- auth_required
- auth_invalid
- calendar_not_found
- ambiguous_calendar
- event_not_found
- invalid_date_time
- read_only_calendar
- recurring_scope_required
- rate_limited
- api_error

Example JSON error:

```json
{
  "error": {
    "code": "calendar_not_found",
    "message": "Calendar 'Personal' was not found",
    "details": ["primary", "team-calendar@group.calendar.google.com"]
  }
}
```

---

## Doctor command

`gcalctl doctor` should answer:

- is config present?
- are credentials present?
- is auth completed?
- which account is active?
- how many calendars are visible?
- can the API be reached?

Suggested JSON:

```json
{
  "backend": "google-calendar-api",
  "authenticated": true,
  "account": "gbarros1095@gmail.com",
  "calendarCount": 7,
  "defaultCalendarId": "primary",
  "tokenStorage": "keychain"
}
```

---

## Repository structure

```text
gcalctl/
  package.json
  tsconfig.json
  README.md
  LICENSE
  CHANGELOG.md
  src/
    cli.ts
    commands/
      doctor.ts
      auth-login.ts
      auth-status.ts
      auth-logout.ts
      calendars.ts
      agenda.ts
      search.ts
      add.ts
      update.ts
      delete.ts
      freebusy.ts
    core/
      config.ts
      errors.ts
      output.ts
      dates.ts
      models.ts
      recurrence.ts
    google/
      auth.ts
      client.ts
      calendars.ts
      events.ts
      freebusy.ts
      token-store.ts
  tests/
    dates.test.ts
    parser.test.ts
    errors.test.ts
    output.test.ts
  docs/
    cli-spec.md
    auth.md
    token-storage.md
```

---

## Milestones

## Milestone 0 — design spike

Goal:
- lock the command surface and auth approach

Tasks:
- define commands
- define JSON schema
- define token storage strategy
- define recurrence policy
- define config locations

Deliverable:
- spec doc
- auth flow notes

## Milestone 1 — auth foundation

Goal:
- make Google auth work end-to-end

Tasks:
- read OAuth desktop credentials
- implement `doctor`
- implement `auth login`
- implement token persistence
- implement `auth status`

Deliverable:
- authenticated local CLI

## Milestone 2 — read path

Goal:
- useful inspection commands

Tasks:
- `calendars`
- `agenda`
- `search`
- JSON output
- `--limit`
- `--calendar-id`

Deliverable:
- reliable read-only v0.1

## Milestone 3 — mutations

Goal:
- full CRUD

Tasks:
- `add`
- `update`
- `delete`
- `--dry-run`
- clear/unset behavior
- recurrence-scope rules

Deliverable:
- mutation-capable v0.2

## Milestone 4 — advanced behavior

Goal:
- stronger operational usefulness

Tasks:
- `freebusy`
- richer errors
- multi-account groundwork
- Keychain-backed token storage if not already done
- packaging polish

Deliverable:
- strong v1 candidate

---

## Testing strategy

## Unit tests

Automate:
- date parsing
- argument parsing
- config loading
- output shape
- recurrence flag validation
- error serialization

## Integration tests

Use a real Google account only for opt-in/manual integration tests:
- login flow
- list calendars
- agenda range
- create test event
- update test event
- delete test event
- recurring event safeguards

For mutation tests:
- use a dedicated test calendar if possible
- always clean up created events

---

## Risks

### 1. OAuth complexity
Consent flow and token refresh logic can get messy.

Mitigation:
- keep auth isolated in its own module
- test refresh behavior early

### 2. Token storage choices
Security vs convenience tradeoff.

Mitigation:
- start simple but design for Keychain
- keep config and secrets separate

### 3. Google API quirks
Recurring events, conference data, and event patch semantics can be annoying.

Mitigation:
- keep recurrence rules explicit
- use dry-run previews
- keep v1 conservative

### 4. Scope creep
It’s easy to turn this into a “calendar platform.”

Mitigation:
- keep the CLI sharp and small
- no multi-provider abstraction in v1

---

## OpenClaw integration strategy

Do **not** bake OpenClaw-specific behavior directly into `gcalctl`.

Recommended pattern:

- `gcalctl` stays generic and OSS-friendly
- later create an OpenClaw skill such as `google-calendar`
- that skill uses `gcalctl --json` underneath

That mirrors the right separation used for `calctl`.

---

## Recommended immediate next steps

1. Create the Node/TypeScript project scaffold in this repo
2. Write `docs/cli-spec.md`
3. Implement `doctor`
4. Implement `auth login` + token persistence
5. Implement `calendars`
6. Verify against Guil’s Google account before building mutations

---

## Implementation constraints for the first Codex pass

- Do not use `~/Downloads/google.json` directly if it contains multiple JSON objects; extract the valid Google OAuth installed-app client object into a clean credentials file first.
- Do not rely on environment variables for auth.
- Do not print secrets, tokens, refresh tokens, access tokens, or client secrets in logs or stdout.
- Do not commit credential files or token files.
- First implementation scope is limited to:
  - `doctor`
  - `auth login`
  - `auth status`
  - `calendars`
  - `agenda`
  - `search`
- Mutations, recurrence editing, freebusy, multi-account, and OpenClaw skill integration are out of scope for the first pass unless explicitly requested.
- Prefer a stable config contract early, including credentials path, account label, default calendar id, and token storage mode.
- Use OAuth desktop app credentials with offline access and make refresh-token acquisition work reliably.
- Done means:
  - build passes
  - tests pass
  - login works
  - calendars list works
  - today agenda works
  - search works
  - JSON output is stable
  - no env vars are required

## Recommendation in one sentence

Build **`gcalctl`** as a TypeScript-based Google Calendar API CLI with OAuth desktop auth, refresh-token persistence, stable JSON output, and the same safety/automation philosophy that made `calctl` useful.
