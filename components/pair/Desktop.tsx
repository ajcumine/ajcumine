import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/router';

import {
  getEntryForPath,
  projectEntries,
  walkthroughEntries,
  writingEntries,
} from '../../data/site';

import { chapters } from './Article';
import { Source } from './PairApp';
import { capture, restore, scrollToPoint, viewport } from './position';
import { fonts, simple, sizes, windows } from './registry';
import type { Show } from './Side';
import {
  animation,
  closeDocument,
  desktop,
  stopMotion,
  reduced,
  reopen,
  setHash,
  settings,
  switchTo,
  useVisit,
} from './visit';
import { arrive, depart, moveWindow } from './windowMotion';

const homeFolders = ['/work', '/life'];
const title = (href: string) =>
  getEntryForPath(href)?.title || (href === '/' ? 'Andy Cumine' : 'Page not found');
const filename = (href: string) =>
  (href === '/blog/designing-a-bug-process' ? 'Bug process' : title(href)) + '.rtf';
function Icon({ name, big = false }: { name: string; big?: boolean }) {
  const size = big ? 32 : 16;
  return (
    <span
      aria-hidden="true"
      className={big ? 'w98-icon' : 'w98-small-icon'}
      style={{ backgroundImage: 'url("/pair/icons/' + name + '-' + size + '.png")' }}
    />
  );
}
function Caption({
  name,
  icon,
  hide,
  maximize,
  close,
}: {
  name: string;
  icon: string;
  hide?: () => void;
  maximize?: () => void;
  close: () => void;
}) {
  const max = useVisit().max;
  return (
    <div
      className="w98-caption"
      onPointerDown={moveWindow}
      onDoubleClick={(e) => {
        if (!(e.target as Element).closest('button')) maximize?.();
      }}
    >
      <Icon name={icon} />
      <span className="w98-caption-name">{name}</span>
      <div className="w98-caption-tools">
        {hide && (
          <button data-command="minimize" aria-label="Minimize window" onClick={hide}>
            <span aria-hidden="true" className="w98-min-glyph" />
          </button>
        )}
        {maximize && (
          <button
            data-command="maximize"
            aria-label={max && icon === 'wordpad' ? 'Restore window' : 'Maximize window'}
            onClick={maximize}
          >
            <span aria-hidden="true" className="w98-max-glyph" />
          </button>
        )}
        <button data-command="close" aria-label="Close window" onClick={close}>
          <span className="w98-close-glyph" aria-hidden="true">
            ×
          </span>
        </button>
      </div>
    </div>
  );
}

