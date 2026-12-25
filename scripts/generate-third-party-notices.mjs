import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = path.join(root, 'THIRD_PARTY_NOTICES.md');
const checkOnly = process.argv.includes('--check');
const compareText = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

const upstreamEvidence = new Map([
  [
    '@radix-ui/react-compose-refs',
    {
      version: '1.1.2',
      file: 'Upstream release source',
      source: 'https://github.com/radix-ui/primitives',
      text: `MIT License

Copyright (c) 2022 WorkOS

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`,
    },
  ],
  [
    '@radix-ui/react-context',
    {
      version: '1.1.2',
      file: 'Upstream release source',
      source: 'https://github.com/radix-ui/primitives',
      reuse: '@radix-ui/react-compose-refs',
    },
  ],
  [
    '@radix-ui/react-id',
    {
      version: '1.1.1',
      file: 'Upstream release source',
      source: 'https://github.com/radix-ui/primitives',
      reuse: '@radix-ui/react-compose-refs',
    },
  ],
  [
    '@radix-ui/react-use-callback-ref',
    {
      version: '1.1.1',
      file: 'Upstream release source',
      source: 'https://github.com/radix-ui/primitives',
      reuse: '@radix-ui/react-compose-refs',
    },
  ],
  [
    '@radix-ui/react-use-escape-keydown',
    {
      version: '1.1.1',
      file: 'Upstream release source',
      source: 'https://github.com/radix-ui/primitives',
      reuse: '@radix-ui/react-compose-refs',
    },
  ],
  [
    '@radix-ui/react-use-layout-effect',
    {
      version: '1.1.1',
      file: 'Upstream release source',
      source: 'https://github.com/radix-ui/primitives',
      reuse: '@radix-ui/react-compose-refs',
    },
  ],
  [
    'data-uri-to-buffer',
    {
      version: '4.0.1',
      file: 'README.md license section',
      source: 'https://github.com/TooTallNate/node-data-uri-to-buffer',
      text: `(The MIT License)

Copyright (c) 2014 Nathan Rajlich <nathan@tootallnate.net>

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
'Software'), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`,
    },
  ],
  [
    'react-remove-scroll-bar',
    {
      version: '2.3.8',
      file: 'LICENSE in the upstream repository, added there after this release',
      source: 'https://github.com/theKashey/react-remove-scroll-bar',
      text: `MIT License

Copyright (c) 2025 Anton Korzunov <thekashey@gmail.com>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`,
    },
  ],
]);

/** Packages whose license text is still unknown: id, then source, issue and reason. */
const unresolvedEvidence = new Map([]);

function packageRepository(packageJson, fallback) {
  const repository = packageJson?.repository;
  const repositoryUrl = typeof repository === 'string' ? repository : repository?.url;
  const rawSource = repositoryUrl || fallback || '';
  const githubScp = rawSource.match(/^(?:git@|ssh:\/\/git@)github\.com[:/](.+)$/i);
  if (githubScp) return `https://github.com/${githubScp[1].replace(/\.git$/, '')}`;

  try {
    const url = new URL(rawSource.replace(/^git\+/, ''));
    url.username = '';
    url.password = '';
    if (url.protocol === 'git:' || url.protocol === 'ssh:') {
      return `https://${url.host}${url.pathname.replace(/\.git$/, '')}${url.search}${url.hash}`.replace(
        /\/$/,
        '',
      );
    }
    url.pathname = url.pathname.replace(/\.git$/, '');
    return url.toString().replace(/\/$/, '');
  } catch {
    return rawSource;
  }
}

function markdownCell(value) {
  return String(value || 'Not declared in package metadata')
    .replaceAll('|', '\\|')
    .replaceAll('\n', ' ');
}

