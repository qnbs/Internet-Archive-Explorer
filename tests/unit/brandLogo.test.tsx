import { readFileSync } from 'node:fs';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BrandLogo } from '@/components/BrandLogo';

const SHAPE_ATTRIBUTES = ['d', 'x', 'y', 'width', 'height', 'rx', 'cx', 'cy', 'r'];

const brandColors =
  /brand: \{([^}]*)\}/.exec(readFileSync('tailwind.config.js', 'utf8'))?.[1] ?? '';
const COLORS = Object.fromEntries(
  Array.from(brandColors.matchAll(/(\w+): '(#\w+)'/g), ([, name, color]) => [name, color]),
);

/** The component names its colors, the files spell them out. */
const colorOf = (shape: Element) => {
  const name = /(?:^| )fill-brand-(\w+)/.exec(shape.getAttribute('class') ?? '')?.[1];
  const fill = name ? COLORS[name] : shape.getAttribute('fill');
  return (fill === 'currentColor' ? COLORS.body : fill)?.toLowerCase();
};

const shapesOf = (root: ParentNode) =>
  Array.from(root.querySelectorAll('rect, path, circle'), (shape) =>
    [
      shape.tagName,
      colorOf(shape),
      Number(shape.getAttribute('fill-opacity') ?? 1),
      ...SHAPE_ATTRIBUTES.map((name) => {
        const value = shape.getAttribute(name);
        return name === 'd' || value === null ? value : Number(value);
      }),
    ].join('|'),
  );

const parse = (file: string, type: DOMParserSupportedType) =>
  new DOMParser().parseFromString(readFileSync(file, 'utf8'), type);

describe('BrandLogo', () => {
  it('draws the same cassette as the generated logo file', () => {
    const { container } = render(<BrandLogo />);
    const file = shapesOf(parse('docs/brand/logo-light.svg', 'image/svg+xml'));
    expect(file.length).toBeGreaterThan(5);
    expect(shapesOf(container)).toEqual(file);
  });

  it('is used by the loading screen as well', () => {
    const loader = parse('index.html', 'text/html').querySelector('#app-loader svg');
    expect(loader && shapesOf(loader)).toEqual(
      shapesOf(parse('docs/brand/logo-dark.svg', 'image/svg+xml')),
    );
  });
});
