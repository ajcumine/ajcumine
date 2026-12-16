import { useSyncExternalStore } from 'react';

import type { NextRouter } from 'next/router';

import { journey, feature } from '../edition/journey';
import { mountWriting, writingRoute } from '../edition/writing';
import { mountCut } from '../signal/cut';

import { capture, focusAt, focusKey, restore, viewport, type Position } from './position';
import {
  bauhaus,
  connected,
  cyberpunk,
  defaults,
  resolveWorld,
  simple,
  swap,
  solar,
  synth,
  windows,
  type Settings,
  type World,
} from './registry';

type Entry = {
  id: string;
  world: World;
  override: boolean;
  position?: Position;
  focus?: string;
  settings: Settings;
  folder: string;
  selected: string;
  max: boolean;
  notes?: boolean;
};
type State = Entry & {
  ready: boolean;
  saved: string | null;
  message: string;
  open: string[];
  memory: boolean;
};
const base: State = {
  ready: false,
  id: '',
  world: simple,
  saved: null,
  override: false,
  settings: defaults,
  folder: '/',
  selected: '',
  max: false,
  message: '',
  open: [],
  memory: false,
};
let current = base;
let signal: ReturnType<typeof mountCut> | undefined;
let writing: ReturnType<typeof mountWriting> | undefined;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export const useVisit = () =>
  useSyncExternalStore(
    subscribe,
    () => current,
    () => base,
  );
const entries = new Map<string, Entry>();
const positions = new Map<string, Position>();
let signalOpener = '',
  waveOpener = '',
  sheetOpener = '';
const uid = () => Math.random().toString(36).slice(2);
const page = () => location.pathname;
let path = '',
  lastFocus = '',
  cancelMotion = () => {},
  pendingFrame = 0;
