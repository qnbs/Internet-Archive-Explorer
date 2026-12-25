import { AiError, type AiErrorCode } from './errors';

/** Reasoning models can think for a while before the first character arrives. */
const TIMEOUT_MS = 90_000;
const MAX_WAIT_MS = 15_000;
const REPEATABLE: ReadonlySet<number> = new Set([429, 502, 503]);

const CODES: Readonly<Record<number, AiErrorCode>> = {
  401: 'INVALID_KEY',
  402: 'QUOTA',
  403: 'NO_ACCESS',
  404: 'MODEL_NOT_FOUND',
  408: 'TIMEOUT',
  429: 'RATE_LIMIT',
  504: 'TIMEOUT',
};

interface HttpAnswer {
  status: number;
  retryAfterMs: number | null;
  body: unknown;
}

const parseBody = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/** `Retry-After` is a number of seconds or a date. */
const parseRetryAfter = (value: string | null): number | null => {
  if (!value) return null;
  const seconds = Number(value);
  const ms = Number.isNaN(seconds) ? Date.parse(value) - Date.now() : seconds * 1000;
  return Number.isNaN(ms) ? null : Math.max(0, ms);
};

/** The time limit covers the whole answer: some services send headers early and the text much later. */
const fetchAnswer = async (url: string, init: RequestInit): Promise<HttpAnswer> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    return {
      status: response.status,
      retryAfterMs: parseRetryAfter(response.headers.get('Retry-After')),
      body: parseBody(await response.text()),
    };
  } catch {
    throw new AiError(controller.signal.aborted ? 'TIMEOUT' : 'NETWORK');
  } finally {
    clearTimeout(timer);
  }
};

const messageOf = (body: unknown): string => {
  const error = (body as { error?: unknown } | null)?.error;
  const message = (error as { message?: unknown } | null | undefined)?.message;
  return typeof message === 'string' ? message : '';
};

const codeFor = (status: number, message: string): AiErrorCode => {
  // Google answers a wrong key with 400, and used-up quotas arrive as 429 everywhere.
  if (status === 400 && /api key/i.test(message)) return 'INVALID_KEY';
  if (status === 429 && /quota|billing|credit/i.test(message)) return 'QUOTA';
  return CODES[status] ?? (status >= 500 ? 'UNAVAILABLE' : 'UNKNOWN');
};

const toError = ({ status, body }: HttpAnswer): AiError =>
  new AiError(codeFor(status, messageOf(body)), `HTTP ${status}`);

/** How long to wait before the one repetition, or null if there should be none. */
const repeatDelay = ({ status, retryAfterMs }: HttpAnswer): number | null =>
  REPEATABLE.has(status) && retryAfterMs !== null && retryAfterMs <= MAX_WAIT_MS
    ? retryAfterMs
    : null;

/**
 * Sends a request and returns the parsed answer. It repeats once, and only if the
 * service itself names a short waiting time.
 */
export const requestJson = async (url: string, init: RequestInit): Promise<unknown> => {
  let answer = await fetchAnswer(url, init);
  const delay = repeatDelay(answer);
  if (delay !== null) {
    await new Promise((resolve) => setTimeout(resolve, delay));
    answer = await fetchAnswer(url, init);
  }
  if (answer.status < 200 || answer.status >= 300) throw toError(answer);
  return answer.body;
};
