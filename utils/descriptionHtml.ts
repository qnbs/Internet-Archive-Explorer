import { sanitizeHtml } from './sanitizer';

const BLOCKS =
  'address,article,aside,blockquote,center,dd,div,dl,dt,figure,footer,h1,h2,h3,h4,h5,h6,header,hr,li,main,menu,nav,ol,p,pre,section,table,ul';
/** Counts as content without any text. */
const VISIBLE = 'img,hr,table,video,audio';

const isElement = (node: Node): node is Element => node.nodeType === Node.ELEMENT_NODE;
const isEmpty = (part: Element) => !part.textContent?.trim() && !part.querySelector(VISIBLE);

const removeEmptyParts = (body: HTMLElement) => {
  for (const link of body.querySelectorAll('a')) {
    if (isEmpty(link)) link.replaceWith(...link.childNodes);
  }
  for (const part of body.querySelectorAll('p,div,li')) {
    if (isEmpty(part)) part.remove();
  }
};

/** Puts entries without a list into one, together with those that follow. */
const completeLists = (body: HTMLElement) => {
  for (const entry of body.querySelectorAll('li')) {
    if (entry.parentElement?.closest('ul,ol,menu') === entry.parentElement) continue;
    const list = body.ownerDocument.createElement('ul');
    entry.replaceWith(list);
    list.append(entry);
    let next = list.nextSibling;
    while (next && (next.nodeName === 'LI' || !next.textContent?.trim())) {
      list.append(next);
      next = list.nextSibling;
    }
  }
};

/** Outside of any block, a new line in the source is meant as one. */
const paragraphsOf = (body: HTMLElement) => {
  const page = body.ownerDocument;
  const blocks: Element[] = [];
  let open = page.createElement('p');
  const close = () => {
    if (!isEmpty(open)) blocks.push(open);
    open = page.createElement('p');
  };
  const addText = (text: string) => {
    for (const [index, line] of text.split(/\n/).entries()) {
      if (index > 0) close();
      open.append(line);
    }
  };
  for (const node of [...body.childNodes]) {
    if (!isElement(node)) {
      if (node.nodeType === Node.TEXT_NODE) addText(node.textContent ?? '');
    } else if (node.matches(BLOCKS) || node.querySelector(BLOCKS)) {
      close();
      blocks.push(node);
    } else if (node.nodeName === 'BR') {
      close();
    } else {
      open.append(node);
    }
  }
  close();
  return blocks;
};

/**
 * The description of a find as clean HTML. People write it in many ways: as plain lines, as
 * paragraphs, with entries outside of a list or links without a text. Empty if it says nothing.
 */
export const descriptionHtml = (description: string | string[] | undefined): string => {
  const source = Array.isArray(description) ? description.join('\n') : (description ?? '');
  // This document runs and loads nothing.
  const { body } = new DOMParser().parseFromString(source, 'text/html');
  removeEmptyParts(body);
  completeLists(body);
  body.replaceChildren(...paragraphsOf(body));
  return sanitizeHtml(body.innerHTML);
};
