import { sanitizeHtml } from './sanitizer';

const BLOCKS =
  'address,article,aside,blockquote,center,dd,div,dl,dt,figure,footer,h1,h2,h3,h4,h5,h6,header,hr,li,main,menu,nav,ol,p,pre,section,table,ul';
/** Counts as content without any text. */
const VISIBLE = 'img,hr,table,video,audio';

const isElement = (node: Node): node is Element => node.nodeType === Node.ELEMENT_NODE;
const isEmpty = (part: Element) =>
  !part.textContent?.trim() && !part.matches(VISIBLE) && !part.querySelector(VISIBLE);
const isBlank = (node: Node) => node.nodeType === Node.TEXT_NODE && !node.textContent?.trim();

const removeEmptyParts = (body: HTMLElement) => {
  for (const link of body.querySelectorAll('a')) {
    if (isEmpty(link)) link.replaceWith(...link.childNodes);
  }
  for (const part of body.querySelectorAll(BLOCKS)) {
    if (isEmpty(part)) part.remove();
  }
};

/**
 * Pictures load when they come near. A link around one is called by where it leads if the
 * picture has no name.
 */
const preparePictures = (body: HTMLElement) => {
  for (const picture of body.querySelectorAll('img')) picture.setAttribute('loading', 'lazy');
  for (const link of body.querySelectorAll('a')) {
    const picture = link.querySelector('img');
    const isNamed = link.textContent?.trim() || link.querySelector('img[alt]:not([alt=""])');
    if (picture && !isNamed) picture.alt = link.hostname || link.href;
  }
};

/** The title of the dialog is the second level. */
const lowerHeadings = (body: HTMLElement) => {
  for (const heading of body.querySelectorAll('h1,h2')) {
    const lower = body.ownerDocument.createElement('h3');
    lower.append(...heading.childNodes);
    heading.replaceWith(lower);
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
    while (next && (next.nodeName === 'LI' || isBlank(next))) {
      list.append(next);
      next = list.nextSibling;
    }
  }
};

/** The new lines of a text within bold or other marks. */
const breakLines = (part: Element) => {
  const texts = part.ownerDocument.createTreeWalker(part, NodeFilter.SHOW_TEXT);
  const found: Text[] = [];
  while (texts.nextNode()) found.push(texts.currentNode as Text);
  for (const text of found) {
    const lines = text.data.split(/\s*\n\s*/);
    text.replaceWith(
      ...lines.flatMap((line, index) =>
        index > 0 ? [part.ownerDocument.createElement('br'), line] : [line],
      ),
    );
  }
  return part;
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
      open.append(breakLines(node));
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
  const { body } = new DOMParser().parseFromString(sanitizeHtml(source), 'text/html');
  removeEmptyParts(body);
  preparePictures(body);
  lowerHeadings(body);
  completeLists(body);
  body.replaceChildren(...paragraphsOf(body));
  return sanitizeHtml(body.innerHTML);
};
