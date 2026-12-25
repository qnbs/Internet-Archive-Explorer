export type AiErrorCode =
  | 'NO_API_KEY'
  | 'INVALID_KEY'
  | 'NO_ACCESS'
  | 'MODEL_NOT_FOUND'
  | 'RATE_LIMIT'
  | 'QUOTA'
  | 'NETWORK'
  | 'TIMEOUT'
  | 'UNAVAILABLE'
  | 'BLOCKED'
  | 'TRUNCATED'
  | 'EMPTY'
  | 'INVALID_FORMAT'
  | 'UNKNOWN';

/** Every failure of an AI request. The code decides which text the user sees. */
export class AiError extends Error {
  readonly code: AiErrorCode;

  constructor(code: AiErrorCode, detail = code as string) {
    super(detail);
    this.name = 'AiError';
    this.code = code;
  }
}
