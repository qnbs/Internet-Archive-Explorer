import { describe, expect, it } from 'vitest';
import type { Profile } from '@/types';
import { MediaType } from '@/types';
import { escapeArchiveQueryLiteral } from '@/utils/archiveQuery';
import { buildMyArchiveVerificationQuery, getProfileApiQuery } from '@/utils/profileUtils';
import { buildArchiveQuery } from '@/utils/queryBuilder';

describe('Archive query literals', () => {
  it('escapes backslashes before quotes', () => {
    expect(escapeArchiveQueryLiteral(String.raw`account\name"quoted`)).toBe(
      String.raw`account\\name\"quoted`,
    );
  });

  it('keeps entered My Archive names inside literal query values', () => {
    expect(buildMyArchiveVerificationQuery(String.raw`account\name"quoted`)).toBe(
      String.raw`creator:("account\\name\"quoted") OR uploader:("account\\name\"quoted")`,
    );
  });

  it('escapes profile identifiers and display names in generated queries', () => {
    const profile: Profile = {
      name: String.raw`Display\Name"Quoted`,
      searchIdentifier: String.raw`account\name"quoted`,
      type: 'uploader',
    };

    expect(getProfileApiQuery(profile)).toBe(
      String.raw`(creator:("Display\\Name\"Quoted") OR uploader:("account\\name\"quoted") OR uploader:("account\\name\"quoted@archive.org") OR uploader:("Display\\Name\"Quoted") OR uploader:("Display\\Name\"Quoted@archive.org"))`,
    );
  });

  it('escapes URL-backed collection and language facet values', () => {
    const value = String.raw`archive\collection" OR mediatype:*`;

    expect(buildArchiveQuery({ facets: { collection: value, language: value } })).toBe(
      String.raw`collection:("archive\\collection\" OR mediatype:*") AND language:("archive\\collection\" OR mediatype:*")`,
    );
  });
});

describe('buildArchiveQuery', () => {
  it('finds live concerts among the audio', () => {
    const mediaType = new Set([MediaType.Audio, MediaType.Texts]);
    expect(buildArchiveQuery({ facets: { mediaType } })).toBe(
      'mediatype:(audio OR etree OR texts)',
    );
  });
});
