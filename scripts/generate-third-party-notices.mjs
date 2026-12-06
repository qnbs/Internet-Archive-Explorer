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
]);

const unresolvedEvidence = new Map([
  [
    'react-remove-scroll-bar@2.3.8',
    {
      source: 'https://github.com/theKashey/react-remove-scroll-bar',
      issue: '#72',
      reason:
        'The package metadata declares MIT, but the installed package has no license text or copyright notice. ' +
        'The available upstream release metadata does not establish an authoritative copyright attribution; ' +
        'the declared license alone is not sufficient evidence to reproduce its required notice.',
    },
  ],
]);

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
    if (url.protocol === 'git:' || url.protocol === 'ssh:') url.protocol = 'https:';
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

function formatPackage(item) {
  const versions = [...(item.versions || [])].sort();
  return {
    name: item.name,
    version: versions.join(', '),
    id: `${item.name}@${versions.join(',')}`,
    declaredLicense: item.license || 'NOASSERTION',
    directory: item.paths?.[0],
  };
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
const packages = Object.entries(licenseGroups)
  .flatMap(([, entries]) => entries)
  .map(formatPackage)
  .sort(
    (left, right) => compareText(left.name, right.name) || compareText(left.version, right.version),
  );

if (packages.length === 0) {
  throw new Error('pnpm returned an empty production dependency license inventory.');
}

const licenseBlocks = new Map();
const unresolved = [];
const inventoryRows = [];

for (const item of packages) {
  if (!item.directory) {
    throw new Error(`pnpm did not provide an installed package path for ${item.id}.`);
  }

  const packageJsonPath = path.join(item.directory, 'package.json');
  const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
  const source = packageRepository(packageJson, packageJson.homepage);
  const files = licenseFiles(item.directory);
  const evidence = upstreamEvidence.get(item.name);
  const expectedUnresolved = unresolvedEvidence.get(item.id);
  const texts = files.map((file) => ({
    file,
    source,
    text: readFileSync(path.join(item.directory, file), 'utf8')
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+$/gm, '')
      .trimEnd(),
  }));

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
    unresolved.push({ ...item, ...expectedUnresolved, source });
  } else if (expectedUnresolved) {
    throw new Error(
      `${item.id} now has installed license text; remove its stale unresolved-evidence record after review.`,
    );
  }

  const packageStatus = texts.length > 0 ? 'License text included' : 'Unresolved; see below';
  inventoryRows.push(
    `| \`${markdownCell(item.name)}\` | \`${markdownCell(item.version)}\` | ${markdownCell(item.declaredLicense)} | ${markdownCell(source)} | ${packageStatus} |`,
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

const generated = `${lines
  .join('\n')
  .replace(/\n{3,}/g, '\n\n')
  .trimEnd()}\n`;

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