function collectPackages(licenseGroups) {
  const packagesById = new Map();

  for (const entries of Object.values(licenseGroups)) {
    for (const entry of entries) {
      const expectedVersions = new Set(entry.versions || []);
      const paths = [...new Set(entry.paths || [])];
      const foundVersions = new Set();

      if (expectedVersions.size === 0 || paths.length === 0) {
        throw new Error(`pnpm did not provide versions and installed paths for ${entry.name}.`);
      }

      for (const directory of paths) {
        const packageJson = JSON.parse(readFileSync(path.join(directory, 'package.json'), 'utf8'));
        const version = packageJson.version;
        if (packageJson.name !== entry.name || !expectedVersions.has(version)) {
          throw new Error(
            `Installed package identity does not match pnpm inventory for ${entry.name}.`,
          );
        }

        foundVersions.add(version);
        const id = `${entry.name}@${version}`;
        const declaredLicense = entry.license || 'NOASSERTION';
        const item = packagesById.get(id) || {
          name: entry.name,
          version,
          id,
          declaredLicense,
          locations: [],
        };
        if (item.declaredLicense !== declaredLicense) {
          throw new Error(`Conflicting declared license metadata for ${id}.`);
        }

        item.locations.push({
          directory,
          source: packageRepository(packageJson, packageJson.homepage),
        });
        packagesById.set(id, item);
      }

      if (foundVersions.size !== expectedVersions.size) {
        throw new Error(`pnpm inventory has versions without installed paths for ${entry.name}.`);
      }
    }
  }

  return [...packagesById.values()]
    .map((item) => ({
      ...item,
      locations: item.locations.sort((left, right) => compareText(left.directory, right.directory)),
      sources: [...new Set(item.locations.map((location) => location.source).filter(Boolean))].sort(
        compareText,
      ),
    }))
    .sort(
      (left, right) =>
        compareText(left.name, right.name) || compareText(left.version, right.version),
    );
}

function licenseFiles(packageDirectory) {
  return readdirSync(packageDirectory, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        /^(licen[cs]e|copying|notice|copyright|patents)([._-]|$)/i.test(entry.name),
    )
    .map((entry) => entry.name)
    .sort();
}

