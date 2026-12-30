import { loadAreaTexts } from '@/store/i18n';
import { loadPart } from '@/utils/loadPart';

type Area = Parameters<typeof loadAreaTexts>[0];

/** Texts are small, and one that is late is often there the second time. */
const loadTexts = (area: Area) => loadAreaTexts(area).catch(() => loadAreaTexts(area));

/**
 * Loads a part of the app together with the texts that are not there from the start. Only a missing
 * part makes the page load itself again, because no other page helps against missing texts.
 */
export const withTexts =
  <Part>(area: Area, load: () => Promise<Part>) =>
  async (): Promise<Part> => {
    const [part] = await Promise.all([loadPart(load), loadTexts(area)]);
    return part;
  };
