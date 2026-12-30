import { loadAreaTexts } from '@/store/i18n';

/** Loads a part of the app together with the texts that are not there from the start. */
export const withTexts =
  <Part>(texts: Parameters<typeof loadAreaTexts>[0], load: () => Promise<Part>) =>
  async (): Promise<Part> => {
    const [part] = await Promise.all([load(), loadAreaTexts(texts)]);
    return part;
  };
