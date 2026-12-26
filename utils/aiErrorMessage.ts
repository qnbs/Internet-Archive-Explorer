import { AiError, type AiErrorCode } from '@/services/ai/errors';

type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

const TEXT_KEYS: Readonly<Record<AiErrorCode, string>> = {
  CAPABILITY: 'common:aiErrors.capability',
  PRICE: 'common:aiErrors.price',
  CONTEXT: 'common:aiErrors.context',
  DISABLED: 'common:aiErrors.disabled',
  CANCELLED: 'common:aiErrors.cancelled',
  NO_API_KEY: 'settings:apiKey.noKeyConfigured',
  INVALID_KEY: 'common:aiErrors.invalidKey',
  NO_ACCESS: 'common:aiErrors.noAccess',
  MODEL_NOT_FOUND: 'common:aiErrors.modelNotFound',
  RATE_LIMIT: 'common:aiErrors.rateLimit',
  QUOTA: 'common:aiErrors.quota',
  NETWORK: 'common:aiErrors.network',
  TIMEOUT: 'common:aiErrors.timeout',
  UNAVAILABLE: 'common:aiErrors.unavailable',
  BLOCKED: 'common:aiErrors.blocked',
  TRUNCATED: 'common:aiErrors.truncated',
  EMPTY: 'common:aiErrors.empty',
  INVALID_FORMAT: 'common:aiErrors.invalidFormat',
  UNKNOWN: 'common:aiErrors.unknown',
};

/** What went wrong and what helps, in the language of the app. Never shows raw provider texts. */
export const formatAiError = (error: unknown, t: TranslateFn): string =>
  t(TEXT_KEYS[error instanceof AiError ? error.code : 'UNKNOWN']);
