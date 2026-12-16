import React from 'react';

import Link from 'next/link';
import { useRouter } from 'next/router';

import { sectionAnchor, stableInstructionId } from '../../lib/walkthrough';

interface Node {
  tagName?: string;
  value?: string;
  children?: Node[];
  properties?: Record<string, unknown>;
}
const sourceText = (node: Node): string =>
  node.value ?? node.children?.map(sourceText).join('') ?? '';
// Hash rendered source text, independent of DOM positions, layout and highlighting.
export function sourceBlocks() {
  return (tree: Node) => {
    const counts = new Map<string, number>();
    function visit(node: Node) {
      const tag = node.tagName;
      if (tag && ['p', 'li', 'pre', 'tr'].includes(tag)) {
        const key = stableInstructionId(tag, sourceText(node));
        const n = (counts.get(key) || 0) + 1;
        counts.set(key, n);
        node.properties = { ...node.properties, 'data-block': key + '-' + n };
      }
      node.children?.forEach(visit);
    }
    visit(tree);
  };
}
export function chapters(content: string) {
  const counts = new Map<string, number>();
  let fence = false;
  return content.split('\n').flatMap((line) => {
    if (/^\s*```/.test(line)) fence = !fence;
    const label = !fence && line.match(/^##\s+(.+?)\s*#*$/)?.[1];
    if (!label) return [];
    const base = sectionAnchor(label.replace(/[*`_]/g, ''));
    const i = (counts.get(base) || 0) + 1;
    counts.set(base, i);
    return [{ label, id: base + (i > 1 ? '-' + i : '') }];
  });
}
export function Article({
  content,
  ids,
  children,
}: React.PropsWithChildren<{ content: string; ids: Map<number, string> }>) {
  const path = useRouter().pathname;
  const project = path.startsWith('/projects/');
  const title = content.match(/^# (.+)$/m)?.[1];
  const id = ids.values().next().value;
  const list = chapters(content);
  const bug = id === 'designing-a-bug-process-that-closes-the-loop';
  const back = project ? '/projects' : path === '/about' ? '/' : '/blog';
  const label = project ? 'Projects' : back === '/' ? 'Home' : 'Writing';
  return (
    <>
      <Link href={back} className="back side">
        ← {label}
      </Link>
      <article className={bug ? 'bug' : ''}>
        <div className={'headline ' + (project ? 'projects' : 'writing')}>
          <h1 id={id} data-block={id} className="w98-document-title">
            {title}
          </h1>
          {project && <span className="robot side" aria-hidden="true" />}
        </div>
        {bug && (
          <div className="win">
            <p className="w98-document-date">Andy Cumine · 1 April 2026 · Engineering</p>
            <div className="w98-document-loop">
              <span>Report →</span>
              <span>Triage →</span>
              <span>Resolve →</span>
              <span>Reporter ↵</span>
            </div>
          </div>
        )}
        {list.length > 0 && (
          <details
            className="sheet-contents"
            onKeyDown={(event) => {
              if (event.key === 'Escape' && event.currentTarget.open) {
                event.currentTarget.open = false;
                event.currentTarget.querySelector('summary')?.focus({ preventScroll: true });
              }
            }}
          >
            <summary data-focus="sheet-contents">
              <span className="sheet-only">In this article</span>
              <span className="wave-only">Sections in this piece</span>
            </summary>
            <ol>
              {list.map((c) => (
                <li key={c.id}>
                  <a href={'#' + c.id}>{c.label}</a>
                </li>
              ))}
            </ol>
          </details>
        )}
        <div className={'reading' + (list.length ? '' : ' single')}>
          {list.length > 0 && (
            <nav className="rail toc side" aria-label="Contents">
              <details>
                <summary>Contents</summary>
                <ol>
                  {list.map((c) => (
                    <li key={c.id}>
                      <a href={'#' + c.id}>{c.label}</a>
                    </li>
                  ))}
                </ol>
              </details>
            </nav>
          )}
          <div className="prose w98-article-body">
            {children}
            <Link className="end back side" href={back}>
              ← Back to {label.toLowerCase()}
            </Link>
          </div>
        </div>
      </article>
    </>
  );
}
