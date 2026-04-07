import { toErrorPayload, type ErrorPayload } from './errors';

export type GlobalOptions = {
  json?: boolean;
  plain?: boolean;
  quiet?: boolean;
};

export function printOutput(payload: unknown, options: GlobalOptions): void {
  if (options.quiet) return;

  if (options.json) {
    if (payload === undefined) {
      console.log('{}');
      return;
    }
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  if (payload && typeof payload === 'object' && (payload as ErrorPayload).error) {
    console.error(JSON.stringify(payload, null, 2));
    return;
  }

  if (payload === undefined || payload === null) return;
  if (typeof payload === 'string') {
    console.log(payload);
    return;
  }

  if (options.plain) {
    console.log(JSON.stringify(payload));
    return;
  }

  console.log(JSON.stringify(payload, null, 2));
}

export function printErrorPayload(error: unknown, options: GlobalOptions): void {
  const payload = toErrorPayload(error);
  if (options.json) {
    console.error(JSON.stringify(payload, null, 2));
    return;
  }

  console.error(`${payload.error.code}: ${payload.error.message}`);
  if (payload.error.details) {
    for (const detail of payload.error.details) {
      console.error(`- ${String(detail)}`);
    }
  }
}
