import { archiveFileUrl, managedSize } from '@/utils/itemFacts';

export async function fetchDownload(
  identifier: string,
  filename: string,
  expected: number,
  signal: AbortSignal,
  progress: (bytes: number) => void,
) {
  const url = archiveFileUrl(identifier, filename, 'cors');
  if (!url || managedSize(String(expected)) === undefined) throw new Error('Invalid file');
  const response = await fetch(url, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
  });
  const length = response.headers.get('Content-Length');
  const reader = response.body?.getReader();
  try {
    if (response.status !== 200 || !reader || length !== String(expected))
      throw new Error('Missing or inconsistent length');
    const bytes = new Uint8Array(expected);
    let received = 0;
    let last = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (chunk.value.byteLength > expected - received) throw new Error('Too many bytes');
      bytes.set(chunk.value, received);
      received += chunk.value.byteLength;
      const now = performance.now();
      if (now - last >= 150) {
        progress(received);
        last = now;
      }
    }
    if (received !== expected) throw new Error('Incomplete file');
    return new Blob([bytes]);
  } catch (error) {
    void reader?.cancel().catch(() => undefined);
    throw error;
  } finally {
    reader?.releaseLock();
  }
}

export function offerFile(blob: Blob, filename: string) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  try {
    link.href = url;
    link.download = filename.split('/').pop() ?? filename;
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
