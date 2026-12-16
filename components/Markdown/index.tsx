import React, { useMemo } from 'react';

import Link from 'next/link';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { sectionAnchor } from '../../lib/walkthrough';
import { OverflowRegion } from '../OverflowRegion';
import { Article, sourceBlocks } from '../pair/Article';

import { ElmBlock } from './ElmBlock';

const textOf = (children: React.ReactNode): string =>
  React.Children.toArray(children)
    .map((child) => {
      if (typeof child === 'string' || typeof child === 'number') return String(child);
      if (React.isValidElement<{ children?: React.ReactNode }>(child))
        return textOf(child.props.children);
      return '';
    })
    .join('');

export const Markdown = ({
  content,
  notes,
  embedded = false,
}: {
  content: string;
  notes?: string;
  embedded?: boolean;
}) => {
  const headingIds = useMemo(() => {
    const ids = new Map<number, string>();
    const counts = new Map<string, number>();
    let fenced = false;
    content.split('\n').forEach((line, index) => {
      if (/^\s*```/.test(line)) {
        fenced = !fenced;
        return;
      }
      const match = !fenced && line.match(/^#{1,6}\s+(.+?)\s*#*$/);
      if (!match) return;
      const base = sectionAnchor((match[1] ?? '').replace(/[*`_]/g, ''));
      const count = (counts.get(base) ?? 0) + 1;
      counts.set(base, count);
      ids.set(index + 1, `${base}${count > 1 ? `-${count}` : ''}`);
    });
    return ids;
  }, [content]);
  const components: Components = useMemo(() => {
    const heading = (level: 'h1' | 'h2' | 'h3' | 'h4') => {
      const Heading = ({
        children,
        node,
      }: {
        children?: React.ReactNode;
        node?: { position?: { start?: { line?: number } } };
      }) => {
        const text = textOf(children);
        const id =
          (embedded ? 'elm-' : '') +
          (headingIds.get(node?.position?.start?.line ?? -1) || sectionAnchor(text));
        return React.createElement(
          level,
          {
            id,
            tabIndex: -1,
            'data-block': id,
            ...(level === 'h1' ? { 'data-enter': true } : { 'data-reveal': true }),
          },
          children,
        );
      };
      return Heading;
    };
    return {
      h1: embedded ? heading('h2') : () => null,
      h2: heading('h2'),
      h3: heading('h3'),
      h4: heading('h4'),
      a: ({ children, href }) => {
        if (!href) return <span>{children}</span>;
        const target = href.replace(/^https?:\/\/(?:www\.)?ajcumine\.com(?=\/|$)/, '') || '/';
        return target.startsWith('/') && !target.startsWith('//') ? (
          <Link href={target}>
            {target === '/blog/learning-elm' && textOf(children) === 'here'
              ? 'Learning Elm'
              : children}
          </Link>
        ) : (
          <a href={target}>{children}</a>
        );
      },
      table: ({ children }) => (
        <OverflowRegion className="table-scroll" kind="table" label="Article table">
          <table>{children}</table>
        </OverflowRegion>
      ),
      pre: ({ children, ...props }) => (
        <OverflowRegion
          block={(props as Record<string, string>)['data-block']}
          kind="code"
          label="Code sample"
        >
          {children}
        </OverflowRegion>
      ),
      code: ({ children, className }) => {
        const raw = String(children);
        const language = /language-([\w-]+)/.exec(className || '')?.[1];
        if (!language && !raw.endsWith('\n') && !raw.includes('\n')) return <code>{children}</code>;
        const value = raw.replace(/\n$/, '');
        if (language === 'elm' && !embedded) return <ElmBlock source={value} />;
        return (
          <pre className={language === 'math' ? 'math-block' : undefined}>
            <code>{value}</code>
          </pre>
        );
      },
    };
  }, [headingIds, embedded]);
  const body = (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[sourceBlocks]}
      components={components}
    >
      {content}
    </ReactMarkdown>
  );
  if (embedded) return body;
  return (
    <Article content={content} ids={headingIds}>
      {body}
      {notes && (
        <section className="sheet-notes" aria-labelledby="elm-learning-elm">
          <Markdown content={notes} embedded />
        </section>
      )}
    </Article>
  );
};
