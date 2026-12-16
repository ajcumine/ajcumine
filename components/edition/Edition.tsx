import React, { useContext, useLayoutEffect, useState, useSyncExternalStore } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/router';

import { writingEntries } from '../../data/site';
import { chapters } from '../pair/Article';
import { WordPad } from '../pair/Desktop';
import { Source } from '../pair/PairApp';
import { bauhaus, simple } from '../pair/registry';
import type { Show } from '../pair/Side';
import { settings, switchTo, useVisit } from '../pair/visit';

import { feature, mountJourney } from './journey';

const piece = writingEntries.find((entry) => entry.href === feature)!;
const words = piece.title.split(' ');
// The original sheet has a curated four-stop index. Other pieces use the
// authored section IDs, with one number per link even for "Part 1: …".
const featuredChapters = [
  { id: 'principle-1-one-intake-one-format', label: 'One intake' },
  { id: 'principle-2-triage-should-deduplicate-not-just-collect', label: 'Deduplicate' },
  { id: 'principle-3-close-the-loop', label: 'Close the loop' },
  { id: 'automating-the-whole-thing', label: 'Automation' },
];
function contents(path: string, content: string, visible?: string) {
  const guide = path.startsWith('/walkthroughs/');
  const ids = visible === undefined ? undefined : new Set(visible.split(' '));
  const sections = path === feature ? featuredChapters : chapters(content);
  return sections.flatMap(({ id, label }, i) => {
    const anchor = guide ? 'guide-' + id : id;
    if (ids && !ids.has(anchor)) return [];
    return (
      <a key={anchor} href={'#' + anchor}>
        {String(i + 1).padStart(2, '0')} /{' '}
        {label.replace(/^Part (\d+):\s*/i, (prefix, n) => (Number(n) === i + 1 ? '' : prefix))}
      </a>
    );
  });
}

export function EditionHeader({ path, show }: { path: string; show: Show }) {
  const { settings: options } = useVisit();
  const content = useContext(Source);
  const links = React.useMemo(
    () => (path.startsWith('/blog/') ? contents(path, content) : []),
    [path, content],
  );
  const [systemOff, system] = useState(false);
  useLayoutEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => system(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  const reduced = systemOff || !options.motion;
  return (
    <>
      <button className="edition skip" onClick={() => switchTo(simple)}>
        Use simple view
      </button>
      <header className="edition site-header">
        <Link className="wordmark" href="/" scroll={false} aria-label="Andy Cumine, homepage">
          ac<span>/</span>
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/" scroll={false} aria-current={path === '/' ? 'page' : undefined}>
            Homepage
          </Link>
          <Link
            data-focus="edition-article"
            href={feature}
            scroll={false}
            aria-current={path === feature ? 'page' : undefined}
          >
            Bug process
          </Link>
          <Link
            href="/blog"
            className="posts-link"
            data-focus="edition-posts"
            aria-current={path === '/blog' ? 'page' : undefined}
          >
            <span>All </span>posts
          </Link>
          <button
            className="enhance"
            id="motion-toggle"
            disabled={systemOff}
            aria-pressed={reduced}
            onClick={() => settings({ motion: !options.motion })}
          >
            {reduced ? 'Motion reduced' : 'Reduce motion'}
          </button>
        </nav>
      </header>
      <div className="edition edition-controls enhance">
        <button onClick={() => switchTo(simple)}>Use simple view</button>
        <button
          aria-haspopup="dialog"
          data-focus="themes"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            show();
          }}
        >
          Themes <span aria-hidden="true">↗</span>
        </button>
      </div>
      <div
        id="receipt"
        className="edition receipt"
        hidden
        role="region"
        aria-label="Current article"
      />
      <details id="reading-chapters" className="edition reading-chapters">
        <summary>Chapters</summary>
        <nav aria-label="Article chapters">{links}</nav>
      </details>
    </>
  );
}

