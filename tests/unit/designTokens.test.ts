import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adoptNewDefaultColors, defaultSettings, STORAGE_KEYS } from '@/store/settings';
import { ACCENT_COLORS, ACCENT_SHADES, toChannels } from '@/utils/accentColors';

const css = readFileSync('styles/tokens.css', 'utf8');

/** All `--name: value;` pairs of the blocks that belong to a selector. */
const tokensOf = (selector: string): Record<string, string> => {
  const blocks = css.split('}').filter((block) => block.includes(`${selector} {`));
  const pairs = blocks.flatMap((block) => [...block.matchAll(/--([\w-]+): ([^;]+);/g)]);
  return Object.fromEntries(pairs.map(([, name, value]) => [name, value]));
};

const luminance = (channels: string): number => {
  const [r, g, b] = channels.split(' ').map((channel) => {
    const value = Number(channel) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string): number => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

const themes = { light: ':root', sepia: 'html.sepia', dark: 'html.dark' };
const accents = Object.entries(ACCENT_COLORS);

describe.each(Object.entries(themes))('%s theme', (name, selector) => {
  const theme = { ...tokensOf(':root'), ...tokensOf(selector) };

  it.each(['ink', 'soft'])('has readable %s text on pages, dialogs and fields', (text) => {
    for (const surface of ['page', 'raised', 'field']) {
      expect(contrast(theme[text], theme[surface])).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('has visible borders around controls', () => {
    expect(contrast(theme.edge, theme.page)).toBeGreaterThanOrEqual(3);
    expect(contrast(theme.edge, theme.raised)).toBeGreaterThanOrEqual(3);
  });

  it.each(accents)('has readable links in %s', (_accent, colors) => {
    const usedShades = name === 'dark' ? [300, 400] : [600, 700, 800];
    for (const shade of usedShades) {
      const color = toChannels(colors[ACCENT_SHADES.indexOf(shade as 600)]);
      expect(contrast(color, theme.page)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(color, theme.raised)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

it('has readable text on the wall, the label and the main action', () => {
  const tokens = tokensOf(':root');
  expect(contrast(tokens['on-wall'], tokens.wall)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(tokens['on-wall-soft'], tokens.wall)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(tokens['label-ink'], tokens.label)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(tokens['label-ink'], tokens.stripe)).toBeGreaterThanOrEqual(4.5);
});

it.each(accents)('has readable white text on %s buttons', (_accent, colors) => {
  expect(contrast('255 255 255', toChannels(colors[6]))).toBeGreaterThanOrEqual(4.5);
});

describe('adoptNewDefaultColors', () => {
  const store = (settings: object) =>
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) ?? 'null');

  beforeEach(() => localStorage.clear());

  it('replaces the old default once and keeps everything else', () => {
    store({ accentColor: 'cyan', scrollbarColor: '#22d3ee', fontSize: 'lg' });
    adoptNewDefaultColors();
    expect(stored()).toEqual({
      accentColor: 'petrol',
      scrollbarColor: defaultSettings.scrollbarColor,
      fontSize: 'lg',
    });
    store({ accentColor: 'cyan' });
    adoptNewDefaultColors();
    expect(stored()).toEqual({ accentColor: 'cyan' });
  });

  it('tries again later when the storage is full', () => {
    store({ accentColor: 'cyan' });
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    expect(adoptNewDefaultColors).toThrow('full');
    setItem.mockRestore();
    adoptNewDefaultColors();
    expect(stored()).toEqual({ accentColor: 'petrol' });
  });

  it('keeps a color the user picked', () => {
    store({ accentColor: 'rose', scrollbarColor: '#123456' });
    adoptNewDefaultColors();
    expect(stored()).toEqual({ accentColor: 'rose', scrollbarColor: '#123456' });
  });
});

it('has no color filter over the sepia theme', () => {
  expect(readFileSync('tailwind.config.js', 'utf8')).toContain('corePlugins: { sepia: false }');
});
