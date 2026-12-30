import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ItemDetailDescriptionTab } from '@/components/ItemDetailDescriptionTab';

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key }) }));

const show = (description: string | string[] | undefined) =>
  render(<ItemDetailDescriptionTab description={description} />).container;
const textsOf = (page: HTMLElement, selector: string) =>
  [...page.querySelectorAll(selector)].map((part) => part.textContent?.replace(/\s+/g, ' ').trim());

describe('the description of a find', () => {
  it('keeps a sentence together that goes over two lines of the source', () => {
    const page = show('<p>The nun Maria is forced to \nflee her convent.</p><p>She joins.</p>');
    expect(textsOf(page, 'p')).toEqual([
      'The nun Maria is forced to flee her convent.',
      'She joins.',
    ]);
  });

  it('keeps the entries of a list in their list', () => {
    const page = show('Read on:\n<ul>\n<li>One</li>\n<li>Two<br></li>\n</ul>');
    expect(textsOf(page, 'p')).toEqual(['Read on:']);
    expect(textsOf(page, 'ul > li')).toEqual(['One', 'Two']);
    expect(page.querySelectorAll('li')).toHaveLength(2);
  });

  it('makes a list of entries that have none', () => {
    const page = show('Tracks\n<li>One</li>\n<li>Two</li>\nThe end');
    expect(textsOf(page, 'ul > li')).toEqual(['One', 'Two']);
    expect(page.querySelectorAll('ul')).toHaveLength(1);
    expect(textsOf(page, 'p')).toEqual(['Tracks', 'The end']);
  });

  it('leaves out links and paragraphs without content, but keeps pictures', () => {
    const page = show(
      '<b>Read</b><a href="https://a.example/"><br></a><div><br></div><p> </p>' +
        '<a href="https://b.example/"><img src="https://b.example/x.png" alt="Cover"></a>',
    );
    expect([...page.querySelectorAll('a')].map((link) => link.getAttribute('href'))).toEqual([
      'https://b.example/',
    ]);
    expect(page.querySelector('img')?.getAttribute('alt')).toBe('Cover');
    expect(page.querySelectorAll('p')).toHaveLength(2);
  });

  it('calls a link around a picture without a name by where it leads', () => {
    const page = show('<a href="https://b.example/x"><img src="https://b.example/x.png"></a>');
    expect(page.querySelector('a[href="https://b.example/x"] img')?.getAttribute('alt')).toBe(
      'b.example',
    );
    expect(page.querySelector('img')?.getAttribute('loading')).toBe('lazy');
  });

  it('keeps the lines of a text within bold or other marks', () => {
    const page = show('<b>01 First track\n02 Second <i>track\nand more</i></b>');
    expect(page.querySelector('p')?.innerHTML).toBe(
      '<b>01 First track<br>02 Second <i>track<br>and more</i></b>',
    );
  });

  it('leaves what stands between two entries where it is', () => {
    const page = show('<li>One</li><hr><li>Two</li>');
    expect([...(page.firstElementChild?.children ?? [])].map(({ tagName }) => tagName)).toEqual([
      'UL',
      'HR',
      'UL',
    ]);
  });

  it('puts headings below the title of the dialog', () => {
    const page = show('<h1>About</h1><p>Text</p><h2>More</h2><h4>Least</h4>');
    expect(textsOf(page, 'h3')).toEqual(['About', 'More']);
    expect(page.querySelector('h1,h2')).toBeNull();
    expect(textsOf(page, 'h4')).toEqual(['Least']);
  });

  it('makes a paragraph of each line of a plain text', () => {
    const lines = ['One & two', 'Three < four', 'Five <i>six</i>'];
    expect(textsOf(show('One & two\r\n\r\nThree < four<br><br />Five <i>six</i>'), 'p')).toEqual(
      lines.map((line) => line.replace(/<\/?i>/g, '')),
    );
    expect(textsOf(show(['First', 'Second']), 'p')).toEqual(['First', 'Second']);
  });

  it('runs and loads nothing from a description', () => {
    const page = show(
      '<p onclick="alert(1)" style="color:red">Text</p><script>alert(1)</script>' +
        '<img src="x" onerror="alert(1)"><a href="javascript:alert(1)">Link</a><li><svg onload="alert(1)">',
    );
    expect(page.innerHTML).not.toMatch(/alert|onclick|onerror|onload|script|style=/);
    expect(page.textContent).toContain('Text');
  });

  it.each([
    undefined,
    '',
    ' \n ',
    '<p><br></p>',
    '<ul><li><br></li></ul>',
    '<div><iframe></iframe></div>',
  ])('says so if there is none (%j)', (description) => {
    expect(show(description).textContent).toBe('common:noDescription');
  });
});
