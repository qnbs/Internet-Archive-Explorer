import { GoogleGenAI, Type } from '@google/genai';
import { getDefaultStore } from 'jotai';
import { z } from 'zod';
import { onGeminiApiKeyChange, resolveGeminiApiKey } from '@/services/geminiApiKeyStorage';
import { clearStoredOAuthToken, getValidAccessToken } from '@/services/geminiAuthStorage';
import {
  DEFAULT_GEMINI_MODEL,
  isValidGeminiModelId,
  normalizeGeminiModelId,
  settingsAtom,
} from '@/store/settings';
import type {
  ExtractedEntities,
  GeminiContent,
  GeminiGenerateParams,
  GeminiPart,
  ImageAnalysisResult,
  Language,
  MagicOrganizeResult,
} from '@/types';
import {
  extractedEntitiesSchema,
  geminiApiResponseSchema,
  imageAnalysisResultSchema,
  magicOrganizeResultSchema,
  SERVICE_I18N,
  type ValidatedGeminiApiResponse,
} from '@/types/archiveSchemas';
import { fetchWithTimeout } from '@/utils/fetchWithTimeout';

export const getSelectedGeminiModel = (): string => {
  const configured = normalizeGeminiModelId(getDefaultStore().get(settingsAtom)?.geminiModel ?? '');
  if (configured && isValidGeminiModelId(configured)) {
    return configured;
  }
  return DEFAULT_GEMINI_MODEL;
};

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const REQUEST_TIMEOUT_MS = 20000;
const MIN_REQUEST_INTERVAL_MS = 300;

let lastRequestTs = 0;
let aiClient: GoogleGenAI | null = null;
let aiClientKey = '';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type GeminiErrorCode =
  | 'NO_API_KEY'
  | 'INVALID_KEY'
  | 'RATE_LIMIT'
  | 'QUOTA'
  | 'NETWORK'
  | 'VALIDATION'
  | 'AUTH'
  | 'UNKNOWN';

export class GeminiServiceError extends Error {
  readonly code: GeminiErrorCode;
  readonly i18nKey?: string;
  constructor(message: string, code: GeminiErrorCode = 'UNKNOWN', i18nKey?: string) {
    super(message);
    this.name = 'GeminiServiceError';
    this.code = code;
    this.i18nKey = i18nKey;
  }
}

function parseAiJson<T>(
  schema: z.ZodType<T>,
  raw: string,
  userMessage: string,
  i18nKey: string,
): T {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new GeminiServiceError(userMessage, 'VALIDATION', SERVICE_I18N.gemini.invalidJson);
  }
  const r = schema.safeParse(data);
  if (!r.success) {
    throw new GeminiServiceError(userMessage, 'VALIDATION', i18nKey);
  }
  return r.data;
}

const extractJson = (text: string): string => {
  if (!text) return '{}';

  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (codeBlockMatch) {
    return codeBlockMatch[1];
  }

  const firstBrace = text.indexOf('{');
  const firstBracket = text.indexOf('[');
  const lastBrace = text.lastIndexOf('}');
  const lastBracket = text.lastIndexOf(']');

  let start = -1;
  let end = -1;

  if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    if (lastBrace > firstBrace) {
      start = firstBrace;
      end = lastBrace + 1;
    }
  } else if (firstBracket !== -1) {
    if (lastBracket > firstBracket) {
      start = firstBracket;
      end = lastBracket + 1;
    }
  }

  if (start !== -1 && end !== -1) {
    return text.substring(start, end);
  }

  return text;
};

const normalizeContents = (contents: GeminiGenerateParams['contents']): GeminiContent[] => {
  if (typeof contents === 'string') {
    return [{ role: 'user', parts: [{ text: contents }] }];
  }

  if (Array.isArray(contents)) {
    return contents;
  }

  if (contents && typeof contents === 'object' && Array.isArray(contents.parts)) {
    return [{ role: 'user', parts: contents.parts }];
  }

  return [{ role: 'user', parts: [{ text: String(contents ?? '') }] }];
};