function Specimen() {
  return (
    <article id="specimen" className="edition-sheet" aria-label={piece.title}>
      <div className="specimen-rule" data-track="rule" aria-hidden="true" />
      <div className="specimen-meta">
        <span data-track="index">01 / ENGINEERING</span>
        <time data-track="date" dateTime={piece.writtenDate}>
          01 APRIL 2026
        </time>
      </div>
      <h2 id="specimen-title" tabIndex={-1}>
        {words.map((word, i) => (
          <React.Fragment key={i}>
            {i === 3 || i === 5 ? <br /> : i ? ' ' : null}
            <span className="word">{word}</span>
          </React.Fragment>
        ))}
      </h2>
      <p className="specimen-note" data-track="note">
        One place to report.
        <br />A loop back to the reporter.
      </p>
      <figure
        className="process-specimen"
        data-track="figure"
        aria-label="Report, triage, resolve, and notify the reporter, forming a feedback loop"
      >
        <div className="process-track">
          <span>Report</span>
          <span>Triage</span>
          <span>Resolve</span>
          <span>Reporter</span>
        </div>
        <div className="return-line">
          <span>↖</span>
          <span>close the loop</span>
          <span>↵</span>
        </div>
      </figure>
      <Link className="read-link" href={feature} scroll={false}>
        Read the article <span aria-hidden="true">↗</span>
      </Link>
    </article>
  );
}

