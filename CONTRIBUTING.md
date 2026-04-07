# Contributing to gcalctl

Thanks for helping improve this project.

## How to contribute

1. Fork or clone the repository.
2. Create a feature branch.
3. Make focused changes.
4. Run:

```bash
npm install
npm run build
```

5. Open a pull request with a concise description.

## Expected PR format

- Keep behavior changes in scope.
- Include usage notes for any CLI behavior changes.
- Add/update tests where practical.
- Remove secrets from examples and commits.

## Development notes

- Node.js 18+ is required.
- Runtime output and errors are CLI-facing; avoid breaking output shape for `--json` mode unless explicitly versioned.
- Keep credentials handling centralized in `src/google/credentials.ts` and CLI config behavior in `src/core/config.ts`.
