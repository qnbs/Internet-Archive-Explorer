import type {
  ExtractedEntities,
  ImageAnalysisResult,
  Language,
  MagicOrganizeResult,
} from '@/types';
import {
  extractedEntitiesSchema,
  gameRecommendationsSchema,
  imageAnalysisResultSchema,
  magicOrganizeResultSchema,
} from '@/types/archiveSchemas';
import { generateJson, generateText } from './ai/client';
import type { AiImage, AiJsonSchema, ReplyHandler } from './ai/types';

/** All AI features of the app. They describe the task; `services/ai` talks to the provider. */

const stringList = (description: string): AiJsonSchema => ({
  type: 'array',
  items: { type: 'string' },
  description,
});

const SUMMARY_TONES = {
  simple: 'Provide a brief, easy-to-understand summary, suitable for a general audience.',
  detailed: 'Provide a comprehensive and detailed summary, capturing key arguments and nuances.',
  academic: 'Provide a formal, academic-style summary, focusing on the core thesis and evidence.',
};

export const getSummary = (
  textContent: string,
  language: Language,
  tone: keyof typeof SUMMARY_TONES,
  onReply?: ReplyHandler,
  signal?: AbortSignal,
): Promise<string> =>
  generateText({
    onReply,
    signal,
    system: `You are a helpful assistant that summarizes text. The user will provide a block of text. ${SUMMARY_TONES[tone]} Rely on the text alone and add nothing to it. The summary should be in ${language}.`,
    prompt: textContent,
  });

export const extractEntities = (
  textContent: string,
  language: Language,
  onReply?: ReplyHandler,
  signal?: AbortSignal,
): Promise<ExtractedEntities> =>
  generateJson(
    {
      onReply,
      signal,
      system: `You are an entity extraction expert. Analyze the text and identify the key people, places, organizations, and dates it mentions. Respond only with a valid JSON object with the keys "people", "places", "organizations" and "dates", each a list of strings. The response must be in ${language}.`,
      prompt: textContent,
      schema: {
        type: 'object',
        properties: {
          people: stringList('List of names of people mentioned.'),
          places: stringList('List of cities, countries, or specific locations.'),
          organizations: stringList('List of companies, institutions, or groups.'),
          dates: stringList('List of specific dates or time periods.'),
        },
      },
    },
    extractedEntitiesSchema,
  );

export const answerFromText = (
  question: string,
  context: string,
  language: Language,
  { onReply, signal }: { onReply?: ReplyHandler; signal?: AbortSignal } = {},
): Promise<string> =>
  generateText({
    onReply,
    signal,
    system: `You are a helpful assistant. Answer the user's question based *only* on the provided text context. If the answer is not in the text, say so. Respond in ${language}.`,
    prompt: `CONTEXT:\n---\n${context}\n---\n\nQUESTION: ${question}`,
  });

export const generateStory = (
  prompt: string,
  language: Language,
  onReply?: ReplyHandler,
  signal?: AbortSignal,
): Promise<string> =>
  generateText({
    onReply,
    signal,
    system: `You are a creative storyteller. Write a short story based on the user's prompt. If the prompt lists finds from an archive, let them inspire places, things and mood, but claim nothing about the real works beyond what the list says. The story should be in ${language}.`,
    prompt,
  });

/** The model knows nothing but the titles, so it must not tell stories about what is behind them. */
function titlesTask(instruction: string) {
  return (
    titles: string[],
    language: Language,
    onReply?: ReplyHandler,
    signal?: AbortSignal,
  ): Promise<string> =>
    generateText({
      onReply,
      signal,
      system: `You get a list of titles from the Internet Archive and nothing else. ${instruction} Rely on the titles alone. Do not add events, dates, people, places or plots that they do not name, and do not present a guess as a fact. If the titles do not say enough, say so. Name the titles you mean. The response should be a single, concise paragraph in ${language}.`,
      prompt: `TITLES:\n- ${titles.join('\n- ')}`,
    });
}

export const findCommonThread = titlesTask(
  'Describe one thread that runs through some of these titles.',
);