const otherPosts = writingEntries.filter((entry) => entry.href !== feature);
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function MoreWriting() {
  if (!otherPosts.length) return null;
  return (
    <section className="more-writing" aria-labelledby="more-writing-title">
      <div className="writing-heading">
        <h2 id="more-writing-title">More writing</h2>
        <Link href="/blog">
          All {writingEntries.length} posts <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <ul>
        {otherPosts.map(({ href, title, writtenDate }) => (
          <li key={href}>
            <Link href={href} prefetch={false}>
              {writtenDate && (
                <time dateTime={writtenDate}>{dateFormat.format(new Date(writtenDate))}</time>
              )}
              <span>{title}</span>
              <span aria-hidden="true">↗</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Collection({ sheet }: { sheet: boolean }) {
  return (
    <section id="home" className="edition" aria-label="Andy Cumine's collection">
      <div className="edition-mast">
        <div role="heading" aria-level={1}>
          andy cumine<span> /</span>
        </div>
        <p>
          Software, teams, <br />
          and side quests.
        </p>
      </div>
      <div className="collection">
        <section className="work-room" aria-label="Professional writing">
          <Link href="/work" className="room-label">
            <span>Work &amp; ideas</span>
            <span>01</span>
          </Link>
          <div id="home-slot">{sheet && <Specimen />}</div>
        </section>
        <section className="life-room" aria-label="Personal interests">
          <Link href="/life" className="room-label">
            <span>Life &amp; side quests</span>
            <span>02</span>
          </Link>
          <article className="personal-specimen">
            <div className="specimen-rule" aria-hidden="true" />
            <div className="specimen-meta">
              <span>02 / PERSONAL</span>
              <span>GAMES &amp; MAKING</span>
            </div>
            <h2>
              <Link href="/walkthroughs/skyrim">
                Skyrim, <br />
                the long <br />
                way round.
              </Link>
            </h2>
            <p className="specimen-note">
              A completionist route.
              <br />
              Every detour has its place.
            </p>
            <figure
              className="quest-specimen"
              aria-label="The opening Skyrim route from Helgen, through Riverwood, to Whiterun"
            >
              <span>Helgen</span>
              <span>Riverwood</span>
              <span>Whiterun</span>
            </figure>
            <p className="personal-index">
              Also in the collection
              <br />
              <span>
                <Link href="/walkthroughs/fm24-chelsea-1998">FM24 Chelsea 1998/99</Link> ·{' '}
                <Link href="/projects/pokelm">PokElm</Link>
              </span>
            </p>
          </article>
        </section>
      </div>
      <div className="collection-end">
        <MoreWriting />
        <nav className="edition-directory" aria-label="Explore the collection">
          <Link href="/projects">All projects ↗</Link>
          <Link href="/walkthroughs">Walkthroughs ↗</Link>
          <Link href="/colophon">About this site ↗</Link>
        </nav>
        <footer className="home-foot">
          <p>
            Engineering manager.
            <br />
            Follows every side quest.
          </p>
          <p>
            A personal collection
            <br />
            by <Link href="/about">Andy Cumine</Link>
          </p>
        </footer>
      </div>
    </section>
  );
}
// Read the checklist's actual section IDs, including search and completion
// filters. The edition index must never link to a filtered-out step.
function subscribeGuide(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.getElementById('article-body')!, { childList: true, subtree: true });
  return () => observer.disconnect();
}
const guideIds = () =>
  Array.from(document.querySelectorAll('.guide-section'), (el) => el.id).join(' ');
const serverIds = (): string | undefined => undefined;
const idle = () => () => {};
function Index({ path }: { path: string }) {
  const content = useContext(Source);
  const guide = path.startsWith('/walkthroughs/');
  const visible = useSyncExternalStore(
    guide ? subscribeGuide : idle,
    guide ? guideIds : serverIds,
    serverIds,
  );
  const links = contents(path, content, visible);
  const label = path.startsWith('/blog/')
    ? 'In this article'
    : guide
      ? 'In this guide'
      : 'In this edition';
  const list = !links.length ? (
    guide ? (
      <span>No matching sections</span>
    ) : (
      <>
        <Link href="/work">01 / Work &amp; ideas</Link>
        <Link href="/life">02 / Life &amp; side quests</Link>
        <Link href="/about">03 / About Andy</Link>
      </>
    )
  ) : (
    links
  );
  return (
    <aside className="edition reader-index">
      <span className="index-name">{label}</span>
      <details className="mobile-contents">
        <summary>{label}</summary>
        <div className="chapter-list">{list}</div>
      </details>
      {list}
      <Link href="/" scroll={false} className="return-link">
        ← Back to homepage
      </Link>
    </aside>
  );
}

export function EditionPages({
  path,
  show,
  children,
}: React.PropsWithChildren<{ path: string; show: Show }>) {
  const { world } = useVisit();
  const router = useRouter();
  const [outgoing, keep] = useState<React.ReactNode>(null);
  // Keep the actual article mounted behind the returning sheet, including
  // during a reversal. Never fetch or reproduce its text on a fresh homepage.
  if (world === bauhaus && path === feature && children !== outgoing) keep(children);
  else if ((world !== bauhaus || (path !== feature && path !== '/')) && outgoing) keep(null);
  useLayoutEffect(() => mountJourney(router, () => keep(null)), [router.events]); // eslint-disable-line react-hooks/exhaustive-deps -- subscribe once for the lifetime of the app
  // On a cold feature link the server places the sheet in the reader.
  // Keep React's original owner stable when the journey moves that same node.
  const [initialArticle] = useState(path === feature);
  const home = path === '/';
  const docPath = home ? feature : path;
  return (
    <>
      <Collection sheet={!initialArticle} />
      <div
        id="reader"
        data-route={path}
        data-archive={docPath === '/blog' || undefined}
        data-story={
          docPath === feature
            ? 'feature'
            : docPath.startsWith('/projects') ||
                docPath.startsWith('/walkthroughs') ||
                docPath === '/life'
              ? 'personal'
              : 'work'
        }
      >
        {(!home || outgoing) && <Index path={docPath} />}
        <div className="reading-column">
          <div id="article-slot" className="edition">
            {initialArticle && <Specimen />}
          </div>
          <div id="article-body">
            {(!home || outgoing) && (
              <WordPad path={docPath} show={show}>
                {home ? outgoing : children}
              </WordPad>
            )}
          </div>
          <footer className="edition article-foot">
            {docPath.startsWith('/walkthroughs/') ? (
              <Link href="/walkthroughs">← All walkthroughs</Link>
            ) : (
              <span>End of {docPath.startsWith('/blog/') ? 'article' : 'page'} / Andy Cumine</span>
            )}
            <Link href="/" scroll={false}>
              ← Back to homepage
            </Link>
          </footer>
        </div>
      </div>
      <div id="travel-paper" hidden aria-hidden="true" />
    </>
  );
}
