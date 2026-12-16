export interface ChecklistBlock {
  type: 'checklist';
  id: string;
  legacyId: string;
  tag: string;
  text: string;
}

export type SectionBlock =
  | ChecklistBlock
  | { type: 'subheading' | 'text'; text: string }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'ordered-list'; items: string[] }
  | { type: 'bullet-list'; items: string[] };

export interface WalkthroughSection {
  id: string;
  title: string;
  blocks: SectionBlock[];
}

export interface WalkthroughData {
  title: string;
  description: string;
  sections: WalkthroughSection[];
  items: ChecklistBlock[];
}

// Identity follows the instruction, so inserting or moving unrelated steps cannot
// transfer completion to a different task. Identical repeated steps get suffixes.
export const stableInstructionId = (tag: string, text: string): string => {
  const source = `${tag}\u0000${text}`.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
  let hash = 14695981039346656037n;
  for (const character of source) {
    hash ^= BigInt(character.codePointAt(0) ?? 0);
    hash = BigInt.asUintN(64, hash * 1099511628211n);
  }
  return `step-${hash.toString(16).padStart(16, '0')}`;
};

export const sectionAnchor = (title: string): string =>
  title
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '') || 'section';

export const parseWalkthrough = (content: string): WalkthroughData => {
  const data: WalkthroughData = { title: '', description: '', sections: [], items: [] };
  const duplicates = new Map<string, number>();
  const sectionDuplicates = new Map<string, number>();
  let current: WalkthroughSection | undefined;
  let table: string[] = [];
  let list: { type: 'ordered-list' | 'bullet-list'; items: string[] } | undefined;
  const parseRow = (line: string) =>
    line
      .replace(/^\||\|$/g, '')
      .split('|')
      .map((cell) => cell.trim());
  const flush = () => {
    if (table.length >= 2 && current)
      current.blocks.push({
        type: 'table',
        headers: parseRow(table[0] ?? ''),
        rows: table.slice(2).map(parseRow),
      });
    if (list && current) current.blocks.push(list);
    table = [];
    list = undefined;
  };
  for (const line of content.split(/\r?\n/)) {
    const text = line.trim();
    if (text.startsWith('# ')) {
      flush();
      data.title = text.slice(2);
      continue;
    }
    if (text.startsWith('## ')) {
      flush();
      const title = text.slice(3);
      const anchor = sectionAnchor(title);
      const occurrence = (sectionDuplicates.get(anchor) ?? 0) + 1;
      sectionDuplicates.set(anchor, occurrence);
      current = {
        id: `guide-${anchor}${occurrence > 1 ? `-${occurrence}` : ''}`,
        title,
        blocks: [],
      };
      data.sections.push(current);
      continue;
    }
    if (!text) {
      if (table.length) flush();
      continue;
    }
    if (/^-{3,}$/.test(text)) {
      flush();
      continue;
    }
    if (!current) {
      data.description += `${data.description ? ' ' : ''}${text}`;
      continue;
    }
    if (text.startsWith('|')) {
      if (list) flush();
      table.push(text);
      continue;
    }
    if (table.length) flush();
    const checkbox = text.match(/^- \[[ xX]\]\s+(?:`([^`]+)`\s+)?(.+)$/);
    if (checkbox) {
      flush();
      const tag = checkbox[1] || 'Step';
      const instruction = checkbox[2] ?? '';
      const base = stableInstructionId(tag, instruction);
      const occurrence = (duplicates.get(base) ?? 0) + 1;
      duplicates.set(base, occurrence);
      const item: ChecklistBlock = {
        type: 'checklist',
        id: `${base}${occurrence > 1 ? `-${occurrence}` : ''}`,
        legacyId: `item-${data.items.length}`,
        tag,
        text: instruction,
      };
      current.blocks.push(item);
      data.items.push(item);
      continue;
    }
    const numbered = text.match(/^\d+\.\s+(.+)$/);
    const bullet = text.match(/^[-+*]\s+(.+)$/);
    if (numbered || bullet) {
      const type = numbered ? 'ordered-list' : 'bullet-list';
      if (list?.type !== type) flush();
      list ??= { type, items: [] };
      list.items.push(numbered?.[1] ?? bullet?.[1] ?? '');
      continue;
    }
    flush();
    current.blocks.push(
      text.startsWith('### ')
        ? { type: 'subheading', text: text.slice(4) }
        : { type: 'text', text },
    );
  }
  flush();
  return data;
};

const parseJSON = (value: string | null): unknown => {
  try {
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
};

// The last published build reads positional item-N keys. Keep a projection
// against the fixed release order so a rollback can read new checkmarks.
export const legacyPositions = (completed: ReadonlySet<string>, ids: readonly string[]) =>
  ids.flatMap((id, i) => (completed.has(id) ? [`item-${i}`] : []));

export const decodeProgress = (
  current: string | null,
  legacy: string | null,
  items: ChecklistBlock[],
  legacyIds: readonly string[] = items.map((item) => item.id),
): { completed: string[]; migrated: boolean } => {
  const parsed = parseJSON(current);
  if (
    parsed &&
    typeof parsed === 'object' &&
    'version' in parsed &&
    parsed.version === 2 &&
    'completed' in parsed &&
    Array.isArray(parsed.completed)
  ) {
    const completed = new Set(
      parsed.completed.filter(
        (id): id is string => typeof id === 'string' && /^step-[a-f\d]{16}(?:-\d+)?$/.test(id),
      ),
    );
    // Only reconcile edits made by the old build after a successful mirror.
    // A pre-existing v2 save (including an empty reset) always wins otherwise.
    if ('mirrored' in parsed && parsed.mirrored === true) {
      const old = parseJSON(legacy);
      if (
        Array.isArray(old) &&
        old.every(
          (item) =>
            typeof item === 'string' && /^item-\d+$/.test(item) && legacyIds[Number(item.slice(5))],
        )
      ) {
        const positions = new Set(old);
        legacyIds.forEach((id, index) => {
          if (positions.has(`item-${index}`)) completed.add(id);
          else completed.delete(id);
        });
      }
    }
    return { completed: [...completed], migrated: false };
  }
  const old = parseJSON(legacy);
  if (!Array.isArray(old)) return { completed: [], migrated: false };
  const oldToNew = new Map(legacyIds.map((id, index) => [`item-${index}`, id]));
  const known = new Set(items.map((item) => item.id));
  const completed = old.flatMap((id: unknown) => {
    if (typeof id !== 'string') return [];
    const replacement = oldToNew.get(id);
    return replacement ? [replacement] : known.has(id) ? [id] : [];
  });
  return { completed: [...new Set(completed)], migrated: true };
};