const parseGeminiText = (responseJson: ValidatedGeminiApiResponse): string => {
  const parts = responseJson?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts.map((part: GeminiPart) => part?.text ?? '').join('');
};

const getApiKey = (): string => {
  const key = resolveGeminiApiKey();
  return key ?? '';
};

export const resetGeminiClient = (): void => {
  aiClient = null;
  aiClientKey = '';
};

onGeminiApiKeyChange(resetGeminiClient);

const getAiClient = (): GoogleGenAI => {
  const apiKey = getApiKey();

  if (!apiKey) {
    throw new GeminiServiceError(
      'No Gemini API key configured',
      'NO_API_KEY',
      'settings:apiKey.noKeyConfigured',
    );
  }

  if (!/^AIza[\w-]{10,}$/.test(apiKey)) {
    throw new GeminiServiceError(
      'Invalid Gemini API key format',
      'INVALID_KEY',
      'settings:apiKey.invalidFormat',
    );
  }

  if (aiClient && aiClientKey === apiKey) {
    return aiClient;
  }

  aiClient = new GoogleGenAI({ apiKey });
  aiClientKey = apiKey;
  return aiClient;
};

export async function generateContent(
  params: GeminiGenerateParams,
  accessToken?: string,
): Promise<string> {
  const sinceLast = Date.now() - lastRequestTs;
  if (sinceLast < MIN_REQUEST_INTERVAL_MS) {
    await sleep(MIN_REQUEST_INTERVAL_MS - sinceLast);
  }

  const token = accessToken ?? getValidAccessToken();

  if (token) {
    const endpoint = `${GEMINI_API_BASE}/models/${encodeURIComponent(params.model)}:generateContent`;
    const body = {
      contents: normalizeContents(params.contents),
      ...(params.config?.systemInstruction
        ? {
            systemInstruction:
              typeof params.config.systemInstruction === 'string'
                ? { parts: [{ text: params.config.systemInstruction }] }
                : params.config.systemInstruction,
          }
        : {}),
      ...(params.config
        ? {
            generationConfig: {
              responseMimeType: params.config.responseMimeType,
              responseSchema: params.config.responseSchema,
              temperature: params.config.temperature,
              topP: params.config.topP,
              topK: params.config.topK,
              maxOutputTokens: params.config.maxOutputTokens,
            },
          }
        : {}),
    };

    for (let attempt = 0; attempt < 3; attempt += 1) {
      lastRequestTs = Date.now();

      const response = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
        },
        REQUEST_TIMEOUT_MS,
      );

      if (response.status === 401 || response.status === 403) {
        clearStoredOAuthToken();
        throw new Error('Sitzung abgelaufen. Bitte erneut anmelden.');
      }

      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('Retry-After') ?? '1');
        await sleep(Math.min(5000, Math.max(1000, retryAfter * 1000)));
        continue;
      }

      if (!response.ok) {
        throw new Error('Gemini-Aufruf fehlgeschlagen.');
      }

      const rawJson: unknown = await response.json();
      const validated = geminiApiResponseSchema.safeParse(rawJson);
      if (!validated.success) {
        throw new GeminiServiceError(
          'Gemini-Antwort hat ein unerwartetes Format.',
          'VALIDATION',
          SERVICE_I18N.gemini.responseShape,
        );
      }
      const text = parseGeminiText(validated.data);
      if (!text) {
        throw new Error('Leere Antwort von Gemini.');
      }

      return text;
    }

    throw new Error('Gemini-Aufruf fehlgeschlagen (Rate-Limit).');
  }

  const response = await getAiClient().models.generateContent(params);
  const text = response.text;
  if (!text) {
    throw new Error('The AI model returned an empty response.');
  }

  return text.trim();
}

