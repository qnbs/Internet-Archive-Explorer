import { getDefaultStore } from 'jotai';
import type { z } from 'zod';
import { resolveGeminiModel, settingsAtom } from '@/store/settings';
import { AiError } from './errors';
import { parseJsonAnswer, stripReasoning } from './parse';
import { geminiProvider } from './providers/gemini';
import type { AiJsonSchema, AiReply, AiRequest } from './types';

const MIN_INTERVAL_MS = 300;
let nextStart = 0;

/** Keeps a short distance between requests, also when several start at once. */
const waitForTurn = async (): Promise<void> => {
  const start = Math.max(Date.now(), nextStart);
  nextStart = start + MIN_INTERVAL_MS;
  const delay = start - Date.now();
  if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
};

const send = async (request: AiRequest): Promise<AiReply> => {
  await waitForTurn();
  const model = resolveGeminiModel(getDefaultStore().get(settingsAtom)?.geminiModel);
  const reply = await geminiProvider.send(request, model);
  if (reply.finish === 'blocked') throw new AiError('BLOCKED');
  const text = stripReasoning(reply.text);
  if (!text) throw new AiError(reply.finish === 'truncated' ? 'TRUNCATED' : 'EMPTY');
  return { ...reply, text };
};

/** Asks the chosen model for text. An answer that was cut off ends with an ellipsis. */
export const generateText = async (request: Omit<AiRequest, 'schema'>): Promise<string> => {
  const { text, finish } = await send(request);
  return finish === 'truncated' ? `${text} …` : text;
};

/** Asks the chosen model for JSON and returns it only if it has the expected form. */
export const generateJson = async <T>(
  request: AiRequest & { schema: AiJsonSchema },
  expected: z.ZodType<T>,
): Promise<T> => {
  const { text, finish } = await send(request);
  try {
    return parseJsonAnswer(text, expected);
  } catch (error) {
    throw finish === 'truncated' ? new AiError('TRUNCATED') : error;
  }
};
