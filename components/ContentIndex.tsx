import React from 'react';

import Link from 'next/link';

import { SiteEntry } from '../data/site';

interface ContentIndexProps {
  title: string;
  description: string;
  eyebrow: string;
  entries: SiteEntry[];
  collection: 'writing' | 'projects' | 'work' | 'life' | 'walkthroughs';
}

export const ContentIndex = ({
  title,
  description,
  eyebrow,
  entries,
  collection,
}: ContentIndexProps) => (
  <section className="exp-index" data-collection={collection}>
    <Link className="side back" href="/">
      ← Home
    </Link>
    <span className="exp-eyebrow" data-enter>
      {eyebrow}
    </span>
    <h1
      className={
        'exp-index-title w98-document-title strip ' +
        (collection === 'work' || collection === 'writing' ? 'writing' : 'projects')
      }
      data-enter
    >
      {title === 'Walkthroughs' ? (
        <>
          Walk
          <wbr />
          throughs
        </>
      ) : (
        title
      )}
      <span className="index-stop">.</span>
      {(collection === 'writing' || collection === 'projects') && (
        <span
          aria-hidden="true"
          className={'side art ' + (collection === 'writing' ? 'pen' : 'robot')}
        />
      )}
    </h1>
    <p className="exp-index-description" data-enter>
      {description}
    </p>
    <div className="exp-link-list">
      {entries.map((entry, index) => (
        <Link className="exp-content-link" href={entry.href} key={entry.href} data-reveal>
          <span className="exp-link-number" aria-hidden="true">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span className="exp-link-copy">
            <span className="exp-link-meta">
              {entry.kind}
              {entry.writtenDate
                ? ` / ${new Date(`${entry.writtenDate}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })}`
                : ''}
            </span>
            <strong className="exp-link-title">{entry.title}</strong>
            <span className="exp-link-description">{entry.description}</span>
          </span>
          <span className="side arr" aria-hidden="true">
            →
          </span>
          <span className="exp-link-arrow" aria-hidden="true">
            ↗
          </span>
        </Link>
      ))}
    </div>
  </section>
);
