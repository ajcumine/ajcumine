import { useSyncExternalStore } from 'react';

import type { NextRouter } from 'next/router';

import { capture, focusAt, focusKey, restore, viewport, type Position } from './position';
import { defaults, resolveWorld, simple, windows, type Settings, type World } from './registry';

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
const uid = () => Math.random().toString(36).slice(2);
const page = () => location.pathname;
let path = '',
  lastFocus = '',
  cancelMotion = () => {},
  pendingFrame = 0;
export function interrupt() {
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
  restore(position, fragment);
  // Next scrolls to the URL's heading again after routeChangeComplete and
  // on a timer. During history restoration align that scroll with the saved
  // line, even if the reader stopped halfway through a chapter movement.
  const target = position && fragment && document.getElementById(fragment);
  if (target) {
    const paneTop = viewport().pane?.getBoundingClientRect().top || 0;
    const margin = target.getBoundingClientRect().top - paneTop;
    target.style.scrollMarginTop = margin + 'px';
    // Keep the target rectangle positive in WebKit when the heading is
    // already above the reader's line.
    target.style.scrollMarginBottom = Math.max(0, -margin) + 'px';
    setTimeout(() => {
      target.style.scrollMarginTop = '';
      target.style.scrollMarginBottom = '';
    }, 0);
  }
  cancelAnimationFrame(pendingFrame);
  pendingFrame = requestAnimationFrame(() => {
    restore(position, fragment);
    if (location.hash) pendingFrame = requestAnimationFrame(() => restore(position, fragment));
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
  const entry = { id, world, override, position, focus, settings, folder, selected, max };
  entries.set(id, entry);
  return entry;
}
function store(entry = snapshot()) {
  if (current.ready && path === page()) history.replaceState({ ...history.state, pair: entry }, '');
}
export function rememberFocus() {
  lastFocus = focusKey();
}
export function forgetFocus() {
  lastFocus = '';
}
export function settings(change: Partial<Settings>) {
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
  interrupt();
  if (world === current.world) {
    preference(true);
    return;
  }
  const position = capture(),
    focus = lastFocus || focusKey();
  store(snapshot(position, focus));
  clean(true);
  const ok = write('site-theme', world);
  const name = world === simple ? 'Side by side' : 'Windows 98';
  apply({
    id: uid(),
    world,
    saved: world,
    memory: !ok,
    override: false,
    message: name + (ok ? ' selected.' : ' selected for this visit. Saving is unavailable.'),
  });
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
function updatePath(next: string) {
  path = next;
  const isDoc = path !== '/';
  const open = isDoc ? [...current.open.filter((h) => h !== path), path].slice(-8) : current.open;
  const inLife = /^\/(projects|walkthroughs)/.test(path);
  const folder = inLife
    ? '/life'
    : path.startsWith('/blog/') &&
        (current.folder === '/work' || path !== '/blog/designing-a-bug-process')
      ? '/work'
      : current.folder;
  return { open, folder, selected: isDoc ? path : current.selected };
}
function enter(entry?: Entry, first = false) {
  const toc = document.querySelector<HTMLDetailsElement>('.toc details');
  if (toc && matchMedia('(min-width:58.1rem)').matches) toc.open = true;
  const route = updatePath(page());
  const query = new URLSearchParams(location.search);
  const override = query.has('world');
  const world = override ? resolveWorld(query.get('world'), [simple, windows]) : current.world;
  const position = entry?.position ?? (reopening === path ? positions.get(path) : undefined);
  reopening = '';
  apply({
    ...route,
    id: uid(),
    world,
    override: override || current.override,
    ...entry,
    message: '',
  });
  settle(position, location.hash.slice(1));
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
  if (!first)
    focusAt(entry?.focus || (path === '/' && current.world === windows ? current.selected : ''));
  store(snapshot(position ?? capture(), entry?.focus));
}
export function start(router: NextRouter) {
  const boot = (
    window as Window & {
      pairBoot?: { theme: World; prefs: Settings; saved: string | null; override: boolean };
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
  const initial = history.state?.pair;
  enter(initial, true);
  let popping: Entry | undefined;
  let timer = 0;
  const saveScroll = () => {
    if (path !== page() || popping) return;
    const entry = snapshot();
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (entry.id === current.id && history.state?.pair?.id === entry.id) store(entry);
    }, 100);
  };
  function leave() {
    interrupt();
    if (path === page()) {
      const entry = snapshot();
      store(entry);
      if (entry.position) positions.set(path, entry.position);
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
    if (popping && path === page()) {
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
    leave();
    const as = location.pathname + location.search + '#' + id;
    if (location.hash !== '#' + id) {
      history.pushState({ ...history.state, key: uid(), as }, '', as);
      apply({ id: uid() });
    }
    restore(undefined, id);
    element.focus({ preventScroll: true });
    store();
  };
  document.addEventListener('click', onFragment);
  const begin = () => {
    if (!popping) leave();
  };
  const end = () => {
    if (popping || path !== page()) enter(popping);
    else store();
    popping = undefined;
  };
  const cancel = () => {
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
    document.removeEventListener('click', onFragment);
    router.events.off('routeChangeStart', begin);
    router.events.off('routeChangeComplete', end);
    router.events.off('routeChangeError', cancel);
    document.removeEventListener('scroll', saveScroll, true);
    window.removeEventListener('pagehide', leave);
    signals.forEach((e) => window.removeEventListener(e, onInput, true));
  };
}