export const generateRetroGamingNote = titlesTask(
  'Write a short note on what the titles of some of these classic games have in common.',
);

export const generateMuseumExhibitConcept = titlesTask(
  'Suggest an idea for a small exhibition made of some of these pictures, with a name and a theme.',
);

export const generateFilmDoubleFeatureConcept = titlesTask(
  'Suggest two of these films for one evening and explain the connection that their titles suggest.',
);

export const generateRadioShowConcept = titlesTask(
  'Suggest an idea for a radio show made of some of these recordings, with a name and a theme.',
);

export const findLibraryConnections = titlesTask(
  'Pick two or three titles from this personal library that belong together although it is not obvious, and explain the connection.',
);

export const analyzeImage = (
  base64Data: string,
  mimeType: string,
  language: Language,
  { onReply, signal }: { onReply?: ReplyHandler; signal?: AbortSignal } = {},
): Promise<ImageAnalysisResult> =>
  generateJson(
    {
      onReply,
      signal,
      system: `Analyze the image and provide a one-sentence description of what can be seen and a list of relevant tags. Do not guess who a person is or when and where the image was made. Respond only with a valid JSON object with the keys "description" (a string) and "tags" (a list of strings). The response must be in ${language}.`,
      prompt: 'Describe this image and provide relevant tags.',
      image: { data: base64Data, mimeType },
      schema: {
        type: 'object',
        properties: {
          description: {
            type: 'string',
            description: 'A single-sentence description of the image.',
          },
          tags: stringList('A list of 5-10 relevant tags.'),
        },
      },
    },
    imageAnalysisResultSchema,
  );

export const askAboutImage = (
  image: AiImage,
  question: string,
  language: Language,
  { onReply, signal }: { onReply?: ReplyHandler; signal?: AbortSignal } = {},
): Promise<string> =>
  generateText({
    onReply,
    signal,
    system: `You are a helpful assistant answering questions about an image. Answer from what can be seen. If the image does not show it, say so. Respond in ${language}.`,
    prompt: question,
    image,
  });

export const organizeLibraryItems = (
  items: { title: string; description?: string }[],
  language: Language,
  onReply?: ReplyHandler,
  signal?: AbortSignal,
): Promise<MagicOrganizeResult> => {
  const itemList = items
    .map((item) => `- ${item.title}${item.description ? ` (${item.description})` : ''}`)
    .join('\n');

  return generateJson(
    {
      onReply,
      signal,
      system: `You are a library organization expert. Based on the list of item titles and descriptions, suggest relevant tags and collection names. Provide a maximum of 5 tags and 3 collections. Respond only with a valid JSON object with the keys "tags" and "collections", each a list of strings. The response must be in ${language}.`,
      prompt: `Organize these items:\n${itemList}`,
      schema: {
        type: 'object',
        properties: {
          tags: stringList('A list of suggested tags.'),
          collections: stringList('A list of suggested collection names.'),
        },
      },
    },
    magicOrganizeResultSchema,
  );
};

/** Returns identifiers from the given list only, whatever the model makes up. */
export const recommendGames = async (
  wish: string,
  games: { identifier: string; title: string }[],
  signal?: AbortSignal,
): Promise<string[]> => {
  const { recommendations } = await generateJson(
    {
      signal,
      system:
        'You are a retro gaming expert. Recommend 3-5 classic MS-DOS games from the provided list based on the user\'s request. Only recommend games from the list. Respond with a JSON object: {"recommendations": ["game_identifier_1", "game_identifier_2"]}.',
      prompt: `User request: "${wish}".\n\nAvailable games (identifier: title):\n${games.map(({ identifier, title }) => `${identifier}: ${title}`).join('\n')}`,
      schema: {
        type: 'object',
        properties: { recommendations: stringList('Identifiers of the recommended games.') },
      },
    },
    gameRecommendationsSchema,
  );
  const known = new Set(games.map(({ identifier }) => identifier));
  return [...new Set(recommendations)].filter((identifier) => known.has(identifier));
};
