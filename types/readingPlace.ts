import { z } from 'zod';

const MAX_PLACES = 200;

/** Up to where a text was read aloud. A text that was changed since then is another version. */
const readingPlaceSchema = z.object({
  /** The identifier on archive.org, or a name of the app for a text of its own. */
  text: z.string().min(1).max(256),
  version: z.string().min(1).max(64),
  paragraph: z.number().int().positive(),
  /** Milliseconds since 1970. */
  usedAt: z.number().finite().nonnegative(),
});

export type ReadingPlace = z.infer<typeof readingPlaceSchema>;

/** The last one used first. A damaged entry is left out and does not cost the others. */
export const readingPlacesSchema = z.array(z.unknown()).transform((list) =>
  list
    .flatMap((entry) => readingPlaceSchema.safeParse(entry).data ?? [])
    .sort((a, b) => b.usedAt - a.usedAt)
    .slice(0, MAX_PLACES),
);
