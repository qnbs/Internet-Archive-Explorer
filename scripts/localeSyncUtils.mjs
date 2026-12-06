const PROTOTYPE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function setDeep(obj, dotPath, value) {
  const parts = dotPath.split('.');
  if (parts.some((part) => PROTOTYPE_KEYS.has(part))) {
    throw new Error('Cannot write a prototype-sensitive locale key path.');
  }

  let cur = obj;
  for (const part of parts.slice(0, -1)) {
    const child = Object.hasOwn(cur, part) ? cur[part] : undefined;
    if (typeof child !== 'object' || child === null) {
      const next = {};
      Object.defineProperty(cur, part, {
        configurable: true,
        enumerable: true,
        value: next,
        writable: true,
      });
      cur = next;
    } else {
      cur = child;
    }
  }

  Object.defineProperty(cur, parts[parts.length - 1], {
    configurable: true,
    enumerable: true,
    value,
    writable: true,
  });
}
