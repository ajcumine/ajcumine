import React, { useContext, useLayoutEffect, useRef } from 'react';

import Link from 'next/link';

import { projectEntries, walkthroughEntries, writingEntries } from '../../data/site';
import { chapters } from '../pair/Article';
import { Source } from '../pair/PairApp';
import { cyberpunk, simple } from '../pair/registry';
import type { Show } from '../pair/Side';
import { switchTo, useVisit } from '../pair/visit';

import { featured, personal } from './cut';

const dates = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const projectIntro = 'A Pokédex written in Elm, built to learn the language.';
const bug = writingEntries.find((e) => e.href === featured)!;
const elm = projectEntries.find((e) => e.href === personal)!;

export function SignalHeader({ show }: { show: Show }) {
  return (
    <header className="signal-only signal-bar chrome">
      <Link className="signal-brand" href="/">
        ← HOME <span>ANDY CUMINE</span>
      </Link>
      <nav aria-label="Navigation">
        <Link href="/blog">
          All posts <span>↗</span>
        </Link>
        <button className="signal-simple" onClick={() => switchTo(simple)}>
          Simple view
        </button>
        <button aria-haspopup="dialog" data-focus="themes" onClick={() => show()}>
          Themes <span>↗</span>
        </button>
      </nav>
    </header>
  );
}

