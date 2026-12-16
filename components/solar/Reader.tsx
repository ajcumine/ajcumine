import React, { useLayoutEffect, useRef, useState } from 'react';

import Link from 'next/link';

import { solar } from '../pair/registry';
import { useVisit } from '../pair/visit';

import { readPrint } from './pen';
import { documentFile } from './Workspace';

export function Reader({ path, children }: React.PropsWithChildren<{ path: string }>) {
  const { world } = useVisit();
  const select = useRef<HTMLSelectElement>(null);
  const [sections, setSections] = useState<{ id: string; label: string }[]>([]);
  const [print, setPrint] = useState('');
  const file = documentFile(path);
  const bug = path === '/blog/designing-a-bug-process';
  const drawing = bug ? 'bug' : path === '/projects/pokelm' ? 'elm' : '';
  const [last, setLast] = useState(path);
  if (last !== path) {
    setLast(path);
    setSections([]);
    setPrint('');
  }
  useLayoutEffect(() => {
    if (world !== solar || path === '/') return;
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>('.solar-document .prose h2[id]'),
    );
    // The outline uses the rendered Markdown IDs, including the embedded project notes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSections(targets.map((el) => ({ id: el.id, label: el.textContent || el.id })));
    setPrint(drawing ? readPrint(drawing) || '' : '');
    const sync = () => {
      const el = select.current;
      if (!el) return;
      const line = el.closest('nav')!.getBoundingClientRect().bottom + 36;
      let active = 'solar-opening';
      for (const heading of targets) {
        if (heading.getBoundingClientRect().top > line) break;
        active = heading.id;
      }
      const anchor = targets.find((h) => '#' + h.id === location.hash);
      if (
        anchor &&
        scrollY + innerHeight >= document.documentElement.scrollHeight - 2 &&
        anchor.getBoundingClientRect().top < innerHeight
      )
        active = anchor.id;
      el.value = active;
    };
    const frame = requestAnimationFrame(sync);
    window.addEventListener('scroll', sync, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', sync);
    };
  }, [world, path, drawing]);
  if (path === '/') return <>{children}</>;
  return (
    <div className="solar-wrap editor-pane">
      <nav className="solar-only readingnav" aria-label="Editor tabs and outline">
        <div className="reader-tabs">
          <Link href="/" className="back-to-plot" aria-label="Return to my drawing">
            ‹ My drawing
          </Link>
          <span className="active-tab">
            <span className="file-icon md" aria-hidden="true">
              ↓
            </span>
            <span>{file.name}</span>
          </span>
        </div>
        <div className="reader-path">
          <span>
            {file.folder} <i>›</i>{' '}
            {file.folder === 'guides' ? 'Interactive guide' : 'Markdown preview'}
          </span>
          {sections.length > 0 && (
            <>
              <label htmlFor="chapters">Outline</label>
              <select
                ref={select}
                id="chapters"
                data-focus="solar-outline"
                onChange={(e) => {
                  const target = e.currentTarget.value;
                  document
                    .querySelector<HTMLAnchorElement>(
                      '.readingnav a[href="#' + CSS.escape(target) + '"]',
                    )
                    ?.click();
                }}
              >
                <option value="solar-opening">Opening</option>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <div hidden>
                <a href="#solar-opening">Opening</a>
                {sections.map((s) => (
                  <a key={s.id} href={'#' + s.id}>
                    {s.label}
                  </a>
                ))}
              </div>
            </>
          )}
        </div>
      </nav>
      <div className="solar-wrap solar-document">
        <div tabIndex={-1} className="solar-only doc-head" id="solar-opening">
          {path.startsWith('/blog/') || path.startsWith('/projects/') ? (
            <span className="kind">
              {file.folder === 'projects' ? 'Personal project' : 'Writing'} / Andy Cumine
            </span>
          ) : null}
        </div>
        {children}
        <footer className="solar-only closing">
          <Link className="plate" href="/">
            {drawing && world === solar && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={print || '/pair/solar/plot-' + (bug ? 'bug-process' : 'pokelm') + '.png'}
                alt={'Plot from ' + (bug ? 'return.pen' : 'index.pen')}
                width="62"
                height="36"
              />
            )}
            <span>My drawing ↗</span>
          </Link>
          {bug ? (
            <Link href="/projects/pokelm">Read PokElm ↗</Link>
          ) : drawing ? (
            <Link href="/blog/designing-a-bug-process">Read the bug-process article ↗</Link>
          ) : file.folder === 'guides' ? (
            <Link href="/walkthroughs">All walkthroughs ↗</Link>
          ) : (
            <Link href="/blog">All posts ↗</Link>
          )}
        </footer>
      </div>
    </div>
  );
}