function codeFence(text) {
  const longest = Math.max(0, ...(text.match(/`+/g) || []).map((match) => match.length));
  return '`'.repeat(Math.max(3, longest + 1));
}

const inventoryOutput = execFileSync('pnpm', ['licenses', 'list', '--prod', '--json'], {
  cwd: root,
  encoding: 'utf8',
});
const licenseGroups = JSON.parse(inventoryOutput);
const packages = collectPackages(licenseGroups);

if (packages.length === 0) {
  throw new Error('pnpm returned an empty production dependency license inventory.');
}

const licenseBlocks = new Map();
const unresolved = [];
const inventoryRows = [];

for (const item of packages) {
  const evidence = upstreamEvidence.get(item.name);
  const expectedUnresolved = unresolvedEvidence.get(item.id);
  const texts = item.locations.flatMap(({ directory, source }) =>
    licenseFiles(directory).map((file) => ({
      file,
      source,
      text: readFileSync(path.join(directory, file), 'utf8')
        .replace(/\r\n/g, '\n')
        .replace(/[ \t]+$/gm, '')
        .trimEnd(),
    })),
  );

  if (item.declaredLicense === 'NOASSERTION' && !expectedUnresolved) {
    throw new Error(
      `Missing declared license metadata for ${item.id}; qualify it before updating notices.`,
    );
  }

  if (texts.length === 0 && evidence) {
    if (evidence.version !== item.version || item.declaredLicense !== 'MIT') {
      throw new Error(`Upstream license evidence no longer matches ${item.id}.`);
    }

    const reused = evidence.reuse ? upstreamEvidence.get(evidence.reuse) : evidence;
    if (!reused?.text) {
      throw new Error(`Missing verified upstream license text for ${item.id}.`);
    }
    texts.push({
      file: evidence.file,
      source: evidence.source,
      text: reused.text,
    });
  }

  if (texts.length === 0) {
    if (!expectedUnresolved) {
      throw new Error(
        `No installed license text or reviewed upstream evidence for ${item.id}; qualify it before updating notices.`,
      );
    }
    unresolved.push({
      ...item,
      ...expectedUnresolved,
      source: item.sources[0] || expectedUnresolved.source,
    });
  } else if (expectedUnresolved) {
    throw new Error(
      `${item.id} now has installed license text; remove its stale unresolved-evidence record after review.`,
    );
  }

  const packageStatus = texts.length > 0 ? 'License text included' : 'Unresolved; see below';
  inventoryRows.push(
    `| \`${markdownCell(item.name)}\` | \`${markdownCell(item.version)}\` | ${markdownCell(item.declaredLicense)} | ${markdownCell(item.sources.join(', '))} | ${packageStatus} |`,
  );

  for (const entry of texts) {
    if (!entry.text) {
      throw new Error(`Empty license or notice file ${entry.file} in ${item.id}.`);
    }
    const hash = createHash('sha256').update(entry.text).digest('hex');
    const block = licenseBlocks.get(hash) || {
      packages: new Set(),
      files: new Set(),
      source: new Set(),
      text: entry.text,
    };
    block.packages.add(item.id);
    block.files.add(entry.file);
    if (entry.source) block.source.add(entry.source);
    licenseBlocks.set(hash, block);
  }
}

for (const expected of unresolvedEvidence.keys()) {
  if (!packages.some((item) => item.id === expected)) {
    throw new Error(
      `Reviewed unresolved package ${expected} is no longer in the production graph.`,
    );
  }
}

const lines = [
  '# Third-Party Notices',
  '',
  '<!-- Generated by scripts/generate-third-party-notices.mjs; do not edit by hand. -->',
  '',
  'This file inventories the exact installed production dependency graph reported by',
  '`pnpm licenses list --prod --json`. A package manifest or scanner result is evidence of',
  'declared metadata, not by itself a legal conclusion. Unresolved evidence is identified',
  'explicitly below; do not infer copyright ownership from package author metadata.',
  '',
  'The project-owned source and documentation are licensed under Apache-2.0. Third-party',
  'materials retain their own licenses and rights. This notice does not relicense any',
  'dependency, font, Internet Archive item, screenshot content, or other external work.',
  '',
  '## Production dependency inventory',
  '',
  '| Package | Resolved version | Declared license | Package source/homepage | Evidence status |',
  '|---|---:|---|---|---|',
  ...inventoryRows,
  '',
  `The inventory contains ${packages.length} resolved production package records and ${licenseBlocks.size} distinct included license/notice text blocks.`,
  '',
  '## Included license and notice texts',
  '',
];

for (const [hash, block] of [...licenseBlocks.entries()].sort((a, b) => {
  const left = [...a[1].packages].sort()[0];
  const right = [...b[1].packages].sort()[0];
  return compareText(left, right);
})) {
  const fence = codeFence(block.text);
  lines.push(
    `### ${[...block.packages]
      .sort()
      .map((name) => `\`${name}\``)
      .join(', ')}`,
    '',
    `Source file(s): ${[...block.files]
      .sort()
      .map((name) => `\`${name}\``)
      .join(', ')}.`,
    block.source.size
      ? `Package source/homepage: ${[...block.source]
          .sort()
          .map((url) => `<${url}>`)
          .join(', ')}.`
      : '',
    `Included-text SHA-256: \`${hash}\`.`,
    '',
    `${fence}text`,
    block.text,
    fence,
    '',
  );
}

lines.push(
  '## Copied icons',
  '',
  'Many outline icons in `components/Icons.tsx` and a few other components are copied from',
  'Heroicons 1.0 or changed versions of them. Source: <https://github.com/tailwindlabs/heroicons>.',
  'The icons in `components/icons` were drawn for this project.',
  '',
  '```text',
  readFileSync(path.join(root, 'assets/LICENSE-heroicons.txt'), 'utf8').trim(),
  '```',
  '',
);

const bundledFonts = [
  ['Atkinson Hyperlegible Next', 'assets/fonts/LICENSE-atkinson-hyperlegible-next.txt'],
  ['Anybody', 'assets/fonts/LICENSE-anybody.txt'],
];

lines.push(
  '## Bundled fonts',
  '',
  'The files in `assets/fonts` are modified versions, made by `scripts/build-fonts.py` and named',
  'Archive Text and Archive Title. They remain under the SIL Open Font License 1.1.',
  '',
);
for (const [name, file] of bundledFonts) {
  const text = readFileSync(path.join(root, file), 'utf8').trim();
  lines.push(`### ${name}`, '', `Source file: \`${file}\`.`, '', '```text', text, '```', '');
}

if (unresolved.length > 0) {
  lines.push(
    '## Unresolved evidence',
    '',
    'These entries are not declared unlawful. Their metadata and current evidence are insufficient to reproduce required copyright/license notices with confidence; do not invent attribution.',
    '',
  );
  for (const item of unresolved) {
    lines.push(
      `### \`${item.name}@${item.version}\``,
      '',
      `- Declared license: \`${item.declaredLicense}\` (package metadata).`,
      `- Package source/homepage: <${item.source}>.`,
      `- Evidence gap: ${item.reason}`,
      `- Tracking issue: ${item.issue}. This unresolved item is a release-qualification blocker until verified or remediated.`,
      '',
    );
  }
}

const generated = `${lines.join('\n').trimEnd()}\n`;

if (checkOnly) {
  const existing = readFileSync(outputPath, 'utf8');
  if (existing !== generated) {
    console.error(
      'THIRD_PARTY_NOTICES.md is stale; run pnpm run generate:third-party-notices and review the diff.',
    );
    process.exitCode = 1;
  } else {
    console.log(`Third-party notices match ${packages.length} production package records.`);
  }
} else {
  writeFileSync(outputPath, generated);
  console.log(`Wrote third-party notices for ${packages.length} production package records.`);
}
