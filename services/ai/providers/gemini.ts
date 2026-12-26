import { z } from 'zod';
import { resolveGeminiApiKey } from '@/services/geminiApiKeyStorage';
import { clearStoredOAuthToken, getValidAccessToken } from '@/services/geminiAuthStorage';
import { AiError } from '../errors';
import { requestJson } from '../http';
import type { AiJsonSchema, AiProvider, AiReply, AiRequest } from '../types';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

const answerSchema = z.object({
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
  candidates: z
    .array(
      z.object({
        finishReason: z.string().optional(),
        content: z
          .object({
            parts: z
              .array(z.object({ text: z.string().optional(), thought: z.boolean().optional() }))
              .optional(),
          })
          .optional(),
      }),
    )
    .optional(),
});

type Candidate = NonNullable<z.infer<typeof answerSchema>['candidates']>[number];

/** Gemini writes the type names in capitals and lists the required fields. */
const toGeminiSchema = (schema: AiJsonSchema): Record<string, unknown> => {
  const base = { type: schema.type.toUpperCase(), description: schema.description };
  if (schema.type === 'array') return { ...base, items: toGeminiSchema(schema.items) };
  if (schema.type === 'object') {
    const fields = Object.entries(schema.properties);
    return {
      ...base,
      properties: Object.fromEntries(fields.map(([key, field]) => [key, toGeminiSchema(field)])),
      required: fields.map(([key]) => key),
    };
  }
  return base;
};

const toBody = ({ system, prompt, image, schema }: AiRequest) => ({
  systemInstruction: { parts: [{ text: system }] },
  contents: [
    { role: 'user', parts: [{ text: prompt }, ...(image ? [{ inlineData: image }] : [])] },
  ],
  ...(schema && {
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: toGeminiSchema(schema),
    },
  }),
});

const FINISH: Readonly<Record<string, AiReply['finish']>> = {
  STOP: 'complete',
  MAX_TOKENS: 'truncated',
};

const textOf = (candidate: Candidate): string =>
  (candidate.content?.parts ?? [])
    .filter((part) => !part.thought)
    .map((part) => part.text ?? '')
    .join('');

const toReply = (body: unknown): AiReply => {
  const answer = answerSchema.safeParse(body);
  if (!answer.success) throw new AiError('INVALID_FORMAT');
  const candidate = answer.data.candidates?.[0];
  if (!candidate) {
    return { text: '', finish: answer.data.promptFeedback?.blockReason ? 'blocked' : 'complete' };
  }
  const reason = candidate.finishReason ?? 'STOP';
  return { text: textOf(candidate), finish: FINISH[reason] ?? 'blocked' };
};

/** A Google sign-in comes first, then the key the user entered. */
const authHeaders = (token: string | null): Record<string, string> => {
  if (token) return { Authorization: `Bearer ${token}` };
  const key = resolveGeminiApiKey();
  if (!key) throw new AiError('NO_API_KEY');
  return { 'x-goog-api-key': key };
};

function forgetRejectedToken(error: unknown, token: string | null) {
  if (!token || !(error instanceof AiError)) return;
  if (!['INVALID_KEY', 'NO_ACCESS'].includes(error.code)) return;
  if (token === getValidAccessToken()) clearStoredOAuthToken();
}

export const geminiProvider: AiProvider = {
  send: async (request, model) => {
    const token = getValidAccessToken();
    const headers = { 'Content-Type': 'application/json', ...authHeaders(token) };
    try {
      return toReply(
        await requestJson(`${API_BASE}/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST',
          signal: request.signal,
          headers,
          body: JSON.stringify(toBody(request)),
        }),
      );
    } catch (error) {
      if (!request.signal?.aborted) forgetRejectedToken(error, token);
      throw error;
    }
  },
};
