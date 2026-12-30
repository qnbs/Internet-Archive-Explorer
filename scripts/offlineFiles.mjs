import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const hash = (content) => createHash('sha256').update(content).digest('hex').slice(0, 10);

const filesIn = (folder) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)))
    .map((file) => file.split(path.sep).join('/'))
    .sort();

/** What the app needs to run. Pictures for app stores and long documents stay on the server. */
const IS_PART_OF_THE_APP =
  /^(index\.html|manifest\.json|sw-register\.js|assets\/.+|locales\/.+\.json|icons\/(favicon.*|apple-touch-icon\.png|icon\.svg|icon-192\.png))$/;

const replaceOnce = (file, placeholder, value) => {
  const content = readFileSync(file, 'utf8');
  if (content.split(placeholder).length !== 2) {
    throw new Error(`${file} does not hold "${placeholder}" exactly once.`);
  }
  writeFileSync(
    file,
    content.replace(placeholder, () => value),
  );
};

/**
 * Tells the service worker which version it belongs to and which files that version has. The version
 * comes from the content of the files, so building the same app again is not a new version.
 */
export function offlineFiles() {
  let outDir = '';
  let textsVersion = '';
  return {
    name: 'offline-files',
    apply: 'build',
    config({ publicDir = 'public' }) {
      const folder = path.join(publicDir, 'locales');
      const texts = filesIn(folder).map((file) => [file, readFileSync(path.join(folder, file))]);
      textsVersion = hash(texts.map(([file, content]) => file + hash(content)).join());
      return {
        define: { 'import.meta.env.VITE_TEXTS_VERSION': JSON.stringify(textsVersion) },
      };
    },
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle: {
      order: 'post',
      handler() {
        const files = Object.fromEntries(
          filesIn(outDir)
            .filter((file) => IS_PART_OF_THE_APP.test(file))
            // Texts have the same name in every version. The addition keeps the versions apart.
            .map((file) => [
              file.startsWith('locales/') ? `${file}?v=${textsVersion}` : file,
              hash(readFileSync(path.join(outDir, file))),
            ]),
        );
        const version = hash(JSON.stringify(files) + readFileSync(path.join(outDir, 'sw.js')));
        const page = path.join(outDir, 'index.html');
        replaceOnce(
          page,
          '<meta name="app-version" content="dev"',
          `<meta name="app-version" content="${version}"`,
        );
        // The page now names its version, so it must not count as the same file in the next one.
        files['index.html'] = hash(readFileSync(page));
        replaceOnce(
          path.join(outDir, 'sw.js'),
          "const RELEASE = { version: 'dev', files: {} };",
          `const RELEASE = ${JSON.stringify({ version, files })};`,
        );
      },
    },
  };
}
