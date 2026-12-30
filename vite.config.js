import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { analyzer } from 'vite-bundle-analyzer';
import { offlineFiles } from './scripts/offlineFiles.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function licenseDocuments() {
  const documents = ['LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md'];

  return {
    name: 'license-documents',
    apply: 'build',
    generateBundle() {
      for (const fileName of documents) {
        this.emitFile({
          type: 'asset',
          fileName,
          source: readFileSync(path.resolve(__dirname, fileName), 'utf8'),
        });
      }
    },
  };
}

/** Only a shelf that most first visits do not have asks many questions at once. */
const LOADED_LATER = /\/@tanstack\/.*\/(useQueries|queriesObserver)\./;

/** Libraries that change rarely. Everything else from outside goes to "vendor". */
const CHUNKS = [
  ['react-core', /\/(react|react-dom|scheduler)\//],
  ['query-core', /\/@tanstack\/react-query\//],
  ['ui-kit', /\/(lucide-react|cmdk)\//],
  ['state-core', /\/jotai\//],
];

export default defineConfig(({ mode }) => {
  const isAnalyzeMode = process.env.ANALYZE === 'true' || mode === 'analyze';
  const normalizedBasePath = (() => {
    const raw = process.env.VITE_BASE_PATH?.trim();
    if (!raw) return '/Internet-Archive-Explorer/';
    const withLeadingSlash = raw.startsWith('/') ? raw : `/${raw}`;
    return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`;
  })();

  return {
    base: normalizedBasePath,
    server: {
      hmr: { overlay: false },
      watch: { usePolling: false },
    },
    optimizeDeps: {
      force: false,
    },
    plugins: [
      react(),
      licenseDocuments(),
      offlineFiles(),
      analyzer({
        enabled: isAnalyzeMode,
        analyzerMode: 'json',
        fileName: 'bundle-report',
        reportTitle: 'Archive Explorer Bundle Report',
        openAnalyzer: false,
        defaultSizes: 'brotli',
      }),
    ],
    envPrefix: 'VITE_',
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules') || LOADED_LATER.test(id)) return;
            return CHUNKS.find(([, files]) => files.test(id))?.[0] ?? 'vendor';
          },
        },
      },
      assetsDir: 'assets',
      sourcemap: false,
    },
  };
});