const generateContentHelper = async (params: GeminiGenerateParams, isJson: boolean = false) => {
  try {
    const text = await generateContent(params);
    return isJson ? extractJson(text) : text;
  } catch (e) {
    if (e instanceof GeminiServiceError) {
      throw e;
    }
    if (e instanceof Error) {
      const msg = e.message.toLowerCase();
      if (msg.includes('429') || msg.includes('rate limit') || msg.includes('rate-limit')) {
        throw new GeminiServiceError(
          e.message,
          'RATE_LIMIT',
          'common:serviceErrors.geminiRateLimit',
        );
      }
      if (msg.includes('quota') || msg.includes('resource exhausted')) {
        throw new GeminiServiceError(e.message, 'QUOTA', 'common:serviceErrors.geminiQuota');
      }
      if (msg.includes('network') || msg.includes('fetch') || msg.includes('timeout')) {
        throw new GeminiServiceError(e.message, 'NETWORK', 'common:serviceErrors.geminiNetwork');
      }
      throw e;
    }

    throw new GeminiServiceError(
      'An unexpected error occurred while contacting the AI service.',
      'UNKNOWN',
    );
  }
};

export const getSummary = async (
  textContent: string,
  language: Language,
  tone: 'simple' | 'detailed' | 'academic',
): Promise<string> => {
  const tones = {
    simple: 'Provide a brief, easy-to-understand summary, suitable for a general audience.',
    detailed: 'Provide a comprehensive and detailed summary, capturing key arguments and nuances.',
    academic: 'Provide a formal, academic-style summary, focusing on the core thesis and evidence.',
  };

  const systemInstruction = `You are a helpful assistant that summarizes text. The user will provide a block of text. ${tones[tone]} The summary should be in ${language}.`;

  return generateContentHelper({
    model: getSelectedGeminiModel(),
    contents: textContent,
    config: { systemInstruction },
  });
};

export const extractEntities = async (
  textContent: string,
  language: Language,
): Promise<ExtractedEntities> => {
  const systemInstruction = `You are an entity extraction expert. Analyze the text and identify key people, places, organizations, and dates. Respond only with a valid JSON object. The response must be in ${language}.`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      people: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'List of names of people mentioned.',
      },
      places: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'List of cities, countries, or specific locations.',
      },
      organizations: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'List of companies, institutions, or groups.',
      },
      dates: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'List of specific dates or time periods.',
      },
    },
    required: ['people', 'places', 'organizations', 'dates'],
  };

  const jsonText = await generateContentHelper(
    {
      model: getSelectedGeminiModel(),
      contents: textContent,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema,
      },
    },
    true,
  );

  return parseAiJson(
    extractedEntitiesSchema,
    jsonText,
    'The AI returned an invalid format for entities.',
    SERVICE_I18N.gemini.validationFailed,
  );
};

export const answerFromText = async (
  question: string,
  context: string,
  language: Language,
): Promise<string> => {
  const systemInstruction = `You are a helpful assistant. Answer the user's question based *only* on the provided text context. If the answer is not in the text, say so. Respond in ${language}.`;
  const prompt = `CONTEXT:\n---\n${context}\n---\n\nQUESTION: ${question}`;

  return generateContentHelper({
    model: getSelectedGeminiModel(),
    contents: prompt,
    config: { systemInstruction },
  });
};

export const generateStory = async (prompt: string, language: Language): Promise<string> => {
  const systemInstruction = `You are a creative storyteller. Write a short story based on the user's prompt. The story should be in ${language}.`;

  return generateContentHelper({
    model: getSelectedGeminiModel(),
    contents: prompt,
    config: { systemInstruction },
  });
};

const generateInsightFromTitles = async (
  titles: string[],
  language: Language,
  topic: string,
  instruction: string,
): Promise<string> => {
  const systemInstruction = `You are an expert in ${topic}. Based on the following list of titles, generate ${instruction}. The response should be a single, concise paragraph in ${language}.`;
  const prompt = `TITLES:\n- ${titles.join('\n- ')}`;

  return generateContentHelper({
    model: getSelectedGeminiModel(),
    contents: prompt,
    config: { systemInstruction },
  });
};

