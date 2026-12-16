import React, { useLayoutEffect, useRef, useState } from 'react';

import Link from 'next/link';

import {
  writingEntries,
  projectEntries,
  walkthroughEntries,
  getEntryForPath,
  type SiteEntry,
} from '../../data/site';
import { simple, solar } from '../pair/registry';
import { switchTo, useVisit } from '../pair/visit';

import { courtyard } from './courtyard';
import { readStore } from './pen';

const icons = {
  files: (
    <>
      <path d="M8 3H4v14h3m1-11h8l4 4v11H8z" />
      <path d="M16 6v5h4" />
    </>
  ),
  search: (
    <>
      <circle cx="10" cy="10" r="6.5" />
      <path d="m15 15 6 6" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <path d="M3 12h18" />
    </>
  ),
  branch: (
    <>
      <circle cx="6" cy="5" r="2" />
      <circle cx="18" cy="6" r="2" />
      <circle cx="6" cy="19" r="2" />
      <path d="M6 7v10m0-3c0-5 12 0 12-6" />
    </>
  ),
  fold: (
    <>
      <path d="M3 7h7l2 2h9v11H3z" fill="currentColor" stroke="none" />
      <path d="M3 7V5h7l2 2" />
    </>
  ),
  cat: (
    <>
      <path d="m4 12 1-7 5 3h4l5-3 1 7a8 7 0 0 1-16 0z" />
      <path d="M8 12h1m6 0h1m-5 3h2" />
    </>
  ),
};
function icon(key: keyof typeof icons) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[key]}
    </svg>
  );
}

interface FileEntry {
  name: string;
  folder: string;
  href: string;
  title: string;
  drawing?: string;
}
const drawings: FileEntry[] = ['return', 'index'].map((title, i) => ({
  drawing: i ? 'elm' : 'bug',
  folder: 'drawings',
  name: title + '.pen',
  title: title + '.pen',
  href: '/?file=' + (i ? 'elm' : 'bug'),
}));
export const fileName = (path: string) => (path.split('/').pop() || 'index') + '.md';
function files(folder: string, items: SiteEntry[]): FileEntry[] {
  return items.map(({ href, title }) => ({ href, title, folder, name: fileName(href) }));
}
const folders = [
  { name: 'writing', entries: files('writing', writingEntries) },
  { name: 'projects', entries: files('projects', projectEntries) },
  { name: 'drawings', entries: drawings },
  { name: 'guides', entries: files('guides', walkthroughEntries) },
  {
    name: 'site',
    entries: files(
      'site',
      ['/about', '/blog', '/projects', '/walkthroughs', '/colophon'].map(
        (href) => getEntryForPath(href)!,
      ),
    ),
  },
];
const entries = folders.flatMap((f) => f.entries);
export function documentFile(path: string): FileEntry {
  return (
    entries.find((e) => e.href === path) || {
      name: fileName(path),
      folder: 'site',
      title: getEntryForPath(path)?.title || fileName(path),
      href: path,
    }
  );
}
let collapsed = false;
const restored = new Map<string, { path: string; key: string; scroll: number; query: string }>();