let clearMargin: (() => void) | undefined;
export function interrupt() {
  clearMargin?.();
  journey()?.cancelSection();
  cancelAnimationFrame(pendingFrame);
  stopMotion();
}
export function stopMotion() {
  cancelMotion();
  cancelMotion = () => {};
}
export function animation(stop: () => void) {
  interrupt();
  cancelMotion = stop;
}
function settle(position?: Position, fragment = '') {
  clearMargin?.();
  restore(position, fragment);
  // Next scrolls to the URL's heading again after routeChangeComplete and
  // on a timer. During history restoration align that scroll with the saved
  // line, even if the reader stopped halfway through a chapter movement.
  const target =
    (position ||
      current.world === bauhaus ||
      current.world === cyberpunk ||
      current.world === swap ||
      current.world === solar ||
      current.world === synth) &&
    fragment &&
    document.getElementById(fragment);
  if (target) {
    const paneTop = viewport().pane?.getBoundingClientRect().top || 0;
    const margin = target.getBoundingClientRect().top - paneTop;
    target.style.scrollMarginTop = margin + 'px';
    // Keep the target rectangle positive in WebKit when the heading is
    // already above the reader's line.
    target.style.scrollMarginBottom = Math.max(0, -margin) + 'px';
    // A query-bearing SSR route may trigger two asynchronous fragment
    // scrolls, including one after hydration's second animation frame.
    // This only adjusts the target margin. It never schedules a late scroll.
    const release = () => {
      clearTimeout(timer);
      target.style.scrollMarginTop = '';
      target.style.scrollMarginBottom = '';
      clearMargin = undefined;
    };
    const timer = window.setTimeout(release, 500);
    clearMargin = release;
  }
  cancelAnimationFrame(pendingFrame);
  pendingFrame = requestAnimationFrame(() => {
    restore(position, fragment);
    if (location.hash)
      pendingFrame = requestAnimationFrame(() => {
        restore(position, fragment);
        if (!history.state?.pair) store();
      });
  });
}
export function reduced() {
  return !current.settings.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function write(key: string, value: string | null, session = false) {
  try {
    const storage = session ? sessionStorage : localStorage;
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
function apply(next: Partial<State>) {
  current = { ...current, ...next };
  const root = document.documentElement,
    s = current.settings;
  root.dataset.theme = current.world;
  root.toggleAttribute('data-project-notes', !!current.notes);
  root.dataset.motion = s.motion ? 'on' : 'off';
  root.dataset.monitor = String(s.monitor);
  root.dataset.ready = 'true';
  delete root.dataset.fallback;
  if (s.colours === 'original') delete root.dataset.colours;
  else root.dataset.colours = s.colours;
  root.toggleAttribute('data-spacing', s.spacing);
  root.toggleAttribute('data-narrow', s.narrow);
  root.toggleAttribute('data-large', s.size >= 150);
  root.style.setProperty('--pair-size', s.size + '%');
  root.style.setProperty('--w98-reading-font', '"' + s.font + '",Arial,sans-serif');
  root.style.setProperty('--w98-reading-size', s.points + 'pt');
  listeners.forEach((fn) => fn());
}
function snapshot(position = capture(), focus = lastFocus || focusKey()): Entry {
  const { id, world, override, settings, folder, selected, max } = current;
  const entry = {
    id,
    world,
    override,
    position,
    focus,
    settings,
    folder,
    selected,
    max,
    notes: current.notes,
  };
  entries.set(id, entry);
  return entry;
}
function store(entry = snapshot()) {
  if (!current.ready || path !== page()) return;
  // Replaying a history entry also fires scroll events. Avoid spending
  // WebKit's history write budget on a position we have already recorded.
  const state = history.state;
  if (state?.pair?.id === entry.id && JSON.stringify(state.pair) === JSON.stringify(entry)) return;
  history.replaceState({ ...state, pair: entry }, '');
}
export function rememberFocus() {
  lastFocus = focusKey();
}
export function forgetFocus() {
  lastFocus = '';
}
export function settings(change: Partial<Settings>) {
  if (change.motion === false) {
    signal?.stop();
    writing?.stop();
    journey()?.stop();
  }
  const position = capture(),
    s = { ...current.settings, ...change };
  const { size, spacing, narrow, colours, font, points } = s;
  if ('monitor' in change) write('site-monitor-effect', s.monitor ? 'on' : 'off');
  if ('motion' in change) write('site-motion', s.motion ? 'on' : 'off');
  if ('font' in change || 'points' in change)
    write('pair-wordpad', JSON.stringify({ font, points }), true);
  if ('size' in change || 'spacing' in change || 'narrow' in change || 'colours' in change)
    write('pair-reading', JSON.stringify({ size, spacing, narrow, colours }));
  apply({ settings: s });
  restore(position);
  store(snapshot(position));
}
export function desktop(change: Partial<Pick<State, 'folder' | 'selected' | 'max' | 'open'>>) {
  const position = capture();
  apply(change);
  store(snapshot(position));
}
function urlWithoutTheme() {
  const url = new URL(location.href);
  url.searchParams.delete('world');
  return url.pathname + url.search + url.hash;
}
export function share(themed: boolean) {
  const url = new URL(urlWithoutTheme(), location.origin);
  url.searchParams.delete('invite');
  if (themed) url.searchParams.set('world', current.world);
  const heading = capture().heading;
  if (heading) url.hash = heading;
  return url.href;
}
export function preference(save: boolean) {
  const saved = save ? current.world : null;
  const ok = write('site-theme', saved);
  apply({
    saved,
    memory: !ok,
    override: save ? false : current.override,
    message: ok
      ? save
        ? 'Theme remembered.'
        : 'Theme preference forgotten.'
      : 'Storage is unavailable. Changes last for this visit.',
  });
  if (save) clean(false);
  store();
}
function clean(push: boolean) {
  const url = urlWithoutTheme();
  const state = { ...history.state, as: url, url: history.state?.url || url };
  const route = new URL(state.url, location.origin);
  route.searchParams.delete('world');
  state.url = route.pathname + route.search + route.hash;
  if (push) history.pushState({ ...state, key: uid() }, '', url);
  else history.replaceState(state, '', url);
}
export function switchTo(world: World) {
  signal?.stop();
  writing?.stop();
  interrupt();
  journey()?.stop();
  if (world === current.world) {
    preference(true);
    return;
  }
  const position = capture(),
    focus = lastFocus || focusKey();
  store(snapshot(position, focus));
  clean(true);
  const ok = write('site-theme', world);
  const name =
    world === synth
      ? 'Synthwave'
      : world === solar
        ? 'Solarized'
        : world === swap
          ? 'The Swap Sheet'
          : world === cyberpunk
            ? 'Cyberpunk'
            : world === bauhaus
              ? 'Bauhaus'
              : world === simple
                ? 'Side by side'
                : 'Windows 98';
  apply({
    id: uid(),
    world,
    // An inline copy of Learning Elm is part of this PokElm visit. Keep
    // the same text available when changing worlds midway through it.
    notes:
      current.notes ||
      ((current.world === swap || current.world === solar) && page() === '/projects/pokelm'),
    saved: world,
    memory: !ok,
    override: false,
    message: name + (ok ? ' selected.' : ' selected for this visit. Saving is unavailable.'),
  });
  journey()?.route(world === bauhaus, '', page(), false);
  settle(position);
  focusAt(focus === 'invite' ? 'themes' : focus);
  store(snapshot(capture(), focusKey()));
}
export function setHash(hash: string) {
  const url = new URL(location.href);
  url.hash = hash;
  const as = url.pathname + url.search + url.hash;
  history.replaceState({ ...history.state, as }, '', as);
  store();
}
export function closeDocument(href: string) {
  positions.delete(href);
  desktop({ open: current.open.filter((h) => h !== href) });
}
let reopening = '';
export function reopen(href: string) {
  reopening = href;
}
// Explorer folders share the homepage URL but have independent scroll panes.
function positionKey(world: World) {
  if (path === '/' && world === synth) return 'synth:home';
  if (path === '/' && world === solar) return 'solar:home';
  if (path === '/' && world === swap) return 'sheet:home';
  if (path === '/' && world === cyberpunk) return 'signal:home';
  return path === '/' && world === windows ? 'explorer:' + current.folder : path;
}
function updatePath(next: string) {
  path = next;
  const isDoc = path !== '/';
  const open = isDoc ? [...current.open.filter((h) => h !== path), path].slice(-8) : current.open;
  const inLife = /^\/(projects|walkthroughs)/.test(path);
  const folder = inLife
    ? '/life'
    : path.startsWith('/blog/') && current.folder !== '/'
      ? '/work'
      : current.folder;
  return { open, folder, selected: isDoc ? path : current.selected };
}
function enter(entry?: Entry, first = false) {
  const toc = document.querySelector<HTMLDetailsElement>('.toc details');
  if (toc && matchMedia('(min-width:58.1rem)').matches) toc.open = true;
  const from = path,
    previous = current.world;
  const route = updatePath(page());
  const query = new URLSearchParams(location.search);
  const override = query.has('world');
  const world = override ? resolveWorld(query.get('world'), connected) : current.world;
  const returningHome =
    path === '/' &&
    previous === world &&
    (((world === cyberpunk || world === swap || world === solar || world === synth) &&
      from !== '/') ||
      (world === bauhaus && writingRoute(from, path)) ||
      (world === windows && from !== '/'));
  const position =
    entry?.position ??
    (reopening === path || returningHome ? positions.get(positionKey(world)) : undefined);
  reopening = '';
  apply({
    ...route,
    id: uid(),
    world,
    override: override || current.override,
    ...entry,
    notes: entry?.notes || (path === '/projects/pokelm' && location.hash.startsWith('#elm-')),
    message: '',
  });

  const fragment = location.hash.slice(1);
  const edition = current.world === bauhaus;
  const cut = current.world === cyberpunk && previous === cyberpunk && !first && from !== path;
  if (!cut) signal?.stop();
  const through = edition && previous === bauhaus && !first;
  // Preserve the source line on a history return. Chapter-to-chapter
  // history uses the same easing as a direct selection.
  if (
    through &&
    from === path &&
    (fragment || path.startsWith('/blog/')) &&
    entry &&
    journey()?.goSection(fragment || 'article-slot', position?.y)
  )
    return;
  if (
    // Deep history entries already have a reading position. Replaying
    // the opening and then jumping to their paragraph would show two endpoints.
    journey()?.route(
      edition,
      from,
      path,
      through && !(path === feature && (position?.y || fragment)),
      (fallback) => {
        if (position || fragment) settle(position, fragment);
        // Restore the opener only after the travelling sheet has settled
        // and the destination is no longer inert.
        if (fallback) {
          if (entry?.focus && path === '/') focusAt(entry.focus);
          else fallback.focus({ preventScroll: true });
        }
        store();
      },
    )
  ) {
    if (journey()?.busy()) store(snapshot(position ?? { y: 0, heading: '' }, entry?.focus));
    return;
  }
  // Late fonts or router fragment scrolling can change a direct landing.
  // Corrections are one-shot, and stop on the first user input.
  if (first && location.hash) {
    const controller = new AbortController();
    animation(() => controller.abort());
    const fragment = location.hash.slice(1);
    const correct = () => {
      if (!controller.signal.aborted) restore(position, fragment);
    };
    document.fonts.ready.then(correct);
    window.addEventListener('load', () => requestAnimationFrame(correct), {
      signal: controller.signal,
      once: true,
    });
  }
  settle(position, fragment);
  const returningLink =
    returningHome && current.world === synth
      ? waveOpener
      : returningHome && current.world === swap
        ? sheetOpener
        : returningHome && current.world === cyberpunk
          ? signalOpener
          : '';
  if (!first)
    focusAt(
      entry?.focus ||
        returningLink ||
        (path === '/' && current.world === windows ? current.selected : ''),
    );
  store(snapshot(position ?? capture(), entry?.focus));
  if (cut) signal?.arrive(from, path, current.id, !!entry, entry?.focus || returningLink);
  if (through) writing?.arrive(from, path, entry?.focus || '', current.id, !!entry);
  else writing?.stop();
}
export function start(router: NextRouter) {
  const boot = (
    window as Window & {
      pairBoot?: {
        entry?: Entry;
        theme: World;
        prefs: Settings;
        saved: string | null;
        override: boolean;
      };
    }
  ).pairBoot;
  current = {
    ...base,
    ready: true,
    world: boot?.theme || simple,
    settings: boot?.prefs || defaults,
    saved: boot?.saved || null,
    override: !!boot?.override,
  };
  history.scrollRestoration = 'manual';
  // Next can replace the SSR entry before hydration. Restore the per-entry
  // anchor captured by the head script, keeping the current preferences.
  const initial =
    history.state?.pair ?? (boot?.entry?.world === current.world ? boot.entry : undefined);
  signal = mountCut(() => current.world === cyberpunk && !reduced());
  writing = mountWriting(() => current.world === bauhaus && !reduced());
  enter(initial, true);
  let popping: Entry | undefined;
  let pendingPath = '';
  let timer = 0;
  const saveScroll = () => {
    if (path !== page() || pendingPath || popping || journey()?.busy()) return;
    const entry = snapshot();
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (entry.id === current.id && (!history.state?.pair || history.state.pair.id === entry.id))
        store(entry);
    }, 100);
  };
  function leave() {
    if (current.world === synth) window.dispatchEvent(new Event('strings:leave'));
    if (current.world === solar) window.dispatchEvent(new Event('pen:checkpoint'));
    interrupt();
    if (path === page() && !journey()?.busy()) {
      const entry = snapshot();
      store(entry);
      if (path === '/' && current.world === synth) waveOpener = entry.focus || '';
      if (path === '/' && current.world === swap) sheetOpener = entry.focus || '';
      if (path === '/' && current.world === cyberpunk) signalOpener = entry.focus || '';
      if (entry.position) positions.set(positionKey(current.world), entry.position);
    }
    lastFocus = '';
  }
  // Next suppresses the first pop to an identical SSR URL before its
  // beforePopState hook. Handle our own same-route entries at capture time.
  const onPop = (event: PopStateEvent) => {
    interrupt();
    lastFocus = '';
    const entry = event.state?.pair;
    popping = entry && (entries.get(entry.id) || entry);
    // Back may arrive after Next has changed the URL but before its page
    // has mounted. Let the router cancel that page, even if our last
    // completed visit happens to share the destination pathname.
    if (popping && path === page() && !pendingPath) {
      event.stopImmediatePropagation();
      document
        .querySelector('dialog[open]')
        ?.dispatchEvent(new Event('cancel', { cancelable: true }));
      enter(popping);
      popping = undefined;
    }
  };
  const runtime = window as Window & { pairPop?: typeof onPop };
  runtime.pairPop = onPop;
  // Native fragment navigation would discard the Next state. Give contents
  // links their own entry and keep the originating focused link on Back.
  const onFragment = (event: MouseEvent) => {
    if (
      event.defaultPrevented ||
      event.button ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!link) return;
    const id = link.getAttribute('href')?.slice(1);
    const element = id && document.getElementById(id);
    if (!element || !id) return;
    event.preventDefault();
    const panel = link.closest<HTMLDetailsElement>('.signal-chapters, .sheet-contents');
    if (panel) {
      // Store the visible opener so Back returns to the closed menu.
      panel.open = false;
      panel.querySelector('summary')?.focus({ preventScroll: true });
    }
    leave();
    const as = location.pathname + location.search + '#' + id;
    if (location.hash !== '#' + id) {
      history.pushState({ ...history.state, key: uid(), as }, '', as);
      apply({ id: uid() });
    }
    if (journey()?.goSection(id)) {
      store();
      return;
    }
    if (
      ((current.world === cyberpunk && link.closest('.reading-aside')) ||
        ((current.world === swap || current.world === synth) && panel) ||
        (current.world === solar && link.closest('.readingnav'))) &&
      !reduced()
    ) {
      const start = scrollY;
      const end = start + element.getBoundingClientRect().top - viewport().top - 16;
      const duration = Math.min(880, 390 + Math.abs(end - start) * 0.105);
      const began = performance.now();
      let frame = 0;
      animation(() => cancelAnimationFrame(frame));
      element.focus({ preventScroll: true });
      const move = (now: number) => {
        const p = Math.min(1, Math.max(0, (now - began) / duration));
        window.scrollTo({
          top: start + ((end - start) * (1 - Math.cos(Math.PI * p))) / 2,
          behavior: 'instant',
        });
        if (p < 1) frame = requestAnimationFrame(move);
        else store();
      };
      store();
      frame = requestAnimationFrame(move);
      return;
    }
    restore(undefined, id);
    (element instanceof HTMLDetailsElement ? element.querySelector('summary') : element)?.focus({
      preventScroll: true,
    });
    store();
  };
  // A tapped link does not always receive focus in WebKit. Save the
  // actual opener before the router snapshots the outgoing list.
  const focusLink = (event: MouseEvent) => {
    if (
      (current.world !== simple &&
        current.world !== cyberpunk &&
        current.world !== swap &&
        current.world !== solar &&
        current.world !== synth) ||
      event.button ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    if (event.target instanceof Element)
      event.target
        .closest<HTMLElement>(
          '.wave-only a, .wave-paper .exp-content-link, .solar-only a,.solar-document .exp-content-link, .sheet-only a, .sheet-reader .exp-content-link, .signal-only a, .signal-page .exp-content-link, .covers a, .shelves a, [data-collection] .exp-content-link',
        )
        ?.focus({ preventScroll: true });
  };
  document.addEventListener('click', focusLink, true);
  document.addEventListener('click', onFragment);
  const routePath = (url: string) => new URL(url, location.href).pathname;
  const begin = (url: string) => {
    if (!popping) leave();
    pendingPath = routePath(url);
  };
  const beforeCommit = (url: string) => {
    signal?.leave(path, routePath(url), focusKey(), current.id);
    writing?.leave(path, routePath(url), focusKey(), current.id);
  };
  const end = (url: string) => {
    if (routePath(url) !== page()) return;
    pendingPath = '';
    if (popping || path !== page()) enter(popping);
    else store();
    popping = undefined;
  };
  const cancel = (error: { cancelled?: boolean }, url: string) => {
    const cancelled = routePath(url);
    // A Back between the history write and the React commit can leave a
    // cancellation on a cached Next route. Its next successful render then
    // emits routeChangeError instead of routeChangeComplete. Only finish an
    // actual new mount that agrees with both the request and the browser.
    if (pendingPath === cancelled) {
      if (
        error?.cancelled &&
        path !== cancelled &&
        page() === cancelled &&
        document.getElementById('reader')?.dataset.route === cancelled
      ) {
        end(url);
        return;
      }
      signal?.stop();
      writing?.stop();
      pendingPath = '';
    }
    if (popping && cancelled !== page()) return;
    popping = undefined;
    reopening = '';
  };
  const onInput = (event: Event) => {
    // Let the taskbar reverse from the current outline before clearing it.
    if (
      event instanceof KeyboardEvent &&
      event.key === 'Escape' &&
      !event.ctrlKey &&
      document.querySelector('.w98-wordpad') &&
      document.querySelector('.w98-motion-outline:not([hidden])')
    )
      return;
    if (
      event instanceof KeyboardEvent &&
      event.key === 'Escape' &&
      document.querySelector('.w98-drag-outline:not([hidden])')
    )
      event.preventDefault();
    interrupt();
  };
  router.events.on('beforeHistoryChange', beforeCommit);
  router.events.on('routeChangeStart', begin);
  router.events.on('routeChangeComplete', end);
  router.events.on('routeChangeError', cancel);
  document.addEventListener('scroll', saveScroll, true);
  window.addEventListener('pagehide', leave);
  const signals = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  signals.forEach((e) => window.addEventListener(e, onInput, true));
  return () => {
    clearTimeout(timer);
    interrupt();
    delete runtime.pairPop;
    document.removeEventListener('click', focusLink, true);
    document.removeEventListener('click', onFragment);
    signal?.dispose();
    signal = undefined;
    writing?.dispose();
    writing = undefined;
    router.events.off('beforeHistoryChange', beforeCommit);
    router.events.off('routeChangeStart', begin);
    router.events.off('routeChangeComplete', end);
    router.events.off('routeChangeError', cancel);
    document.removeEventListener('scroll', saveScroll, true);
    window.removeEventListener('pagehide', leave);
    signals.forEach((e) => window.removeEventListener(e, onInput, true));
  };
}
