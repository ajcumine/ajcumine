import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import ts from 'typescript';

const source = await readFile(new URL('../lib/walkthrough.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { parseWalkthrough, stableInstructionId, decodeProgress, legacyPositions } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`
);
test('reference bullets remain separate from steps and numbered instructions', () => {
  const doc = parseWalkthrough(
    '# Sample\n## Year 1\n- One\n- Two\n1. Three\n- [ ] Do this\n- Four',
  );
  assert.deepEqual(
    doc.sections[0].blocks.map((b) => b.type),
    ['bullet-list', 'ordered-list', 'checklist', 'bullet-list'],
  );
  assert.deepEqual(doc.sections[0].blocks[0].items, ['One', 'Two']);
  assert.equal(doc.items.length, 1);
  assert.equal(doc.items[0].legacyId, 'item-0');
});

const skyrim = parseWalkthrough(
  await readFile(new URL('../public/docs/walkthroughs/skyrim.md', import.meta.url), 'utf8'),
);
const football = parseWalkthrough(
  await readFile(
    new URL('../public/docs/walkthroughs/fm24-chelsea-1998.md', import.meta.url),
    'utf8',
  ),
);

test('all published guide steps and reference tables survive parsing', () => {
  assert.equal(skyrim.items.length, 229);
  assert.equal(football.items.length, 126);
  for (const guide of [skyrim, football]) {
    assert.ok(guide.title.length > 10);
    assert.equal(new Set(guide.items.map((item) => item.id)).size, guide.items.length);
    assert.equal(new Set(guide.sections.map((section) => section.id)).size, guide.sections.length);
    assert.ok(guide.sections.every((section) => section.blocks.length));
  }
  assert.ok(
    football.sections.some((section) => section.blocks.some((block) => block.type === 'table')),
  );
});

test('inserting or moving unrelated instructions preserves completion identity', () => {
  const first = '# Guide\n\n## First\n- [ ] `Main` Go to Riverwood\n- [ ] `Side` Visit the inn\n';
  const changed =
    '# Guide\n\n## A new section\n- [ ] `Collectible` Find the stone\n- [ ] `Side` Visit the inn\n\n## Relocated\n- [ ] `Main` Go to Riverwood\n';
  const a = parseWalkthrough(first);
  const b = parseWalkthrough(changed);
  assert.equal(a.items[0].id, b.items[2].id);
  assert.equal(a.items[1].id, b.items[1].id);
  assert.notEqual(a.items[0].id, b.items[0].id);
});

test('repeated instructions are unique and whitespace normalisation is stable', () => {
  const guide = parseWalkthrough('# Guide\n## One\n- [ ] `Main` Go home\n- [ ] `Main` Go home\n');
  assert.notEqual(guide.items[0].id, guide.items[1].id);
  assert.equal(stableInstructionId('Main', 'Go  home'), stableInstructionId('Main', 'Go home'));
});

test('legacy positional progress migrates to the same real instructions', () => {
  const result = decodeProgress(
    null,
    JSON.stringify(['item-0', 'item-17', 'item-228', 'item-999', 15, null]),
    skyrim.items,
  );
  assert.equal(result.migrated, true);
  assert.deepEqual(result.completed, [
    skyrim.items[0].id,
    skyrim.items[17].id,
    skyrim.items[228].id,
  ]);
});

test('the fixed legacy baseline survives content edits before a first migration', async () => {
  const baseline = JSON.parse(
    await readFile(new URL('../data/legacy-walkthrough-progress.json', import.meta.url), 'utf8'),
  );
  assert.equal(baseline.skyrim.length, 229);
  assert.equal(baseline['fm24-chelsea-1998'].length, 126);
  const inserted = parseWalkthrough(
    '# Guide\n## New\n- [ ] `Main` A brand new step\n- [ ] `Main` ' + skyrim.items[0].text,
  );
  const result = decodeProgress(null, JSON.stringify(['item-0']), inserted.items, baseline.skyrim);
  assert.deepEqual(result.completed, [skyrim.items[0].id]);
  assert.notEqual(result.completed[0], inserted.items[0].id);
});

test('new progress takes precedence so a deliberate reset does not resurrect old progress', () => {
  const current = JSON.stringify({ version: 2, completed: [] });
  assert.deepEqual(decodeProgress(current, JSON.stringify(['item-0']), skyrim.items), {
    completed: [],
    migrated: false,
  });
});

test('malformed progress is safe and unknown removed stable IDs remain recoverable', () => {
  assert.deepEqual(decodeProgress('{bad', 'false', skyrim.items), {
    completed: [],
    migrated: false,
  });
  const id = stableInstructionId('Other', 'A temporarily removed instruction');
  const current = JSON.stringify({ version: 2, completed: [id, id, 123, '<script>'] });
  assert.deepEqual(decodeProgress(current, null, skyrim.items), {
    completed: [id],
    migrated: false,
  });
  assert.deepEqual(decodeProgress(null, JSON.stringify({ 'item-0': true }), skyrim.items), {
    completed: [],
    migrated: false,
  });
});

test('note sections, numbered lists, and plain single-column tables are retained', () => {
  const guide = parseWalkthrough(
    '# Guide\nDescription\n## Notes\n1. First\n\n2. Second\n\n| Name |\n| --- |\n| Andy |\n\n### Reminder\n**Keep** this note.',
  );
  assert.equal(guide.description, 'Description');
  assert.deepEqual(
    guide.sections[0].blocks.map((block) => block.type),
    ['ordered-list', 'table', 'subheading', 'text'],
  );
  assert.deepEqual(guide.sections[0].blocks[1].rows, [['Andy']]);
  assert.deepEqual(guide.sections[0].blocks[0].items, ['First', 'Second']);
});

test('rollback reads new checkmarks and changes made there survive a return to v2', async () => {
  const baseline = JSON.parse(
    await readFile(new URL('../data/legacy-walkthrough-progress.json', import.meta.url), 'utf8'),
  );
  for (const [slug, guide] of [
    ['skyrim', skyrim],
    ['fm24-chelsea-1998', football],
  ]) {
    const ids = baseline[slug];
    const later = stableInstructionId('Extra', 'Added after the positional version');
    const completed = new Set([ids.at(-1), ids[0], later]);
    const positions = legacyPositions(completed, ids);
    assert.deepEqual(positions, ['item-0', `item-${ids.length - 1}`]);
    const saved = JSON.stringify({ version: 2, completed: [...completed], mirrored: true });
    const read = (old) => decodeProgress(saved, old, guide.items, ids).completed;
    assert.deepEqual(new Set(read(JSON.stringify(positions))), completed);
    assert.deepEqual(new Set(read('["item-1"]')), new Set([ids[1], later]));
    assert.deepEqual(read('[]'), [later]);
    for (const old of [null, 'bad', '[null]', '["item-999"]'])
      assert.deepEqual(new Set(read(old)), completed);
  }
});
