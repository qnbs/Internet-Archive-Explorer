import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ContextNote } from '@/components/detail/ContextNote';
import { FindCard } from '@/components/shelf/FindCard';
import { MediaType } from '@/types';
import { difficultiesOf } from '@/utils/difficultMaterial';
import { addedOnQuery } from '@/utils/startFinds';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en' }),
}));

// As the archive describes them, looked up on December 30, 2026.
const JAPANESE_RELOCATION = {
  creator: 'U.S. Office of War Information, Bureau of Motion Pictures',
  subject: ['1940s', 'World War II', 'Racism', 'Citizenship', 'Racism--Resistance to'],
};

describe('finds that need some context', () => {
  it.each([
    ['Japanese Relocation', JAPANESE_RELOCATION, ['wartime', 'racism']],
    [
      'A Challenge to Democracy',
      {
        creator: 'U.S. War Relocation Authority',
        subject: 'World War II: Japanese Americans: Internment',
      },
      ['wartime', 'racism'],
    ],
    [
      'My Japan',
      { creator: 'U.S. Treasury Department', subject: 'War; Propaganda' },
      ['propaganda'],
    ],
    ['Der Marsch', { creator: ['Reichspropagandaleitung der NSDAP'] }, ['propaganda']],
    ['The Lion Tamer', { subject: ['racism', 'animation'] }, ['racism']],
    ['a film against it', { subject: ['Anti-racism', 'Institutional racism'] }, ['racism']],
    ['a camp', { subject: 'Japanese Americans -- Incarceration' }, ['racism']],
    ['a camp in two words', { subject: ['Japanese Americans', 'Internment'] }, ['racism']],
    ['a camp in one text', { subject: 'Japanese Americans; Internment' }, ['racism']],
    ['a festival', { subject: 'Japanese Americans; Festivals' }, []],
    ['a prison', { subject: ['Incarceration', 'Internment'] }, []],
    ['Duck and Cover', { creator: 'Archer Productions', subject: 'Civil defense' }, []],
    ['The Race', { subject: ['Racing', 'Car races', 'War'] }, []],
    ['Unknown', {}, []],
  ])('%s', (_title, find, expected) => {
    expect(difficultiesOf(find)).toEqual(expected);
  });

  it('say in the details what they are', () => {
    const page = render(<ContextNote {...JAPANESE_RELOCATION} />);
    expect(screen.getByRole('heading', { level: 3, name: 'modals:context.title' })).toBeTruthy();
    expect(screen.getByText('modals:context.wartime')).toBeTruthy();
    expect(screen.getByText('modals:context.racism')).toBeTruthy();
    page.rerender(<ContextNote creator="Somebody" />);
    expect(page.container.textContent).toBe('');
  });

  it('are marked on the shelf', () => {
    const card = (creator: string) => (
      <FindCard
        item={{
          identifier: 'one',
          title: 'One',
          publicdate: '',
          mediatype: MediaType.Movies,
          creator,
        }}
      />
    );
    const page = render(card(JAPANESE_RELOCATION.creator));
    expect(screen.getByText('itemCard:withNote')).toBeTruthy();
    page.rerender(card('Archer Productions'));
    expect(screen.queryByText('itemCard:withNote')).toBeNull();
  });

  it('never stand in what was added on this day', () => {
    const query = addedOnQuery(new Date(2026, 11, 30));
    expect(query).toMatch(/ AND NOT \(creator:\("office of war information" OR .*"racism"/);
    // Whatever gets a note is also left out here.
    for (const word of ['reichspropagandaleitung', 'kriegspropaganda']) {
      expect(query).toContain(`"${word}"`);
    }
    expect(query).toContain(
      '(subject:"japanese americans" AND subject:("internment" OR "incarceration"))',
    );
  });
});
