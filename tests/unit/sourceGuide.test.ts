import { describe, expect, it } from 'vitest';
import deSources from '@/locales/de/sources.json';
import deUploaders from '@/locales/de/uploaders.json';
import enSources from '@/locales/en/sources.json';
import enUploaders from '@/locales/en/uploaders.json';
import { UPLOADER_CATEGORIES, UPLOADER_DATA } from '@/pages/uploaderData';
import { MediaType } from '@/types';
import { getProfileApiQuery, getVerifiedScreenname } from '@/utils/profileUtils';
import {
  distinctContributions,
  matchesWords,
  SECTIONS,
  SOURCES,
  sampleQuery,
} from '@/utils/sourceGuide';

const example = (identifier: string, uploader?: string) => ({
  identifier,
  uploader,
  title: 'Sample',
  mediatype: MediaType.Texts,
  publicdate: '2021-01-01',
});

describe('contributor discovery', () => {
  it('uses unique collection identifiers across all five media families', () => {
    expect(new Set(SOURCES.map((s) => s.id)).size).toBe(SOURCES.length);
    expect(SECTIONS.every((section) => SOURCES.some((s) => s.media === section))).toBe(true);
    expect(SOURCES.every((s) => /^[\w.-]+$/.test(s.id))).toBe(true);
  });

  it('keeps performances in audio samples', () => {
    expect(sampleQuery({ id: 'etree', media: 'audio', title: 'Live' })).toBe(
      'collection:"etree" AND mediatype:(audio OR etree)',
    );
  });

  it('limits other samples to their own collection and type', () => {
    expect(sampleQuery({ id: 'nasa', media: 'image', title: 'NASA' })).toBe(
      'collection:"nasa" AND mediatype:image',
    );
  });

  it('matches multiple fields regardless of case, accents, order and spaces', () => {
    expect(matchesWords('  STRASSE  cafe ', ['Café', 'Straße'])).toBe(true);
    expect(matchesWords('film live', ['Film archive'])).toBe(false);
    expect(matchesWords(' ', ['Film archive'])).toBe(true);
  });

  it('keeps one real item per uploader and drops blank or repeated records', () => {
    const first = example('a', 'one');
    const second = example('b', 'two');
    const rows = [
      first,
      example('a', 'three'),
      example('c', 'one'),
      example('d', ' '),
      example('e'),
      second,
    ];
    expect(distinctContributions(rows)).toEqual([first, second]);
  });

  it('counts a contributor once, whatever the spaces and capitals around the name', () => {
    const rows = [example('a', 'Kay@example.com'), example('b', ' kay@example.com ')];
    expect(distinctContributions(rows)).toEqual([rows[0]]);
  });

  it('scopes an explicitly selected account to the uploader field', () => {
    const profile = {
      type: 'uploader' as const,
      name: 'Shared',
      searchIdentifier: 'one',
      exactUploader: true,
    };
    expect(getProfileApiQuery(profile)).toBe('uploader:("one")');
  });

  it('finds a collection by the name it had here before', () => {
    const toronto = SOURCES.find(({ id }) => id === 'toronto');
    expect(toronto?.title).toBe('Canadian Libraries');
    expect(matchesWords('university of toronto', [toronto?.alias ?? ''])).toBe(true);
  });

  it('has somebody to show in every category', () => {
    for (const category of UPLOADER_CATEGORIES) {
      expect(
        UPLOADER_DATA.some((uploader) => uploader.category === category),
        category,
      ).toBe(true);
    }
  });

  it('ships complete DE/EN tips for every verified collection', () => {
    const deTips = deSources.tips as Record<string, string>;
    const enTips = enSources.tips as Record<string, string>;
    expect(SOURCES.length).toBeGreaterThanOrEqual(67);
    for (const source of SOURCES) {
      expect(Boolean(deTips[source.id]?.trim())).toBe(true);
      expect(Boolean(enTips[source.id]?.trim())).toBe(true);
    }
    const deTitles = deSources.titles as Record<string, string>;
    const enTitles = enSources.titles as Record<string, string>;
    for (const source of SOURCES.filter((entry) => entry.titleKey)) {
      expect(Boolean(deTitles[source.id]?.trim())).toBe(true);
      expect(Boolean(enTitles[source.id]?.trim())).toBe(true);
    }
    expect(matchesWords('Kinderliteratur', [deTitles.iacl])).toBe(true);
  });

  it('ships complete DE/EN descriptions for every curated uploader', () => {
    const deDesc = deUploaders as Record<string, { description?: string }>;
    const enDesc = enUploaders as Record<string, { description?: string }>;
    expect(new Set(UPLOADER_DATA.map((u) => u.searchUploader)).size).toBe(UPLOADER_DATA.length);
    for (const uploader of UPLOADER_DATA) {
      const key = uploader.descriptionKey.replace(/^uploaders:/, '').replace(/\.description$/, '');
      expect(Boolean(deDesc[key]?.description?.trim())).toBe(true);
      expect(Boolean(enDesc[key]?.description?.trim())).toBe(true);
    }
  });

  it('shows what Jason Scott made, not everything that passed through an account', () => {
    const curatedData = UPLOADER_DATA.find(({ screenname }) => screenname === 'jason_scott');
    const query = getProfileApiQuery({
      type: 'uploader',
      name: curatedData?.username ?? '',
      searchIdentifier: curatedData?.searchUploader ?? '',
      curatedData,
    });
    expect(query).toBe('creator:("Jason Scott")');
  });

  it('only derives verified screennames and never blindly splits emails before @', () => {
    expect(
      getVerifiedScreenname({
        type: 'uploader',
        name: 'Cleveland Museum of Art',
        searchIdentifier: 'openaccess@clevelandart.org',
      }),
    ).toBeUndefined();
    expect(
      getVerifiedScreenname({
        type: 'uploader',
        name: 'Smithsonian Libraries',
        searchIdentifier: 'library-webmaster@si.edu',
        curatedData: {
          username: 'Smithsonian Libraries',
          searchUploader: 'library-webmaster@si.edu',
          screenname: 'smithsonian_libraries',
          descriptionKey: 'uploaders:smithsonian_libraries.description',
          category: 'institution',
        },
      }),
    ).toBe('smithsonian_libraries');
    expect(
      getVerifiedScreenname({
        type: 'uploader',
        name: 'Public Handle',
        searchIdentifier: 'public_handle',
      }),
    ).toBe('public_handle');
  });
});
