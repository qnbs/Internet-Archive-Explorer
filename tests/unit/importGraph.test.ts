import { describe, expect, it } from 'vitest';
import { importersOf, reachedFrom } from '../../scripts/importGraph.mjs';

const SOURCES = new Map([
  ['utils/a.ts', 'export const a = 1;'],
  ['hooks/useA.ts', "import {\n  a,\n} from '@/utils/a';\nimport { atom } from 'jotai';"],
  [
    'components/Panel.tsx',
    "import type { A } from '../utils/a';\nimport { useA } from '../hooks/useA';",
  ],
  ['components/Host.tsx', "const Panel = lazy(() => withTexts(['x'], () => import('./Panel')));"],
  ['components/Late.tsx', "const load = () => import ('../utils/a');"],
  ['store/index.ts', "export { a } from '../utils/a';\nimport '../hooks/gone';"],
  ['store/tight.ts', "export{a}from'../utils/a';"],
  ['store/data.ts', "const a = import('../utils/a', { with: { type: 'json' } });"],
  ['store/words.ts', "// import '../utils/a'\nconst text = \"import '../utils/a'\";"],
  ['tests/unit/store.test.ts', "import { a } from '@/store';"],
]);

describe('what a change can reach', () => {
  it('follows imports of every kind through all files', () => {
    expect([...reachedFrom(['utils/a.ts'], importersOf(SOURCES))].sort()).toEqual([
      'components/Host.tsx',
      'components/Late.tsx',
      'components/Panel.tsx',
      'hooks/useA.ts',
      'store/data.ts',
      'store/index.ts',
      'store/tight.ts',
      'tests/unit/store.test.ts',
      'utils/a.ts',
    ]);
  });

  it('finds who still imports a file that is gone', () => {
    const importers = importersOf(SOURCES, ['hooks/gone.ts']);
    expect(reachedFrom(['hooks/gone.ts'], importers)).toContain('tests/unit/store.test.ts');
  });

  it.each([
    ['./a.js', 'store/a.ts'],
    ['./a', 'store/a/index.js'],
    ['./a.mjs', 'store/a.mjs'],
    ['./a.css', 'store/a.css'],
  ])('knows that %s can mean %s', (name, file) => {
    const sources = new Map([['store/b.ts', `import '${name}';`]]);
    expect([...importersOf(sources, [file]).keys()]).toEqual([file]);
  });

  it('comes to an end where files import each other', () => {
    const circle = new Map([
      ['a.ts', "import './b';"],
      ['b.ts', "import './a';"],
    ]);
    expect([...reachedFrom(['a.ts'], importersOf(circle))].sort()).toEqual(['a.ts', 'b.ts']);
  });
});