function Identity({ work }: { work: boolean }) {
  const words = bug.title.split(' ');
  const lines = work
    ? [words.slice(0, 4), words.slice(4, 6), words.slice(6)].map((s) => s.join(' '))
    : [elm.title];
  return (
    <div className={work ? 'identity identity-article' : 'identity identity-personal'}>
      <p className="identity-eyebrow">{work ? 'Engineering / 01' : 'Personal project / 02'}</p>
      <h2 className="identity-title" aria-label={work ? bug.title : elm.title}>
        {lines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </h2>
      <p className="identity-meta">
        {work ? (
          <>
            One place to report.
            <br />A loop back to the reporter.
          </>
        ) : (
          projectIntro
        )}
      </p>
      {work ? (
        <div className="signal-mark" aria-label="Report, triage, resolve, reporter">
          {['Report', 'Triage', 'Resolve', 'Reporter'].map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      ) : (
        <div className="elm-mark" aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <path d="M3 3h44L3 47zM53 3h44L75 25zM3 53l22 22L3 97zM29 29l42 42H29zM53 53l44 44H53zM31 77h38L50 96zM77 29l20-20v78z" />
          </svg>
        </div>
      )}
    </div>
  );
}

function Catalogue({ work }: { work: boolean }) {
  const entries = work ? writingEntries : [...projectEntries, ...walkthroughEntries];
  return (
    <section className={work ? 'channel posts' : 'channel projects'}>
      <h2>
        <Link href={work ? '/blog' : '/life'}>
          {work ? 'All ' + entries.length + ' posts' : 'Projects & guides'}{' '}
          <span aria-hidden="true">↗</span>
        </Link>
      </h2>
      <ul>
        {entries.map(({ href, title, writtenDate, kind }) => (
          <li key={href}>
            <Link href={href} data-focus={'channel-' + href}>
              <strong>{title}</strong>
              {writtenDate ? (
                <time dateTime={writtenDate}>{dates.format(new Date(writtenDate))}</time>
              ) : (
                <small>{kind === 'project' ? 'Project' : 'Walkthrough'}</small>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SignalHome() {
  const stage = useRef<HTMLDivElement>(null);
  const { world } = useVisit();
  useLayoutEffect(() => {
    if (world !== cyberpunk || !stage.current) return;
    const hero = stage.current;
    const summary = hero.querySelector<HTMLElement>('.work-destination .destination-description')!;
    const button = hero.querySelector<HTMLElement>('.shot-work')!;
    const align = () => {
      button.style.top = '';
      if (innerWidth <= 600) return;
      const range = document.createRange();
      range.selectNodeContents(summary);
      const extra = range.getBoundingClientRect().bottom + 12 - button.getBoundingClientRect().top;
      if (extra > 0) button.style.top = parseFloat(getComputedStyle(button).top) + extra + 'px';
    };
    const observer = new ResizeObserver(align);
    observer.observe(hero);
    observer.observe(summary);
    observer.observe(button);
    align();
    return () => observer.disconnect();
  }, [world]);
  return (
    <div className="signal-only signal-home">
      <div className="home-stage" ref={stage}>
        <div className="environment" aria-hidden="true">
          <div className="city-image" />
          <div className="city-grade" />
          <div className="city-grain" />
        </div>
        <div className="owner">
          <p className="owner-kicker">A personal collection</p>
          <div className="signal-name" role="heading" aria-level={1} aria-label="Andy Cumine">
            <span>ANDY</span>
            <span>CUMINE</span>
          </div>
          <p className="owner-description">
            Software. Teams.
            <br />
            Every side quest.
          </p>
        </div>
        <div className="street-address" aria-hidden="true">
          WORK / LIFE
          <br />
          ONE COLLECTION
        </div>
        <article className="destination work-destination">
          <div className="destination-index">
            <span>01</span>
            <p>Work &amp; ideas</p>
          </div>
          <div className="identity-home">
            <Identity work />
          </div>
          <p className="destination-description">
            Writing about software, delivery, and the people doing the work.
          </p>
        </article>
        <article className="destination personal-destination">
          <div className="destination-index">
            <span>02</span>
            <p>Life &amp; side quests</p>
          </div>
          <div className="identity-home">
            <Identity work={false} />
          </div>
          <p className="destination-description">
            Games, walkthroughs, and projects
            <br />
            made for the fun of learning.
          </p>
        </article>
        <div className="street-foot">
          <span>
            Engineering manager.
            <br />
            Follows every side quest.
          </span>
          <span>Skyrim / FM24 / Elm</span>
        </div>
        <nav className="shot-nav" aria-label="Choose a story">
          <Link className="shot-work" href={featured} data-focus="shot-work">
            <span>01 / Work</span>
            <strong>Read the article ↗</strong>
          </Link>
          <Link className="shot-personal" href={personal} data-focus="shot-personal">
            <span>02 / Personal</span>
            <strong>Explore PokElm ↗</strong>
          </Link>
        </nav>
      </div>
      <div className="channels">
        <Catalogue work />
        <Catalogue work={false} />
        <footer>
          <Link href="/about">About Andy ↗</Link>
          <Link href="/walkthroughs">Walkthroughs ↗</Link>
          <Link href="/colophon">Colophon ↗</Link>
        </footer>
      </div>
    </div>
  );
}

function ChapterMenu({ children }: React.PropsWithChildren) {
  const menu = useRef<HTMLDetailsElement>(null);
  useLayoutEffect(() => {
    const panel = menu.current!;
    const outside = (e: Event) => {
      // WebKit can briefly focus the main landmark during a tap on an
      // anchor. The following click must still reach that chapter.
      if (e.type === 'focusin' && e.target === document.getElementById('main-content')) return;
      if (!panel.contains(e.target as Node)) panel.open = false;
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !panel.open) return;
      e.preventDefault();
      panel.open = false;
      panel.querySelector('summary')?.focus({ preventScroll: true });
    };
    const close = () => {
      panel.open = false;
    };
    document.addEventListener('keydown', escape);
    document.addEventListener('focusin', outside);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('popstate', close);
    return () => {
      document.removeEventListener('keydown', escape);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('popstate', close);
    };
  }, []);
  return (
    <details ref={menu} className="signal-chapters">
      <summary data-focus="signal-contents">Contents ↓</summary>
      <nav aria-label="Chapters">{children}</nav>
    </details>
  );
}

export function SignalReader({ path, children }: React.PropsWithChildren<{ path: string }>) {
  const source = useContext(Source);
  // Guides already own a live section selector and filtered section IDs.
  const links = path.startsWith('/blog/') ? chapters(source) : [];
  const work = !/^\/(projects|walkthroughs|life)/.test(path);
  const feature = path === featured || path === personal;
  const name = work ? 'Work & ideas / 01' : 'Life & side quests / 02';
  const index = links.map(({ label, id }, i) => (
    <a key={id} href={'#' + id}>
      {String(i + 1).padStart(2, '0')} / {label}
    </a>
  ));
  return (
    <div
      className="signal-wrap signal-page"
      data-bug={path === featured || undefined}
      data-feature={feature || undefined}
    >
      <div className="signal-only reader-atmosphere" aria-hidden="true" />
      <div className="signal-wrap signal-reading">
        <nav className="signal-only reading-toolbar" aria-label="Collection">
          <Link href="/">← Back to collection</Link>
          <span className="reading-address">
            {path === featured
              ? 'Work / 01 / Bug process'
              : path === personal
                ? 'Personal / 02 / PokElm'
                : name}
          </span>
          <Link href={work ? personal : featured} className="reading-other">
            {work ? 'PokElm ↗' : 'Bug process ↗'}
          </Link>
        </nav>
        <div className="signal-wrap reading-layout">
          <aside className="signal-only reading-aside">
            <span className="reading-kind">{name}</span>
            <p>Andy Cumine</p>
            {links.length > 0 && (
              <>
                <nav className="contents" aria-label="In this article">
                  {index}
                </nav>
                <ChapterMenu key={path}>{index}</ChapterMenu>
              </>
            )}
          </aside>
          <div className="signal-wrap paper-shell">
            <div className="signal-only paper-edge" aria-hidden="true" />
            <div className="signal-wrap paper">
              {feature && (
                <div className="signal-only reader-heading" aria-hidden="true">
                  <div className="reader-slot">
                    <Identity work={work} />
                  </div>
                  <p className="byline">{work ? 'Andy Cumine · 1 April 2026' : projectIntro}</p>
                </div>
              )}
              {children}
              <div className="signal-only article-footer">
                {path.startsWith('/walkthroughs/') ? (
                  <Link href="/walkthroughs">← All walkthroughs</Link>
                ) : (
                  <Link href="/">← Return to the collection</Link>
                )}
                <span>Andy Cumine</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
