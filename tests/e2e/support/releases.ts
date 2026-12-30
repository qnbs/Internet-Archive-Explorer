import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { brotliCompressSync } from 'node:zlib';

export const BASE_PATH = '/Internet-Archive-Explorer/';

export const buildRelease = (name: 'one' | 'two', folder: string): string => {
  const outDir = path.join(folder, name);
  if (existsSync(path.join(outDir, 'sw.js'))) return outDir;
  execFileSync('node', ['tests/e2e/support/buildRelease.mjs', name, outDir], {
    env: { ...process.env, NODE_ENV: 'production', VITE_BASE_PATH: BASE_PATH },
    stdio: 'inherit',
  });
  return outDir;
};

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

/** `silent` takes the question and never answers, like a very weak connection. */
export type Connection = 'good' | 'silent' | 'gone';

/** Stands in for GitHub Pages: one release at a time, and the files of the one before are gone. */
export const startHost = async () => {
  const state = { release: '', connection: 'good' as Connection };
  /** What was sent, by path, in the size it has on the way. */
  const sent: { file: string; kB: number }[] = [];
  const server = createServer((request, response) => {
    if (state.connection === 'gone') return void request.socket.destroy();
    if (state.connection === 'silent') return;
    const { pathname } = new URL(request.url ?? '/', 'http://host');
    const file = pathname.replace(BASE_PATH, '') || 'index.html';
    const source = path.join(state.release, file);
    if (!pathname.startsWith(BASE_PATH) || !existsSync(source)) {
      response.writeHead(404, { 'content-type': 'text/html' }).end('Not found');
      return;
    }
    const body = readFileSync(source);
    const isPacked = /\.(woff2|png)$/.test(file);
    sent.push({ file, kB: (isPacked ? body : brotliCompressSync(body)).length / 1024 });
    response.writeHead(200, {
      'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      'cache-control': 'max-age=600',
    });
    response.end(body);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    /** `sw-register.js` leaves the service worker out on "localhost" itself, but not here. */
    address: `http://explorer.localhost:${port}${BASE_PATH}`,
    sent,
    publish: (release: string) => {
      state.release = release;
    },
    connect: (connection: Connection) => {
      state.connection = connection;
      if (connection === 'gone') server.closeAllConnections();
    },
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
};

export type Host = Awaited<ReturnType<typeof startHost>>;
