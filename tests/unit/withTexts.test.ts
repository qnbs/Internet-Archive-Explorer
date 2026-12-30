import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadAreaTexts } from '@/store/i18n';
import { reloadPage } from '@/utils/leavePage';
import { withTexts } from '@/utils/withTexts';

vi.mock('@/store/i18n', () => ({ loadAreaTexts: vi.fn() }));
vi.mock('@/utils/leavePage', () => ({ reloadPage: vi.fn() }));
const part = { default: () => null };

describe('withTexts', () => {
  beforeEach(() => {
    vi.mocked(loadAreaTexts).mockReset();
    vi.mocked(reloadPage).mockReset();
    sessionStorage.clear();
  });

  it('asks for the texts a second time', async () => {
    vi.mocked(loadAreaTexts).mockRejectedValueOnce(new Error('busy')).mockResolvedValue();
    await expect(withTexts('settings', async () => part)()).resolves.toBe(part);
    expect(loadAreaTexts).toHaveBeenCalledTimes(2);
  });

  it('asks for the texts of two areas at once, so that none is fetched twice', async () => {
    vi.mocked(loadAreaTexts).mockResolvedValue();
    await withTexts(['sources', 'uploaders'], async () => part)();
    expect(vi.mocked(loadAreaTexts).mock.calls).toEqual([['sources', 'uploaders']]);
  });

  it('does not load the page again because of texts, only because of a missing part', async () => {
    vi.mocked(loadAreaTexts).mockRejectedValue(new Error('busy'));
    await expect(withTexts('settings', async () => part)()).rejects.toThrow('busy');
    expect(reloadPage).not.toHaveBeenCalled();

    vi.mocked(loadAreaTexts).mockReset().mockResolvedValue();
    void withTexts('settings', () => Promise.reject(new Error('gone')))();
    await vi.waitFor(() => expect(reloadPage).toHaveBeenCalled());
  });
});
