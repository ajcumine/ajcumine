import React from 'react';

import Link from 'next/link';

import { projectEntries, writingEntries } from '../../data/site';

import { Mark } from './Chooser';
import { choices } from './registry';

export type Show = (reading?: boolean) => void;
export function Mast({ home, show }: { home: boolean; show: Show }) {
  return (
    <header className="side masthead">
      <div className="wrap mast">
        <Link href="/" className="brand">
          <span className="symbol" aria-hidden="true" />
          Andy Cumine
        </Link>
        <nav aria-label="Main">
          {!home && (
            <>
              <Link href="/blog">Writing</Link>
              <Link href="/projects">Projects</Link>
            </>
          )}
          <Link href="/about">About</Link>
        </nav>
        <button
          className="text-button enhance"
          data-focus="themes"
          aria-haspopup="dialog"
          onClick={() => show()}
        >
          Themes
        </button>
        <button
          className="text-button enhance"
          data-focus="reading"
          aria-haspopup="dialog"
          onClick={() => show(true)}
        >
          Reading options
        </button>
      </div>
    </header>
  );
}
export function Covers({ show }: { show: Show }) {
  const invitation = (
    <button
      aria-haspopup="dialog"
      data-focus="invite"
      className="invite enhance compact"
      onClick={(event) => {
        // WebKit doesn't focus a tapped button before showModal saves the opener.
        event.currentTarget.focus({ preventScroll: true });
        show();
      }}
    >
      <span>Explore 7 themes</span>
      <span className="marks">
        {choices.map(([id]) => (
          <Mark key={id} slug={id} />
        ))}
      </span>
      <span aria-hidden="true">→</span>
    </button>
  );
  return (
    <div className="side wrap">
      <div className="welcome">
        <h1>Hi, I’m Andy.</h1>
        <p>
          I manage a software team at Second Nature.
          <br /> Here’s what I write and what I make.
        </p>
        {invitation}
      </div>
      <div className="covers">
        {[writingEntries[0]!, projectEntries[0]!].map((entry, i) => (
          <section key={entry.href} className={'cover ' + (i ? 'projects' : 'writing')}>
            <h2>
              <Link href={i ? '/projects' : '/blog'}>
                {i ? 'Projects' : 'Writing'}{' '}
                <span className="arr" aria-hidden="true">
                  →
                </span>
              </Link>
            </h2>
            <p>{i ? 'Things I build in my own time.' : 'How I work with software teams.'}</p>
            <span className={'art ' + (i ? 'robot' : 'pen')} aria-hidden="true" />
            <div className="pick">
              <span>Featured {i ? 'project' : 'article'}</span>
              <Link href={entry.href}>{entry.title}</Link>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
export function Footer() {
  return (
    <footer className="wrap side">
      <Link href="/">Andy Cumine home</Link>
      <a href="#main-content">Back to top</a>
      <nav aria-label="More">
        <Link href="/walkthroughs">Walkthroughs</Link>
        <Link href="/work">Work &amp; ideas</Link>
        <Link href="/life">Life &amp; side quests</Link>
      </nav>
    </footer>
  );
}
