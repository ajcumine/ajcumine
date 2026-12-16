import React, { useContext, useLayoutEffect, useState } from 'react';

import Link from 'next/link';

import {
  getEntryForPath,
  projectEntries,
  walkthroughEntries,
  writingEntries,
} from '../../data/site';
import { Source } from '../pair/PairApp';
import { simple, swap } from '../pair/registry';
import type { Show } from '../pair/Side';
import { switchTo, useVisit } from '../pair/visit';

import { hasMark, pieces, Press, type Piece } from './Station';

const date = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const longDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function SheetBar({ path, show }: { path: string; show: Show }) {
  const stamp = pieces.some((piece) => piece.path === path);
  return (
    <header className="sheet-only sheet-bar" data-stamp={stamp || undefined}>
      {path === '/' ? (
        <p className="byline">
          <i aria-hidden="true" /> Andy Cumine’s personal homepage
        </p>
      ) : (
        <Link className="small-brand" href="/" data-focus="sheet-home">
          ← <span>The swap sheet</span>
          <b>Sheet</b>
        </Link>
      )}
      <nav aria-label="Site">
        <Link className="sheet-all" href="/blog" data-focus="sheet-all">
          All posts
        </Link>
        <button className="sheet-simple" onClick={() => switchTo(simple)}>
          Simple view
        </button>
        <button
          className="sheet-themes"
          data-focus="themes"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            show();
          }}
        >
          Themes
        </button>
        {stamp && (
          <button className="mobile-slip" data-focus="slip" aria-haspopup="dialog">
            Visitor slip
          </button>
        )}
      </nav>
    </header>
  );
}

function Art({ piece }: { piece: Piece }) {
  return <span aria-hidden="true" className={'keepsake art-' + piece.id} />;
}

function Catalogue({ work = false }: { work?: boolean }) {
  const entries = work ? writingEntries : [...projectEntries, ...walkthroughEntries];
  return (
    <section className={work ? 'sheet-posts' : 'sheet-personal'}>
      <h2>
        <Link href={work ? '/blog' : '/life'} data-focus={work ? 'post-index' : 'personal-index'}>
          {work ? 'All ' + entries.length + ' posts' : 'Projects & guides'}{' '}
          <span aria-hidden="true">→</span>
        </Link>
      </h2>
      <ul>
        {entries.map((entry) => (
          <li key={entry.href}>
            <Link href={entry.href} data-focus={'index-' + entry.href}>
              <strong>{entry.title}</strong>
              {entry.writtenDate ? (
                <time dateTime={entry.writtenDate}>{date.format(new Date(entry.writtenDate))}</time>
              ) : (
                <small>{entry.kind === 'project' ? 'Project' : 'Walkthrough'}</small>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SheetHome() {
  const { world } = useVisit();
  const [marks, setMarks] = useState<string[]>([]);
  useLayoutEffect(() => {
    if (world !== swap) return;
    const update = () => setMarks(pieces.filter((p) => hasMark(p.id)).map((p) => p.id));
    update();
    window.addEventListener('pageshow', update);
    return () => window.removeEventListener('pageshow', update);
  }, [world]);
  return (
    <div className="sheet-only sheet-home">
      <header className="home-head">
        <p className="byline phone-byline">
          <i aria-hidden="true" /> Andy Cumine’s personal homepage
        </p>
        <div className="wordmark" role="heading" aria-level={1} aria-label="The Swap Sheet">
          <span className="word-the">The</span> <b>SWAP</b> <em>sheet</em>
        </div>
        <p className="welcome">
          Come in for a read. I’ve made two little stamps if you’d like one to take home.
        </p>
      </header>
      <div className="entries">
        {pieces.map((piece, i) => (
          <Link
            key={piece.id}
            className={'entry ' + piece.id}
            href={piece.path}
            data-focus={'feature-' + piece.id}
          >
            <div className="display">
              <Art piece={piece} />
            </div>
            <div className="entry-copy">
              <small>{i ? 'Personal project' : 'Writing'}</small>
              <h2>{getEntryForPath(piece.path)!.title}</h2>
              <p>{piece.caption}</p>
              <strong>Visit the {i ? 'project' : 'article'} →</strong>
            </div>
          </Link>
        ))}
      </div>
      <section className="album" aria-labelledby="album-title">
        <div>
          <h2 id="album-title">Your visitor slip</h2>
          <p className="album-note">
            {
              [
                'Impressions from this visit appear here.',
                'One impression on your slip.',
                'Both impressions, side by side.',
              ][marks.length]
            }
          </p>
        </div>
        <div className="album-marks">
          {pieces.map((piece) => {
            const inked = marks.includes(piece.id);
            return (
              <Link
                key={piece.id}
                className={'pocket' + (inked ? ' inked' : '')}
                data-focus={'pocket-' + piece.id}
                href={piece.path}
                aria-label={piece.short + (inked ? ', stamped' : ', no impression yet')}
              >
                <span className="pocket-print">
                  <Art piece={piece} />
                </span>
                <span className="pocket-name">{piece.short}</span>
              </Link>
            );
          })}
        </div>
      </section>
      <div className="sheet-index">
        <Catalogue work />
        <Catalogue />
      </div>
      <footer className="postscript">
        <Link href="/about">About Andy</Link>
        <Link href="/walkthroughs">Walkthroughs</Link>
        <Link href="/colophon">Colophon</Link>
      </footer>
    </div>
  );
}

export function SheetReader({
  path,
  paused,
  children,
}: React.PropsWithChildren<{ path: string; paused: boolean }>) {
  const { world, id } = useVisit();
  const entry = getEntryForPath(path);
  const source = useContext(Source);
  const piece = pieces.find((p) => p.path === path);
  const work = path.startsWith('/blog/');
  const other = work ? pieces[1] : pieces[0];
  return (
    <div className="sheet-wrap sheet-reader" data-stamp={piece?.id}>
      <div
        className="sheet-wrap sheet-paper"
        data-dated={
          (work && !!entry?.writtenDate && /^# [^\n]+\n+Written:/i.test(source.trim())) || undefined
        }
      >
        {(work || path.startsWith('/projects/')) && (
          <p className="sheet-only kicker">
            {work ? 'Writing' : 'Personal project'} · Andy Cumine
            {entry?.writtenDate && ' · ' + longDate.format(new Date(entry.writtenDate))}
          </p>
        )}
        {children}
        <nav className="sheet-only postscript" aria-label="Continue exploring">
          <Link href="/">← Back to the sheet</Link>
          {path.startsWith('/walkthroughs/') ? (
            <Link href="/walkthroughs">All walkthroughs →</Link>
          ) : (
            <Link href={other.path}>
              {work ? 'Visit PokElm' : 'Read the bug-process article'} →
            </Link>
          )}
        </nav>
      </div>
      {piece && world === swap && <Press key={piece.id + id} piece={piece} paused={paused} />}
    </div>
  );
}