export function Workspace({ path, show }: { path: string; show: () => void }) {
  const { world, id } = useVisit();
  const home = path === '/';
  const [file, select] = useState('bug');
  const [drawer, toggle] = useState(false);
  const [hidden, hide] = useState(false);
  const [query, search] = useState('');
  const [cursor, move] = useState('Ln 1, Col 1');
  const sidebar = useRef<HTMLElement>(null),
    dialog = useRef<HTMLDialogElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  const [wide, resize] = useState(true);
  const visible = wide ? !hidden : drawer;
  // The router publishes the history entry after it mounts the destination.
  const [previous, setPrevious] = useState('');
  if (id !== previous) {
    setPrevious(id);
    const saved = restored.get(id);
    if (world === solar && saved?.path === path) {
      const quick = saved.key.startsWith('quick:');
      if (quick) search(saved.query);
      toggle(!quick && !matchMedia('(min-width:761px)').matches);
    }
  }
  const activeDrawing = drawings[file === 'elm' ? 1 : 0]!;
  const current = home ? activeDrawing : documentFile(path);
  const open = home ? drawings : [activeDrawing, current];
  const matches = entries.filter((e) =>
    [e.title, e.name, e.folder].join(' ').toLowerCase().includes(query.toLowerCase().trim()),
  );

  function filesButton() {
    restored.delete(id);
    if (wide) {
      collapsed = !hidden;
      hide(collapsed);
    } else toggle(!drawer);
  }
  function find() {
    window.dispatchEvent(new Event('pen:checkpoint'));
    toggle(false);
    search('');
    dialog.current!.showModal();
    dialog.current!.querySelector('input')!.focus();
  }
  function dismiss() {
    restored.delete(id);
    toggle(false);
    trigger.current?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    if (world !== solar) return;
    const controller = new AbortController(),
      { signal } = controller,
      media = matchMedia('(min-width:761px)');
    const side = sidebar.current!,
      modal = dialog.current!;
    const size = () => {
      resize(media.matches);
      hide(collapsed);
      if (media.matches) toggle(false);
    };
    size();
    media.addEventListener('change', size, { signal });
    // Read the previous drawing on mount, before painting a Markdown tab.
    const onFile = () => select(readStore()?.file === 'elm' ? 'elm' : 'bug');
    onFile();
    courtyard(side, signal);
    window.addEventListener('workbench:active', (e) => select((e as CustomEvent).detail), {
      signal,
    });
    window.addEventListener(
      'workbench:cursor',
      (e) => {
        const { line, column } = (e as CustomEvent).detail;
        move('Ln ' + line + ', Col ' + column);
      },
      { signal },
    );
    document.addEventListener(
      'keydown',
      (e) => {
        if (
          (e.metaKey || e.ctrlKey) &&
          e.key.toLowerCase() === 'p' &&
          !document.querySelector('dialog[open]')
        ) {
          e.preventDefault();
          find();
        }
      },
      { signal },
    );
    return () => {
      controller.abort();
      modal.close();
    };
  }, [world]);

  useLayoutEffect(() => {
    if (world !== solar || !drawer) return;
    const main = document.querySelector<HTMLElement>('#main-content')!;
    main.inert = true;
    sidebar.current
      ?.querySelector<HTMLButtonElement>('.dismiss-files')
      ?.focus({ preventScroll: true });
    return () => {
      main.inert = false;
    };
  }, [drawer, world]);

  // A later trip from the same history entry supersedes its previous opener.
  useLayoutEffect(() => {
    if (world !== solar) return;
    const forget = (event: MouseEvent) => {
      if (event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      if (
        event.target instanceof Element &&
        event.target.closest('a[href],.solar-actions button,[data-quick],.search-close')
      )
        restored.delete(id);
    };
    document.addEventListener('click', forget, true);
    return () => document.removeEventListener('click', forget, true);
  }, [id, world]);

  // Back should reopen the exact list that led to the article, including a phone drawer.
  useLayoutEffect(() => {
    if (world !== solar) return;
    const info = restored.get(id);
    if (!info || info.path !== path) return;
    const remembered = info.key;
    if (remembered.startsWith('quick:')) {
      dialog.current!.showModal();
    }
    const f = requestAnimationFrame(() => {
      const node = document.querySelector<HTMLElement>(
        '[data-focus="' + CSS.escape(remembered) + '"]',
      );
      if (!node) return;
      const pane = node.closest<HTMLElement>('.tree-scroll,.search-results');
      if (pane) pane.scrollTop = info.scroll;
      node.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(f);
  }, [path, world, id]);

  function row(e: FileEntry, area = 'tree') {
    const key = area + ':' + e.href;
    const writing = e.folder === 'writing' && area === 'tree';
    return (
      <Link
        className="tree-file"
        scroll={false}
        href={e.href}
        title={e.title}
        key={key}
        data-focus={key}
        data-entry={e.name}
        aria-current={e.href === current.href ? 'page' : undefined}
        onClick={(ev) => {
          if (ev.ctrlKey || ev.shiftKey || ev.altKey || ev.metaKey) return;
          const pane = ev.currentTarget.closest<HTMLElement>('.tree-scroll,.search-results');
          if (!(home && e.drawing) && e.href !== path) {
            ev.currentTarget.focus({ preventScroll: true });
            restored.set(id, { key, path, scroll: pane?.scrollTop || 0, query });
          }
          if ((home && e.drawing) || e.href === path) {
            ev.preventDefault();
            dialog.current?.close();
            toggle(false);
            document.querySelector<HTMLElement>('#main-content')!.inert = false;
            if (e.drawing) {
              window.dispatchEvent(new CustomEvent('workbench:file', { detail: e.drawing }));
              document
                .querySelector<HTMLTextAreaElement>('#source')
                ?.focus({ preventScroll: true });
            } else
              document.querySelector<HTMLElement>('#main-content')?.focus({ preventScroll: true });
          }
        }}
      >
        <span className={'file-icon ' + (e.drawing ? 'pen' : 'md')} aria-hidden="true">
          {e.drawing ? 'λ' : '↓'}
        </span>
        <span className={writing ? 'post-name' : ''}>{writing ? e.title : e.name}</span>
        {area === 'quick' && <small>{e.drawing ? e.folder : e.title}</small>}
      </Link>
    );
  }
  return (
    <>
      <header className="solar-only windowbar solar-bar">
        <div className="lights" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <button
          className="mobile-files"
          ref={trigger}
          data-explorer=""
          aria-controls="file-explorer"
          aria-expanded={visible}
          onClick={filesButton}
        >
          {icon('files')}
          <span>Files</span>
        </button>
        <button
          data-quick=""
          data-focus="find"
          className="quickopen"
          title="Open a file"
          aria-label="Find a file"
          onClick={find}
        >
          {icon('search')}
          <span>ajcumine</span>
        </button>
        <nav className="solar-actions" aria-label="Site">
          <Link href="/blog" className="solar-posts" data-focus="solar-posts">
            All posts
          </Link>
          <button className="solar-simple" onClick={() => switchTo(simple)}>
            Simple view
          </button>
          <button
            className="switcher"
            data-focus="themes"
            data-worlds=""
            onClick={(e) => {
              e.currentTarget.focus({ preventScroll: true });
              toggle(false);
              show();
            }}
          >
            {icon('globe')}
            <span>Themes</span>
          </button>
        </nav>
      </header>
      <nav className="solar-only activity" aria-label="Workspace">
        <button
          data-explorer=""
          aria-label="Toggle Explorer"
          title="Explorer"
          onClick={filesButton}
          aria-controls="file-explorer"
          aria-expanded={visible}
        >
          {icon('files')}
        </button>
        <button data-quick="" aria-label="Find a file" title="Find a file" onClick={find}>
          {icon('search')}
        </button>
      </nav>
      <aside
        className="solar-only sidebar"
        ref={sidebar}
        id="file-explorer"
        data-closed={hidden || undefined}
        data-drawer={drawer || undefined}
        aria-label="File Explorer"
        onKeyDown={(e) => {
          if (!drawer) return;
          if (e.key === 'Escape') {
            e.preventDefault();
            dismiss();
          }
          if (e.key === 'Tab') {
            const nodes = Array.from(
              sidebar.current!.querySelectorAll<HTMLElement>('summary,a,button'),
            ).filter((el) => el.getClientRects().length);
            if (e.shiftKey && document.activeElement === nodes[0]) {
              e.preventDefault();
              nodes.at(-1)?.focus();
            }
            if (!e.shiftKey && document.activeElement === nodes.at(-1)) {
              e.preventDefault();
              nodes[0]?.focus();
            }
          }
        }}
      >
        <div className="side-title">
          Explorer{' '}
          <button className="dismiss-files" aria-label="Close Explorer" onClick={dismiss}>
            ×
          </button>
        </div>
        <div className="tree-scroll">
          <details open className="open-editors">
            <summary>Open editors</summary>
            {open.map((f) => row(f, 'open'))}
          </details>
          <details open className="tree">
            <summary>ajcumine</summary>
            {folders.map((folder) => (
              <details open key={folder.name} className={'tree-folder ' + folder.name}>
                <summary>
                  {icon('fold')}
                  {folder.name}
                </summary>
                <div>{folder.entries.map((f) => row(f))}</div>
              </details>
            ))}
          </details>
        </div>
        <details className="pet-room" open>
          <summary>Workspace pets</summary>
          <div className="habitat">
            <canvas
              aria-label="A pixel cat on a stone bridge"
              data-courtyard=""
              width={216}
              height={98}
            />
            <button data-call-cat="" title="Call the cat" aria-label="Call the cat">
              {icon('cat')}
            </button>
          </div>
        </details>
      </aside>
      {drawer && (
        <button
          className="solar-only file-scrim"
          tabIndex={-1}
          aria-label="Close file explorer"
          onClick={dismiss}
        />
      )}
      <footer className="solar-only statusbar">
        <span>{icon('branch')}main</span>
        <span data-status-path="">
          {current.folder}/{current.name}
        </span>
        <div />
        <span data-cursor="">{home ? cursor : ''}</span>
        <span className="encoding">UTF-8</span>
        <span data-language="">{home ? 'Plot script' : 'Markdown'}</span>
      </footer>
      {world === solar && (
        <dialog
          className="solar-only"
          id="file-search"
          ref={dialog}
          aria-label="Open a file"
          onCancel={() => {
            restored.delete(id);
            dialog.current?.close();
          }}
        >
          <label htmlFor="file-query">Open a file</label>
          <input
            id="file-query"
            type="search"
            placeholder="Find a file by name or title…"
            autoComplete="off"
            value={query}
            onChange={(ev) => search(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter' || ev.key === 'ArrowDown') {
                ev.preventDefault();
                const first = dialog.current?.querySelector<HTMLAnchorElement>('a');
                if (ev.key === 'Enter') first?.click();
                else first?.focus();
              }
            }}
          />
          <div className="search-results">
            {matches.length ? matches.map((e) => row(e, 'quick')) : <p>No matching files</p>}
          </div>
          <button className="search-close" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </dialog>
      )}
    </>
  );
}
