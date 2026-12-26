import { z } from 'zod';
import { AiError } from '../errors';
import { requestJson } from '../http';
import { priceClass } from './pricing';

const entry = z.object({
  id: z
    .string()
    .max(200)
    .regex(/^~?[\w.-]+\/[\w.:-]+$/),
  name: z.string().trim().min(1).max(400),
  context_length: z.number().int().positive(),
  expiration_date: z.iso.date().nullish(),
  architecture: z.object({
    input_modalities: z.array(z.string()),
    output_modalities: z.array(z.string()),
  }),
  supported_parameters: z.array(z.string()),
  pricing: z.record(z.string(), z.unknown()),
});
const response = z.object({ data: z.array(z.unknown()).max(5000) });

function rows(payload: unknown) {
  const parsed = response.safeParse(payload);
  if (!parsed.success) throw new AiError('INVALID_FORMAT');
  return parsed.data.data;
}

export function parseCatalog(payload: unknown, now = Date.now()) {
  const seen = new Set<string>();
  const models = [];
  for (const raw of rows(payload)) {
    const parsed = entry.safeParse(raw);
    if (!parsed.success) continue;
    const model = parsed.data;
    if (seen.has(model.id)) throw new AiError('INVALID_FORMAT');
    seen.add(model.id);
    if (!usable(model, now)) continue;
    models.push({
      id: model.id,
      name: model.name,
      price: priceClass(model.pricing),
      context: model.context_length,
      images: model.architecture.input_modalities.includes('image'),
      structured: model.supported_parameters.includes('structured_outputs'),
      expires: model.expiration_date,
    });
  }
  if (!models.length) throw new AiError('INVALID_FORMAT');
  return models;
}
function usable(model: z.infer<typeof entry>, now: number) {
  if (!model.supported_parameters.includes('max_tokens')) return false;
  if (model.id.startsWith('openrouter/') && model.id !== 'openrouter/free') return false;
  if (model.expiration_date && Date.parse(model.expiration_date) <= now) return false;
  return (
    model.architecture.input_modalities.includes('text') &&
    model.architecture.output_modalities.includes('text')
  );
}

export type Model = ReturnType<typeof parseCatalog>[number];
export async function fetchCatalog(signal?: AbortSignal) {
  const body = await requestJson('https://openrouter.ai/api/v1/models', { method: 'GET', signal });
  return parseCatalog(body);
}
