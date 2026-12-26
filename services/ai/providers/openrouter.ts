import { z } from 'zod';
import { AiError } from '../errors';
import { requestJson } from '../http';
import { fetchCatalog, type Model } from '../openrouter/catalog';
import { authorization } from '../openrouter/connection';
import type { AiJsonSchema, AiProvider, AiReply, AiRequest } from '../types';

const answer = z.object({
  model: z.string().min(1).max(200),
  choices: z
    .array(
      z.object({
        error: z.unknown().optional(),
        finish_reason: z.string(),
        message: z.object({ content: z.string().nullable(), refusal: z.string().nullish() }),
      }),
    )
    .min(1),
  usage: z.object({ cost: z.number().nonnegative().nullish() }).nullish(),
});

function readPayload(body: unknown) {
  if ((body as { error?: unknown } | null)?.error != null) throw new AiError('UNAVAILABLE');
  const parsed = answer.safeParse(body);
  if (!parsed.success) throw new AiError('INVALID_FORMAT');
  return parsed.data;
}
function finishOf(choice: z.infer<typeof answer>['choices'][number]): AiReply['finish'] {
  if (choice.error != null) throw new AiError('UNAVAILABLE');
  if (choice.message.refusal || choice.finish_reason === 'content_filter')
    throw new AiError('BLOCKED');
  if (!['length', 'stop'].includes(choice.finish_reason)) throw new AiError('INVALID_FORMAT');
  return choice.finish_reason === 'length' ? 'truncated' : 'complete';
}
export function readReply(body: unknown): AiReply {
  const data = readPayload(body);
  const choice = data.choices[0];
  return {
    text: choice.message.content ?? '',
    finish: finishOf(choice),
    actualModel: data.model,
    cost: data.usage?.cost ?? undefined,
  };
}

function strictSchema(schema: AiJsonSchema): Record<string, unknown> {
  if (schema.type === 'string') return { ...schema };
  if (schema.type === 'array') return { ...schema, items: strictSchema(schema.items) };
  return {
    ...schema,
    additionalProperties: false,
    required: Object.keys(schema.properties),
    properties: Object.fromEntries(
      Object.entries(schema.properties).map(([key, value]) => [key, strictSchema(value)]),
    ),
  };
}

const imageSchema = z.object({
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
  data: z.string().min(4).max(4000000).base64(),
});
function validateImage(image: unknown, model: Model) {
  if (!model.images) throw new AiError('CAPABILITY');
  if (!imageSchema.safeParse(image).success) throw new AiError('INVALID_FORMAT');
}

function validate(request: AiRequest, model: Model) {
  if (model.price !== 'free') throw new AiError('PRICE');
  if (request.schema && !model.structured) throw new AiError('CAPABILITY');
  if (request.image) validateImage(request.image, model);
  validateContext(request, model.context);
}

const OUTPUT_TOKENS = 2048;
// Visual tokenization varies by model. Reserve room for image tiles and framing.
// This is an admission margin, not a usage or cost estimate.
const IMAGE_RESERVE = 8192;

function validateContext(request: AiRequest, context: number) {
  const bytes = new TextEncoder().encode(request.system + request.prompt).length;
  const schemaBytes = request.schema
    ? new TextEncoder().encode(JSON.stringify(strictSchema(request.schema))).length
    : 0;
  const imageAllowance = request.image ? IMAGE_RESERVE : 0;
  if (bytes + schemaBytes + imageAllowance + OUTPUT_TOKENS > context) throw new AiError('CONTEXT');
}

function payload({ prompt, system, image, schema }: AiRequest, model: string) {
  const content = image
    ? [
        { type: 'text', text: prompt },
        {
          type: 'image_url',
          image_url: { url: 'data:' + image.mimeType + ';base64,' + image.data },
        },
      ]
    : prompt;
  return {
    model,
    stream: false,
    max_tokens: OUTPUT_TOKENS,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content },
    ],
    provider: {
      data_collection: 'deny',
      allow_fallbacks: false,
      require_parameters: true,
      max_price: { prompt: 0, completion: 0, request: 0, image: 0 },
    },
    ...(schema && {
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'answer', strict: true, schema: strictSchema(schema) },
      },
    }),
  };
}

export const openRouterProvider: AiProvider = {
  async send(request, modelId) {
    const headers = { ...authorization(), 'Content-Type': 'application/json' };
    const list = await fetchCatalog(request.signal);
    const model = list.find((entry) => entry.id === modelId);
    if (!model) throw new AiError('MODEL_NOT_FOUND');
    validate(request, model);
    const body = await requestJson('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers,
      signal: request.signal,
      body: JSON.stringify(payload(request, modelId)),
    });
    return readReply(body);
  },
};
