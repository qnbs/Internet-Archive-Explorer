import { z } from 'zod';

const seconds = z.number().finite().nonnegative();

/**
 * How far somebody got in one file of a find, the same for sound and film. It holds no address,
 * because the same file can come from the network or from the device.
 */
export const progressSchema = z.object({
  identifier: z.string().min(1).max(256),
  /** Its name on archive.org. */
  file: z.string().min(1).max(1024),
  position: seconds,
  length: seconds,
  /** Milliseconds since 1970. */
  usedAt: seconds,
  isFinished: z.boolean(),
});

export type Progress = z.infer<typeof progressSchema>;

/** A damaged entry is left out and does not cost the others. */
export const progressListSchema = z.array(z.unknown()).transform((list) =>
  list.flatMap((entry) => {
    const { data } = progressSchema.safeParse(entry);
    return data ? [data] : [];
  }),
);
