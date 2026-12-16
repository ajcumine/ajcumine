import React, { useLayoutEffect, useRef } from 'react';

import Link from 'next/link';

import { writingEntries, projectEntries, type SiteEntry } from '../../data/site';
import { synth } from '../pair/registry';
import { useVisit } from '../pair/visit';

import { mountInstrument } from './instrument';

function Collection({ title, items }: { title: string; items: SiteEntry[] }) {
  return (
    <section>
      <h2>{title}</h2>
      <ul>
        {items.map(({ href, title, description }, i) => (
          <li key={href}>
            <Link href={href} scroll={false} data-focus={'track-' + href}>
              {title} <span aria-hidden="true">↗</span>
            </Link>
            {i === 0 && <p>{description}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Station({ home, show }: { home: boolean; show: () => void }) {
  const picker = (
    <button
      type="button"
      data-focus="themes"
      className="wave-themes"
      aria-haspopup="dialog"
      onClick={(e) => {
        e.currentTarget.focus({ preventScroll: true });
        window.dispatchEvent(new Event('strings:leave'));
        show();
      }}
    >
      Themes
    </button>
  );
  return home ? (
    <header className="wave-only wave-bar">
      {picker}
      <Link className="wave-posts" href="/blog" data-focus="wave-posts" scroll={false}>
        All posts
      </Link>
      <span>Andy Cumine</span>
      <button id="sound" type="button" aria-pressed="false">
        Sound off ♫
      </button>
    </header>
  ) : (
    <header className="wave-only wave-reading">
      <Link href="/" scroll={false}>
        ← Return to the strings
      </Link>
      <span>Synthwave</span>
      {picker}
    </header>
  );
}

export function Strings() {
  const { world } = useVisit();
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (world === synth) return mountInstrument(stage.current!);
  }, [world]);
  return (
    <div className="wave-only wave-home" ref={stage}>
      <div role="heading" aria-level={1} className="visually-hidden">
        Andy Cumine · Synthwave
      </div>
      <div className="windscreen">
        <canvas
          id="windshield"
          tabIndex={0}
          role="button"
          aria-label="Play the road instrument"
          aria-describedby="road-help"
        />
      </div>
      <p className="visually-hidden" id="road-help">
        Play the thirteen strings by touch or pointer. Each reveals its note name. With the
        instrument focused, use A, W, S, E, D, F, T, G, Y, H, U, J and K in ascending pitch order.
        Play several keys together, or use the left and right arrows and press Enter or Space.
        Brackets change the octave.
      </p>
      <section className="rack" id="rack" aria-label="Road instrument" hidden>
        <div className="player">
          <div className="player-head">
            <output id="phrase" aria-live="off" />
            <button type="button" id="toggle" aria-expanded="true" aria-controls="controller">
              Hide player
            </button>
          </div>
          <p role="status" hidden className="wave-storage">
            Storage unavailable. Reloading will lose this phrase.
          </p>
          <div id="controller">
            <div className="panel">
              <div className="console">
                <div className="keys" id="piano" role="group" aria-label="Chromatic keyboard" />
                <div className="transport">
                  <label htmlFor="register">
                    Octave
                    <select id="register" defaultValue="4">
                      {[2, 3, 4, 5, 6].map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  </label>
                  <button type="button" id="replay" aria-pressed="false" disabled>
                    Replay
                  </button>
                  <button type="button" id="clear" disabled>
                    Clear
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <nav className="pieces" aria-label="Read a piece">
        <Collection title="Writing" items={writingEntries} />
        <Collection title="Personal projects" items={projectEntries} />
      </nav>
      <nav className="wave-links" aria-label="More from Andy">
        <Link href="/blog">All writing</Link>
        <Link href="/projects">All projects</Link>
        <Link href="/walkthroughs">Walkthroughs</Link>
        <Link href="/about">About</Link>
        <Link href="/colophon">Colophon</Link>
      </nav>
      <p className="visually-hidden" id="announcement" role="status" />
    </div>
  );
}

export function FieldNotes({ path, children }: React.PropsWithChildren<{ path: string }>) {
  if (path === '/') return <>{children}</>;
  const project = path.startsWith('/projects/'),
    writing = path.startsWith('/blog/');
  return (
    <div className="wave-wrap wave-page">
      <aside className="wave-only" aria-hidden="true">
        <div className="still" />
        <p>
          {project
            ? 'Project notes'
            : path.startsWith('/walkthroughs/')
              ? 'Walkthrough'
              : path === '/404'
                ? 'Lost signal'
                : 'Field notes'}
        </p>
      </aside>
      <div className="wave-wrap wave-paper">
        {(writing || project) && (
          <p className="wave-only by">
            {project ? 'Personal project' : 'Writing'} &nbsp; / &nbsp; Andy Cumine
          </p>
        )}
        {children}
        <footer className="wave-only">
          <Link href="/" scroll={false}>
            ← Return to the strings
          </Link>
          {path.startsWith('/walkthroughs/') ? (
            <Link href="/walkthroughs">All walkthroughs ↗</Link>
          ) : (
            <Link href="/blog">All posts ↗</Link>
          )}
        </footer>
      </div>
    </div>
  );
}
