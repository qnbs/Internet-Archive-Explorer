import { AiError, type AiErrorCode } from './errors';

/** Reasoning models can think for a while before the first character arrives. */
const TIMEOUT_MS = 90_000;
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

function requestDeadline(signal?: AbortSignal | null) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) throw new AiError('CANCELLED');
  signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(cancel, TIMEOUT_MS);
  return {
    signal: controller.signal,
    release() {
      signal?.removeEventListener('abort', cancel);
      clearTimeout(timer);
    },
  };
}

/** The deadline covers the body as well as the headers. */
const fetchAnswer = async (url: string, init: RequestInit): Promise<HttpAnswer> => {
  const deadline = requestDeadline(init.signal);
  try {
    const response = await fetch(url, {
      ...init,
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: deadline.signal,
    });
    const body = parseBody(await response.text());
    deadline.signal.throwIfAborted();
    return {
      status: response.status,
      retryAfterMs: parseRetryAfter(response.headers.get('Retry-After')),
      body,
    };
  } catch {
    if (init.signal?.aborted) throw new AiError('CANCELLED');
    throw new AiError(deadline.signal.aborted ? 'TIMEOUT' : 'NETWORK');
  } finally {
    deadline.release();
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

const toError = ({ status, body, retryAfterMs }: HttpAnswer): AiError =>
  new AiError(codeFor(status, messageOf(body)), `HTTP ${status}`, retryAfterMs);

/** Never replay an inference or single-use code. The caller decides when to try again. */
export const requestJson = async (url: string, init: RequestInit): Promise<unknown> => {
  const answer = await fetchAnswer(url, init);
  if (answer.status < 200 || answer.status >= 300) throw toError(answer);
  return answer.body;
};