type Action = [string, () => void, string?];
function Menu({ name, items, start = false }: { name: string; items: Action[]; start?: boolean }) {
  const [open, toggle] = useState(false);
  const button = useRef<HTMLButtonElement>(null),
    panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el || !open) return;
    const b = button.current!.getBoundingClientRect();
    if (!start)
      Object.assign(el.style, {
        left: Math.max(2, Math.min(b.left, innerWidth - el.offsetWidth - 4)) + 'px',
        top: Math.max(0, Math.min(b.bottom, innerHeight - el.offsetHeight - 52)) + 'px',
      });
    el.querySelector('button')?.focus({ preventScroll: true });
    function dismiss(e: Event) {
      if (
        !(e.target instanceof Node) ||
        (!el!.contains(e.target) && !button.current?.contains(e.target))
      )
        toggle(false);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open, start]);
  const close = () => {
    toggle(false);
    button.current?.focus({ preventScroll: true });
  };
  return (
    <>
      <button
        ref={button}
        className={start ? 'w98-start-button' : undefined}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => toggle(!open)}
      >
        {start && <Icon name="start" />}
        {name}
      </button>
      {open && (
        <div
          ref={panel}
          role="menu"
          aria-label={name}
          className={start ? 'w98-start-menu' : 'w98-menu-popup'}
          onKeyDown={(e) => {
            const list = Array.from(e.currentTarget.querySelectorAll('button'));
            const i = list.indexOf(document.activeElement as HTMLButtonElement);
            if (e.key === 'Escape') {
              e.stopPropagation();
              close();
            }
            if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
              e.preventDefault();
              list[
                e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? list.length - 1
                    : (i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length
              ]?.focus();
            }
          }}
        >
          {start && (
            <div className="w98-start-strip">
              Windows <b>98</b>
            </div>
          )}
          {items.map(([label, act, icon]) => (
            <button
              key={label}
              role="menuitem"
              onClick={() => {
                close();
                act();
              }}
            >
              {icon && <Icon name={icon} big />}
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
function selectFolder(folder: string) {
  desktop({ folder, selected: '' });
  const pane = document.querySelector('.w98-folder-pane');
  if (pane) pane.scrollTop = 0;
}
export function Explorer({ home, show }: { home: boolean; show: Show }) {
  const router = useRouter();
  const { folder, selected } = useVisit();
  const [welcome, showNote] = useState(true),
    [hidden, hide] = useState(false),
    [max, maximize] = useState(false);
  useEffect(() => {
    const open = () => hide(false);
    window.addEventListener('explorer', open);
    return () => window.removeEventListener('explorer', open);
  }, []);
  const files =
    folder === '/life'
      ? [...walkthroughEntries, ...projectEntries]
      : folder === '/work'
        ? [...writingEntries, getEntryForPath('/about')!]
        : writingEntries;
  const chosen = files.find((x) => x.href === selected) ?? files[0]!;
  function folderAction(href: string) {
    hide(false);
    selectFolder(href);
    if (!home) void router.push('/');
  }
  const open = () => {
    const file = document.querySelector<HTMLElement>('.w98-file-row[aria-pressed=true]');
    file?.focus({ preventScroll: true });
    depart(file);
    void router.push(chosen.href);
  };
  return (
    <div className="win explorer-group" inert={!home}>
      <div className="w98-desktop-icons">
        {['/', ...homeFolders, 'display'].map((href, i) => {
          const act = () => (i === 3 ? show() : folderAction(href));
          return (
            <button
              key={href}
              className="w98-desktop-icon"
              onDoubleClick={act}
              onClick={(e) => {
                if (
                  !e.detail ||
                  (e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType === 'touch')
                )
                  act();
              }}
            >
              <Icon big name={['computer', 'folder', 'folder', 'display'][i]!} />
              <span className="w98-desktop-label">
                {i === 3 ? 'Display Properties' : title(href)}
              </span>
            </button>
          );
        })}
      </div>
      <div className="w98-desktop-note">
        <strong>Andy Cumine</strong>
        <br />
        Software, teams, and side quests.
      </div>
      {welcome && (
        <section className="w98-window w98-welcome" data-active={hidden}>
          <Caption icon="notepad" name="Welcome.txt - Notepad" close={() => showNote(false)} />
          <div className="w98-welcome-body">
            <p>
              A personal collection
              <br />
              by Andy Cumine.
            </p>
            <p>
              Engineering manager.
              <br />
              Follows every side quest.
            </p>
          </div>
        </section>
      )}
      <section
        className="w98-window w98-explorer"
        data-active={home}
        data-maximized={max}
        hidden={hidden}
        aria-label="Collection"
      >
        <Caption
          icon="computer"
          name="Andy Cumine - Explorer"
          hide={() => hide(true)}
          maximize={() => maximize(!max)}
          close={() => hide(true)}
        />
        <div className="w98-menu-bar">
          <Menu
            name="File"
            items={[
              ['Open selected item', open],
              ['Close', () => hide(true)],
            ]}
          />
          <Menu
            name="View"
            items={[
              ['Collection', () => folderAction('/')],
              ['Display Properties…', () => show()],
            ]}
          />
          <Menu name="Help" items={[['About Andy', () => void router.push('/about')]]} />
        </div>
        <div className="w98-toolbar">
          <button onClick={() => folderAction('/')} disabled={folder === '/'}>
            ← Back
          </button>
          <button onClick={() => folderAction('/')}>
            <Icon name="folder" /> Collection
          </button>
          <button onClick={open}>
            <Icon name="folder-open" /> Open
          </button>
          <button data-action="properties" onClick={() => show()}>
            <Icon name="display" /> Display
          </button>
        </div>
        <div className="w98-address-row">
          <span>Address</span>
          <div className="w98-address">
            <Icon name="computer" />
            <span className="w98-address-text">
              C:\Andy Cumine{folder !== '/' ? '\\' + title(folder) : ''}
            </span>
          </div>
        </div>
        <div className="w98-explorer-body">
          <nav aria-label="Collection folders" className="w98-tree">
            {['/', ...homeFolders].map((href) => (
              <button
                key={href}
                aria-current={href === folder ? 'page' : undefined}
                onClick={() => folderAction(href)}
              >
                <Icon
                  name={href === '/' ? 'computer' : href === folder ? 'folder-open' : 'folder'}
                />
                {title(href)}
              </button>
            ))}
          </nav>
          <div className="w98-folder-pane" data-collection={folder === '/' || undefined}>
            <div role="heading" aria-level={home ? 1 : 2} className="w98-folder-heading">
              {title(folder)}
            </div>
            <p className="w98-folder-description">
              {folder === '/'
                ? 'Software, teams, and side quests. A personal collection.'
                : getEntryForPath(folder)?.description}
            </p>
            {folder === '/' && (
              <>
                <div className="w98-folder-grid">
                  {homeFolders.map((href) => (
                    <button
                      key={href}
                      className="w98-folder-card"
                      onClick={() => folderAction(href)}
                    >
                      <Icon big name="folder" />
                      <span className="w98-file-copy">
                        <span className="w98-file-name">{title(href)}</span>
                        <span className="w98-file-detail">
                          {href === '/work'
                            ? 'Engineering, systems and leading teams'
                            : 'Skyrim, Football Manager and things made for fun'}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
                <h2 className="w98-folder-subheading">All posts ({writingEntries.length})</h2>
              </>
            )}
            {files.map((file) => (
              <button
                className="w98-file-row"
                data-focus={file.href}
                key={file.href}
                aria-pressed={file === chosen}
                onClick={(e) => {
                  desktop({ selected: file.href });
                  if (
                    !e.detail ||
                    matchMedia('(max-width:640px)').matches ||
                    e.detail === 2 ||
                    (e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType === 'touch')
                  ) {
                    e.currentTarget.focus({ preventScroll: true });
                    depart(e.currentTarget);
                    void router.push(file.href);
                  }
                }}
              >
                <Icon name={file.kind === 'writing' ? 'rtf' : 'text'} big />
                <span className="w98-file-copy">
                  <span className="w98-file-name">{file.title}</span>
                  <span className="w98-file-detail">
                    {file.writtenDate ? (
                      <time dateTime={file.writtenDate}>
                        {new Date(file.writtenDate).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                          timeZone: 'UTC',
                        })}
                      </time>
                    ) : (
                      file.description
                    )}
                  </span>
                </span>
              </button>
            ))}
            <p className="w98-folder-hint">
              <span className="wide">
                Select a document, then open it. Double-click or press Enter also works.
              </span>
              <span className="touch">Tap a document to open it.</span>
            </p>
          </div>
        </div>
        <div className="w98-status">
          <span>
            {folder === '/' && homeFolders.length + ' folders, '}
            {files.length} {files.length === 1 ? 'document' : 'documents'}
          </span>
          <span>My Computer</span>
        </div>
        <span className="w98-status-grip" />
      </section>
    </div>
  );
}
function chapter(id: string) {
  const { pane, y, top } = viewport();
  const target = document.getElementById(id);
  if (!pane) return;
  setHash(id);
  const end = target ? y + target.getBoundingClientRect().top - top - 16 : 0;
  const begin = performance.now(),
    duration = Math.max(420, Math.min(850, 380 + Math.abs(end - y) * 0.12));
  let frame = 0;
  animation(() => cancelAnimationFrame(frame));
  function tick(time: number) {
    const t = reduced() ? 1 : Math.min(1, (time - begin) / duration);
    scrollToPoint(y + ((end - y) * (1 - Math.cos(Math.PI * t))) / 2);
    if (t < 1) frame = requestAnimationFrame(tick);
    else target?.focus({ preventScroll: true });
  }
  tick(begin);
}
function Combo({ font = false }: { font?: boolean }) {
  const s = useVisit().settings;
  const value = font ? s.font : String(s.points),
    options = font ? fonts : sizes.map(String);
  const button = useRef<HTMLButtonElement>(null),
    panel = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(-1);
  const open = index >= 0;
  const close = () => {
    setIndex(-1);
    button.current?.focus({ preventScroll: true });
  };
  function choose(item: string) {
    settings(font ? { font: item } : { points: Number(item) });
    close();
  }
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el || !open) return;
    const rect = button.current!.getBoundingClientRect();
    const height = innerHeight - rect.bottom - 56;
    Object.assign(el.style, {
      left: rect.left + 'px',
      width: rect.width + 'px',
      top: rect.bottom + 'px',
      maxHeight: Math.max(60, height) + 'px',
    });
    const dismiss = (e: Event) => {
      if (!button.current?.contains(e.target as Node) && !el.contains(e.target as Node))
        setIndex(-1);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);
  useLayoutEffect(() => {
    panel.current
      ?.querySelector<HTMLElement>('[data-active=true]')
      ?.scrollIntoView({ block: 'nearest' });
  }, [index]);
  const label = font ? 'Font' : 'Point size';
  const id = font ? 'font' : 'points';
  return (
    <div className={'w98-type-field w98-type-' + (font ? 'font' : 'size')}>
      <button
        ref={button}
        id={id}
        className="w98-type-combo"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? id + '-options' : undefined}
        role="combobox"
        aria-activedescendant={open ? id + index : undefined}
        onBlur={() => setIndex(-1)}
        onClick={() => setIndex(open ? -1 : options.indexOf(value))}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && open) {
            e.stopPropagation();
            close();
            return;
          }
          if (e.key === 'Tab') {
            setIndex(-1);
            return;
          }
          if (e.key === 'Enter' || e.key === ' ') {
            if (open) {
              e.preventDefault();
              choose(options[index]!);
            }
            return;
          }
          let next = index;
          if (e.key === 'ArrowDown')
            next = open ? Math.min(options.length - 1, index + 1) : options.indexOf(value);
          else if (e.key === 'ArrowUp')
            next = open ? Math.max(index - 1, 0) : options.indexOf(value);
          else if (e.key === 'Home') next = 0;
          else if (e.key === 'End') next = options.length - 1;
          else if (e.key.length === 1)
            next = options.findIndex((x) => x.toLowerCase().startsWith(e.key.toLowerCase()));
          else return;
          e.preventDefault();
          if (next >= 0) setIndex(next);
        }}
      >
        <span className="w98-type-value">{value}</span>
        <span className="w98-type-arrow" />
      </button>
      {open && (
        <div
          ref={panel}
          role="listbox"
          aria-label={label}
          id={id + '-options'}
          className="w98-type-list"
        >
          {options.map((item, i) => (
            <button
              key={item}
              id={id + i}
              role="option"
              tabIndex={-1}
              aria-selected={item === value}
              data-active={i === index}
              className="w98-type-option"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(item)}
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function toHome(router: ReturnType<typeof useRouter>, close = false) {
  if (close) closeDocument(location.pathname);
  const outline = document.querySelector('.w98-motion-outline:not([hidden])');
  const opening = outline && document.querySelector<HTMLElement>('.w98-wordpad');
  depart(outline || document.querySelector('.w98-wordpad .w98-caption'));
  if (opening) opening.style.visibility = 'hidden';
  void router.push('/').finally(() => {
    if (opening) opening.style.visibility = '';
  });
}
export function WordPad({
  children,
  path,
  show,
}: React.PropsWithChildren<{ path: string; show: Show }>) {
  const router = useRouter(),
    { max } = useVisit(),
    source = useContext(Source);
  const list = chapters(source),
    guide = path.startsWith('/walkthroughs/');
  const name = filename(path);
  const back = () => toHome(router),
    close = () => toHome(router, true);
  const percent = useRef<HTMLSpanElement>(null);
  const maximize = () => {
    const pos = capture();
    const wordpad = document.querySelector<HTMLElement>('.w98-wordpad')!;
    wordpad.dataset.maximized = String(!max);
    desktop({ max: !max });
    restore(pos);
  };
  return (
    <section className="w98-window w98-wordpad" data-active="true" data-maximized={max}>
      <div className="win chrome">
        <Caption
          name={name + ' - WordPad'}
          icon="wordpad"
          close={close}
          hide={back}
          maximize={maximize}
        />
        <div className="w98-menu-bar">
          <Menu
            name="File"
            items={[
              ['Back to collection', back],
              ['Close', close],
            ]}
          />
          <button disabled>Edit</button>
          <Menu
            name="View"
            items={[
              ['My collection', back],
              ['Display Properties…', () => show()],
            ]}
          />
          <button disabled>Insert</button>
          <Menu
            name="Format"
            items={[
              [
                'Font…',
                () => {
                  document.getElementById('font')?.focus();
                  document.getElementById('font')?.click();
                },
              ],
              ['Reset reading style', () => settings({ points: 13, font: 'Arial' })],
            ]}
          />
          <Menu name="Help" items={[['About Andy', () => void router.push('/about')]]} />
        </div>
        <div className="w98-toolbar w98-wordpad-toolbar">
          <button onClick={back}>← Collection</button>
          {guide ? (
            <button
              className="enhance"
              onClick={() => {
                const menu = document.querySelector<HTMLSelectElement>('.guide-jump');
                const target = menu?.disabled
                  ? document.querySelector<HTMLButtonElement>('[data-focus=guide-filters]')
                  : menu;
                target?.focus({ preventScroll: true });
                target?.scrollIntoView({ block: 'center', behavior: 'instant' });
              }}
            >
              Guide controls
            </button>
          ) : (
            list.length > 0 && (
              <div className="w98-chapter-row">
                <label htmlFor="chapter">In this article</label>
                <select id="chapter" defaultValue="" onChange={(e) => chapter(e.target.value)}>
                  <option value="">Opening</option>
                  {list.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.label}
                    </option>
                  ))}
                </select>
              </div>
            )
          )}
        </div>
        <div className="w98-format-bar">
          <div className="w98-type-controls">
            <Combo font />
            <Combo />
          </div>
          <span className="w98-readonly">{guide ? 'Checklist' : 'Read only'}</span>
        </div>
        <div className="w98-ruler" aria-hidden="true">
          <div className="w98-ruler-scale">
            <i className="w98-ruler-indent" />
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <span key={i}>{i}</span>
            ))}
          </div>
        </div>
      </div>
      <div
        className="w98-document-scroll"
        role="region"
        aria-label="Reading area"
        tabIndex={-1}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (percent.current)
            percent.current.textContent =
              Math.round((el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)) * 100) +
              '%';
        }}
      >
        <div className="w98-document wrap">
          {children}
          <div className="win w98-document-end">
            {guide ? (
              <Link href="/walkthroughs">← All walkthroughs</Link>
            ) : (
              'End of document / Andy Cumine'
            )}
            <br />
            <button onClick={back}>Back to collection</button>
          </div>
        </div>
      </div>
      <div className="win w98-status">
        <span>{name}</span>
        <span>
          {guide ? 'Checklist' : 'Read only'} · <span ref={percent}>0%</span>
        </span>
      </div>
    </section>
  );
}
export function Taskbar({ home, show }: { home: boolean; show: Show }) {
  const router = useRouter(),
    { world, open } = useVisit();
  const path = router.asPath.split(/[?#]/)[0]!;
  const recent = home ? open.at(-1) : path;
  const clock = useRef<HTMLTimeElement>(null);
  useEffect(() => {
    const update = () => {
      if (clock.current)
        clock.current.textContent = new Date().toLocaleTimeString('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
        });
    };
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, []);
  useLayoutEffect(() => {
    if (world !== windows) return;
    arrive(home);
    function keys(e: KeyboardEvent) {
      if (e.defaultPrevented || e.key !== 'Escape' || document.querySelector('dialog[open]'))
        return;
      if (e.ctrlKey) document.querySelector<HTMLButtonElement>('.w98-start-button')?.click();
      else if (!home) toHome(router);
    }
    document.addEventListener('keydown', keys);
    return () => {
      document.removeEventListener('keydown', keys);
      stopMotion();
    };
  }, [world, home, router]);
  function collection(folder?: string) {
    if (folder) selectFolder(folder);
    if (!home) toHome(router);
    else window.dispatchEvent(new Event('explorer'));
  }
  function task(href: string) {
    if (!home && href === path) collection();
    else {
      reopen(href);
      depart(document.querySelector('.w98-task-wordpad'));
      void router.push(href);
    }
  }
  return (
    <div className="win">
      <div className="w98-taskbar">
        <Menu
          start
          name="Start"
          items={[
            ['My collection', () => collection('/'), 'computer'],
            ...homeFolders.map((href): Action => [title(href), () => collection(href), 'folder']),
            ...open
              .filter((h) => h !== recent)
              .map((href): Action => [title(href), () => task(href), 'text']),
            ['Themes · Display Properties…', () => show(), 'display'],
            ['Use simple view', () => switchTo(simple), 'accessibility'],
          ]}
        />
        <span className="w98-task-divider" />
        <button
          className="w98-task-button w98-task-explorer"
          aria-label="Andy Cumine collection"
          aria-pressed={home}
          onClick={() => collection()}
        >
          <Icon name="computer" />
          <span>Andy Cumine</span>
        </button>
        {recent && (
          <button
            className="w98-task-button w98-task-wordpad"
            aria-label={filename(recent)}
            aria-pressed={!home}
            onClick={() => task(recent)}
          >
            <Icon name="wordpad" />
            <span>{filename(recent)}</span>
          </button>
        )}
        <button className="themes-task" data-focus="themes" onClick={() => show()}>
          Themes
        </button>
        <span className="w98-clock">
          <Icon name="volume" />
          <time ref={clock} />
        </span>
      </div>
      <div className="w98-motion-outline" hidden />
      <div className="w98-drag-outline" hidden />
      <nav className="fallback" aria-label="Reading links">
        {home ? (
          <>
            {[...writingEntries, ...projectEntries, ...walkthroughEntries].map((file) => (
              <Link key={file.href} href={file.href}>
                {file.title}
              </Link>
            ))}
          </>
        ) : (
          <Link href="/?world=side-by-side">Andy Cumine home</Link>
        )}
      </nav>
    </div>
  );
}
