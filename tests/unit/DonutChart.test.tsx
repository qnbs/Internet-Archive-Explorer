import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DonutChart } from '@/components/DonutChart';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));

it('puts the parts one after the other, so that none covers another', () => {
  const { container } = render(
    <DonutChart
      data={[
        { label: 'Films', value: 10, color: 'red' },
        { label: 'Audio', value: 20, color: 'green' },
        { label: 'Texts', value: 70, color: 'blue' },
      ]}
    />,
  );
  const [, ...parts] = container.querySelectorAll('circle');
  const lengths = parts.map((part) => Number(part.getAttribute('stroke-dasharray')?.split(' ')[0]));
  const starts = parts.map((part) => -Number(part.getAttribute('stroke-dashoffset')));
  expect(starts[0]).toBeCloseTo(0);
  expect(starts[1]).toBeCloseTo(lengths[0]);
  expect(starts[2]).toBeCloseTo(lengths[0] + lengths[1]);
});

it('does not call a few finds nothing', () => {
  render(
    <DonutChart
      data={[
        { label: 'Images', value: 1, color: 'red' },
        { label: 'Texts', value: 999, color: 'blue' },
      ]}
    />,
  );
  expect(screen.getByText('< 1%')).toBeTruthy();
});
