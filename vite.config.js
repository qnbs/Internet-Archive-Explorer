import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { analyzer } from 'vite-bundle-analyzer';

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
      analyzer({
        enabled: isAnalyzeMode,
        analyzerMode: 'json',
        fileName: 'bundle-report',
        reportTitle: 'Internet Archive Explorer Bundle Report',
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
            if (!id.includes('node_modules')) return;

            if (
              id.includes('/react/') ||
              id.includes('/react-dom/') ||
              id.includes('/scheduler/') ||
              id.includes('/react-router-dom/')
            ) {
              return 'react-core';
            }

            if (id.includes('/@tanstack/react-query/')) {
              return 'query-core';
            }

            if (id.includes('/@google/genai/')) {
              return 'ai-sdk';
            }

            if (
              id.includes('/framer-motion/') ||
              id.includes('/lucide-react/') ||
              id.includes('/cmdk/')
            ) {
              return 'ui-kit';
            }

            if (
              id.includes('/@dnd-kit/core/') ||
              id.includes('/@dnd-kit/sortable/') ||
              id.includes('/@dnd-kit/utilities/')
            ) {
              return 'dnd-kit';
            }

            if (id.includes('/jotai/')) {
              return 'state-core';
            }

            return 'vendor';
          },
        },
      },
      assetsDir: 'assets',
      sourcemap: false,
    },
  };
});
