import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import ts from 'typescript';

const source = await readFile(new URL('../data/site.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { siteEntries, writingEntries, projectEntries, walkthroughEntries } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`
);
const origin = process.env.AUDIT_ORIGIN || 'http://127.0.0.1:3100';
const destinations = new Set(siteEntries.map((entry) => entry.href));
const documents = new Set([
  '/about',
  ...[...writingEntries, ...projectEntries, ...walkthroughEntries].map((entry) => entry.href),
]);
const results = [];
for (const entry of siteEntries) {
  const response = await fetch(new URL(entry.href, origin), { signal: AbortSignal.timeout(60000) });
  assert.equal(response.status, 200, `${entry.href} status`);
  const html = await response.text();
  assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1, `${entry.href} must have one h1`);
  assert.match(html, /<meta name="description" content="[^"\s][^"]*"/, `${entry.href} description`);
  const idValues = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  const ids = new Set(idValues);
  assert.equal(ids.size, idValues.length, `${entry.href} duplicate element IDs`);
  const links = [...html.matchAll(/<a\s[^>]*href="([^"]*)"/g)].map((match) => match[1]);
  for (const href of links) {
    assert.ok(href.length, `${entry.href} empty href`);
    if (href.startsWith('/') && !href.startsWith('//'))
      assert.ok(
        destinations.has(href.split(/[?#]/)[0]),
        `${entry.href} unknown internal link ${href}`,
      );
    if (href.startsWith('#'))
      assert.ok(ids.has(href.slice(1)), `${entry.href} missing anchor ${href}`);
  }
  if (documents.has(entry.href)) {
    const document = await readFile(
      new URL(`../public/docs${entry.href}.md`, import.meta.url),
      'utf8',
    );
    const data = JSON.parse(
      html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1] || 'null',
    );
    assert.equal(data?.props?.pageProps?.content, document, `${entry.href} full authored document`);
    if (entry.kind === 'walkthrough') {
      const count = (document.match(/^- \[[ xX]\]/gm) || []).length;
      assert.equal(
        (html.match(/type="checkbox"/g) || []).length,
        count,
        `${entry.href} all checklist controls`,
      );
    } else {
      const notes =
        entry.href === '/projects/pokelm'
          ? await readFile(new URL('../public/docs/blog/learning-elm.md', import.meta.url), 'utf8')
          : '';
      if (notes)
        assert.equal(
          data.props.pageProps.notes,
          notes,
          'PokElm includes the complete Learning Elm notes',
        );
      const fullSource = document + '\n' + notes;
      const fences = (fullSource.match(/^```/gm) || []).length / 2;
      assert.equal(
        (html.match(/<pre(?:\s|>)/g) || []).length,
        fences,
        `${entry.href} all code blocks`,
      );
      for (const [, , code] of fullSource.matchAll(/^```([^\n]*)\n([\s\S]*?)^```\s*$/gm)) {
        const escaped = code
          .replace(/\n$/, '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#x27;');
        assert.ok(html.includes(escaped), `${entry.href} full server-rendered code source`);
      }
    }
  }
  results.push({
    route: entry.href,
    status: response.status,
    headings: (html.match(/<h1(?:\s|>)/g) || []).length,
    links: links.length,
  });
}
process.stdout.write(JSON.stringify({ origin, pages: results.length, results }, null, 2) + '\n');
