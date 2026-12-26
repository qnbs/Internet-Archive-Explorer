import type { z } from 'zod';
import { AiError } from './errors';
import { parseJsonAnswer, stripReasoning } from './parse';
import { adapters } from './registry';
import { bindRequest } from './session';
import type { AiJsonSchema, AiReply, AiRequest } from './types';

const MIN_INTERVAL_MS = 300;
let lastStart = 0;

function pause(delay: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const cancel = () => {
      clearTimeout(timer);
      reject(new AiError('CANCELLED'));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', cancel);
      resolve();
    }, delay);
    signal.addEventListener('abort', cancel, { once: true });
  });
}

/** Cancelled jobs leave no reserved slots behind. */
async function waitForTurn(signal: AbortSignal) {
  while (!signal.aborted) {
    const now = Date.now();
    const delay = MIN_INTERVAL_MS - (now - lastStart);
    if (delay <= 0 || delay > MIN_INTERVAL_MS) {
      lastStart = now;
      return;
    }
    await pause(delay, signal);
  }
  throw new AiError('CANCELLED');
}

function validateReply(reply: AiReply): AiReply {
  if (reply.finish === 'blocked') throw new AiError('BLOCKED');
  const text = stripReasoning(reply.text);
  if (!text) throw new AiError(reply.finish === 'truncated' ? 'TRUNCATED' : 'EMPTY');
  return { ...reply, text };
}

const send = async (request: AiRequest): Promise<AiReply> => {
  const job = bindRequest(request.signal);
  try {
    await waitForTurn(job.signal);
    if (job.signal.aborted) throw new AiError('CANCELLED');
    const reply = await adapters[job.provider].send({ ...request, signal: job.signal }, job.model);
    if (job.signal.aborted) throw new AiError('CANCELLED');
    const result = validateReply(reply);
    request.onReply?.({
      provider: job.provider,
      model: job.model,
      actualModel: result.actualModel,
      cost: result.cost,
    });
    return result;
  } finally {
    job.release();
  }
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
  if (finish === 'truncated') throw new AiError('TRUNCATED');
  return parseJsonAnswer(text, expected);
};
