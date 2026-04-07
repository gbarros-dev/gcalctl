export type ErrorCode =
  | 'auth_required'
  | 'auth_invalid'
  | 'config_missing'
  | 'invalid_config'
  | 'invalid_date_time'
  | 'calendar_not_found'
  | 'ambiguous_calendar'
  | 'rate_limited'
  | 'api_error'
  | 'unexpected_error';

export type ErrorPayload = {
  error: {
    code: ErrorCode;
    message: string;
    details?: unknown[];
  };
};

const EXIT_CODE: Record<ErrorCode, number> = {
  auth_required: 2,
  auth_invalid: 3,
  config_missing: 4,
  invalid_config: 5,
  invalid_date_time: 6,
  calendar_not_found: 7,
  ambiguous_calendar: 8,
  rate_limited: 9,
  api_error: 10,
  unexpected_error: 20,
};

export class CliError extends Error {
  public readonly code: ErrorCode;
  public readonly details?: unknown[];
  public readonly exitCode: number;

  constructor(code: ErrorCode, message: string, details?: unknown[]) {
    super(message);
    this.name = 'CliError';
    this.code = code;
    this.details = details;
    this.exitCode = EXIT_CODE[code] ?? 20;
  }

  toPayload(): ErrorPayload {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.details ? { details: this.details } : {}),
      },
    };
  }
}

export function toErrorPayload(error: unknown): ErrorPayload {
  if (error instanceof CliError) return error.toPayload();
  if (error instanceof Error) {
    return {
      error: {
        code: 'unexpected_error',
        message: error.message,
      },
    };
  }
  return {
    error: {
      code: 'unexpected_error',
      message: 'Unexpected error',
    },
  };
}
