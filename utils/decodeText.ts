/**
 * Text files do not say how their letters are stored. Older ones, such as many of Project
 * Gutenberg, are not UTF-8, and would lose every umlaut if they were read like that.
 */
export const decodeText = (bytes: ArrayBuffer): string => {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
};
