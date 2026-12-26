import type { AiOrigin } from '@/types/ai';
export type ReplyHandler = (origin: AiOrigin) => void;
/** The part of JSON Schema that every provider understands. All listed fields are required. */
export type AiJsonSchema =
  | { type: 'string'; description?: string }
  | { type: 'array'; items: AiJsonSchema; description?: string }
  | { type: 'object'; properties: Record<string, AiJsonSchema>; description?: string };

export interface AiImage {
  /** Base64 without the `data:` prefix. */
  data: string;
  mimeType: string;
}

export interface AiRequest {
  /** What the model is and how it should answer. */
  system: string;
  signal?: AbortSignal;
  onReply?: ReplyHandler;
  prompt: string;
  image?: AiImage;
  /** Asks for JSON in this form. */
  schema?: AiJsonSchema;
}

export interface AiReply {
  actualModel?: string;
  cost?: number;
  text: string;
  /** `truncated`: the length limit was reached. `blocked`: the provider refused to answer. */
  finish: 'complete' | 'truncated' | 'blocked';
}

/** One AI service. Adapters translate between the common request and the service's own format. */
export interface AiProvider {
  /** Throws `AiError`. The key never appears in an address or an error message. */
  send: (request: AiRequest, model: string) => Promise<AiReply>;
}