export const generateDailyHistoricalEvent = (titles: string[], language: Language) =>
  generateInsightFromTitles(
    titles,
    language,
    'history',
    'a plausible historical event or trend that connects some of these items for "On This Day in History"',
  );

export const generateRetroGamingNote = (titles: string[], language: Language) =>
  generateInsightFromTitles(
    titles,
    language,
    'retro gaming',
    'a compelling note about the significance or shared history of some of these classic games',
  );

export const generateMuseumExhibitConcept = (titles: string[], language: Language) =>
  generateInsightFromTitles(
    titles,
    language,
    'museum curation',
    'a creative concept for a museum exhibit that connects some of these images or artworks',
  );

export const generateFilmDoubleFeatureConcept = (titles: string[], language: Language) =>
  generateInsightFromTitles(
    titles,
    language,
    'film history',
    'an interesting "double feature" pairing from these films and explain the thematic connection',
  );

export const generateRadioShowConcept = (titles: string[], language: Language) =>
  generateInsightFromTitles(
    titles,
    language,
    'radio programming',
    'a concept for a radio show block or segment that incorporates some of these audio titles',
  );

export const analyzeImage = async (
  base64Data: string,
  mimeType: string,
  language: Language,
): Promise<ImageAnalysisResult> => {
  const systemInstruction = `Analyze the image and provide a one-sentence description and a list of relevant tags. Respond only with a valid JSON object. The response must be in ${language}.`;
  const textPart = { text: 'Describe this image and provide relevant tags.' };
  const imagePart = { inlineData: { data: base64Data, mimeType } };

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      description: {
        type: Type.STRING,
        description: 'A single-sentence description of the image.',
      },
      tags: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'A list of 5-10 relevant tags.',
      },
    },
    required: ['description', 'tags'],
  };

  const jsonText = await generateContentHelper(
    {
      model: getSelectedGeminiModel(),
      contents: { parts: [textPart, imagePart] },
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema,
      },
    },
    true,
  );

  return parseAiJson(
    imageAnalysisResultSchema,
    jsonText,
    'The AI returned an invalid format for the image analysis.',
    SERVICE_I18N.gemini.validationFailed,
  );
};

export const askAboutImage = async (
  base64Data: string,
  mimeType: string,
  question: string,
  language: Language,
): Promise<string> => {
  const systemInstruction = `You are a helpful assistant answering questions about an image. Respond in ${language}.`;
  const textPart = { text: question };
  const imagePart = { inlineData: { data: base64Data, mimeType } };

  return generateContentHelper({
    model: getSelectedGeminiModel(),
    contents: { parts: [textPart, imagePart] },
    config: { systemInstruction },
  });
};

export const organizeLibraryItems = async (
  items: { title: string; description?: string }[],
  language: Language,
): Promise<MagicOrganizeResult> => {
  const systemInstruction = `You are a library organization expert. Based on the list of item titles and descriptions, suggest relevant tags and collection names. Provide a maximum of 5 tags and 3 collections. Respond only with a valid JSON object. The response must be in ${language}.`;

  const itemList = items
    .map((item) => `- ${item.title}${item.description ? ` (${item.description})` : ''}`)
    .join('\n');
  const prompt = `Organize these items:\n${itemList}`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      tags: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'A list of suggested tags.',
      },
      collections: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'A list of suggested collection names.',
      },
    },
    required: ['tags', 'collections'],
  };

  const jsonText = await generateContentHelper(
    {
      model: getSelectedGeminiModel(),
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema,
      },
    },
    true,
  );

  return parseAiJson(
    magicOrganizeResultSchema,
    jsonText,
    'The AI returned an invalid format for organization suggestions.',
    SERVICE_I18N.gemini.validationFailed,
  );
};
