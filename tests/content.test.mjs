import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import test from 'node:test';

import ts from 'typescript';

const source = await readFile(new URL('../data/site.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const {
  siteEntries,
  writingEntries,
  projectEntries,
  walkthroughEntries,
  workEntries,
  lifeEntries,
  getEntryForPath,
} = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const exists = async (path) => {
  try {
    await access(new URL('../' + path, import.meta.url));
    return true;
  } catch {
    return false;
  }
};
const routeExists = async (href) => {
  const path = href.split(/[?#]/)[0];
  return (
    (await exists(`pages${path === '/' ? '/index' : path}.tsx`)) ||
    (await exists(`pages${path}/index.tsx`)) ||
    (path.startsWith('/walkthroughs/') && (await exists(`public/docs${path}.md`)))
  );
};

test('every catalog destination has a page or published walkthrough', async () => {
  assert.equal(new Set(siteEntries.map((entry) => entry.href)).size, siteEntries.length);
  for (const entry of siteEntries) {
    assert.ok(entry.title && entry.description && entry.kind, entry.href);
    assert.ok(await routeExists(entry.href), `Missing route ${entry.href}`);
    assert.equal(getEntryForPath(entry.href + '?view=reading#section')?.href, entry.href);
  }
  assert.equal(getEntryForPath('/does-not-exist'), undefined);
});

test('all published writing, projects, and walkthrough documents are discoverable', async () => {
  for (const [directory, entries] of [
    ['blog', writingEntries],
    ['projects', projectEntries],
    ['walkthroughs', walkthroughEntries],
  ]) {
    const docs = (await readdir(new URL(`../public/docs/${directory}/`, import.meta.url))).filter(
      (name) => name.endsWith('.md'),
    );
    assert.deepEqual(
      new Set(entries.map((entry) => entry.href)),
      new Set(docs.map((name) => `/${directory}/${name.replace(/\.md$/, '')}`)),
    );
  }
  assert.ok(workEntries.some((entry) => entry.href === '/blog'));
  assert.ok(lifeEntries.some((entry) => entry.href === '/walkthroughs/skyrim'));
  assert.ok(lifeEntries.some((entry) => entry.href === '/walkthroughs/fm24-chelsea-1998'));
});

test('published Markdown has no empty or broken internal links', async () => {
  for (const entry of [...writingEntries, ...projectEntries, ...walkthroughEntries]) {
    const content = await readFile(
      new URL(`../public/docs${entry.href}.md`, import.meta.url),
      'utf8',
    );
    assert.equal(/\[[^\]]+\]\(\s*\)/.test(content), false, `Empty link in ${entry.href}`);
    for (const [, raw] of content.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      const href = raw.replace(/^https?:\/\/(?:www\.)?ajcumine\.com(?=\/|$)/, '');
      if (href.startsWith('/') && !href.startsWith('//'))
        assert.ok(await routeExists(href), `Broken ${href} in ${entry.href}`);
    }
  }
});

test('writing catalog dates match the authored documents', async () => {
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  for (const entry of writingEntries) {
    const content = await readFile(
      new URL(`../public/docs${entry.href}.md`, import.meta.url),
      'utf8',
    );
    const match = content.match(/Written:\s*(\d+)(?:st|nd|rd|th)?\s+(\w+)\s+(\d{4})/);
    assert.ok(match, entry.href);
    assert.equal(
      entry.writtenDate,
      `${match[3]}-${String(months.indexOf(match[2]) + 1).padStart(2, '0')}-${match[1].padStart(2, '0')}`,
    );
  }
});
