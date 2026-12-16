import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

import ts from 'typescript';

const code = await readFile(new URL('../components/pair/registry.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(code, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { choices, connected, isConnected, earlyScript, resolveWorld } = await import(
  'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64')
);
test('all seven worlds are selectable', () => {
  const names = choices.map(([slug]) => slug);
  assert.deepEqual(names, [
    'side-by-side',
    'windows-98',
    'bauhaus',
    'cyberpunk',
    'geocities',
    'solarized-dark',
    'synthwave',
  ]);
  assert.deepEqual(connected, names);
  assert.deepEqual(names.filter(isConnected), connected);
  for (const slug of [null, 'windows98', 'windows-98', 'futurism', 'bad', ...names])
    assert.equal(
      resolveWorld(slug, connected),
      slug === 'bauhaus' ||
        slug === 'cyberpunk' ||
        slug === 'geocities' ||
        slug === 'solarized-dark' ||
        slug === 'synthwave'
        ? slug
        : ['windows98', 'windows-98'].includes(slug)
          ? 'windows-98'
          : 'side-by-side',
    );
});
test('pre-paint resolution honours links and storage denial without writing', () => {
  for (const [saved, search, expected] of [
    ['windows98', '', 'windows-98'],
    ['bauhaus', '', 'bauhaus'],
    ['windows-98', '?world=cyberpunk', 'cyberpunk'],
    ['cyberpunk', '', 'cyberpunk'],
    ['geocities', '', 'geocities'],
    ['bauhaus', '?world=geocities', 'geocities'],
    ['windows-98', '?world=bauhaus', 'bauhaus'],
    ['windows-98', '?world=futurism', 'side-by-side'],
    ['solarized-dark', '', 'solarized-dark'],
    ['geocities', '?world=solarized-dark', 'solarized-dark'],
    ['synthwave', '', 'synthwave'],
    ['geocities', '?world=synthwave', 'synthwave'],
    [null, '?world=windows98', 'windows-98'],
    [null, '', 'side-by-side'],
  ]) {
    const root = { dataset: {}, style: { setProperty() {} }, toggleAttribute() {} };
    const storage = {
      getItem(key) {
        if (saved === null) throw Error();
        return key === 'site-theme' ? saved : null;
      },
    };
    const hints = [];
    vm.runInNewContext(earlyScript(), {
      window: { addEventListener() {} },
      document: {
        documentElement: root,
        createElement: (tag) => ({ tag }),
        head: { append: (node) => hints.push(node) },
      },
      history: {},
      location: { search },
      URLSearchParams,
      localStorage: storage,
      sessionStorage: storage,
    });
    assert.equal(root.dataset.theme, expected);
    assert.deepEqual(
      hints.map((h) => [h.tag, h.rel, h.as, h.crossOrigin, h.href]),
      expected === 'cyberpunk' || expected === 'synthwave'
        ? [['link', 'preload', 'font', 'anonymous', '/pair/signal/barlow-800.woff2']]
        : [],
    );
  }
});

test('the initial theme and reading anchor survive a router replacement on reload', () => {
  const pair = { world: 'bauhaus', position: { block: 'paragraph', offset: 47, y: 1100 } };
  const history = { state: { pair } },
    window = { addEventListener() {} };
  const root = { dataset: {}, style: { setProperty() {} }, toggleAttribute() {} };
  const storage = { getItem: () => null };
  vm.runInNewContext(earlyScript(), {
    window,
    history,
    document: { documentElement: root },
    location: { search: '' },
    URLSearchParams,
    localStorage: storage,
    sessionStorage: storage,
  });
  history.state = {};
  assert.equal(root.dataset.theme, 'bauhaus');
  assert.deepEqual(window.pairBoot.entry.position, pair.position);
});
