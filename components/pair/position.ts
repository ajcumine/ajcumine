import { journey } from '../edition/journey';
// The viewport belongs to the current world. Offsets inside a line of text
// survive rewrapping much better than scroll percentages across the document.
export function viewport() {
  if (document.documentElement.dataset.theme === 'synthwave') {
    const top = document.querySelector('.wave-reading')?.getBoundingClientRect().height ?? 0;
    return { pane: null, top, y: window.scrollY };
  }
  if (document.documentElement.dataset.theme === 'solarized-dark') {
    const height = (s: string) => document.querySelector(s)?.getBoundingClientRect().height || 0;
    return { pane: null, top: height('.solar-bar') + height('.readingnav'), y: window.scrollY };
  }
  if (document.documentElement.dataset.theme === 'geocities') {
    const top = document.querySelector('.sheet-bar')?.getBoundingClientRect().height ?? 0;
    return { pane: null, top, y: window.scrollY };
  }
  if (document.documentElement.dataset.theme === 'cyberpunk') {
    const top = document.querySelector('.signal-bar')?.getBoundingClientRect().height ?? 0;
    const chapters = document.querySelector('.signal-chapters')?.getBoundingClientRect().height;
    return {
      pane: null,
      top:
        top +
        (chapters ? document.querySelector('.reading-aside')!.getBoundingClientRect().height : 0),
      y: window.scrollY,
    };
  }
  if (document.documentElement.dataset.theme === 'bauhaus') {
    const height = (q: string) => document.querySelector(q)?.getBoundingClientRect().height ?? 0;
    return { pane: null, top: height('.site-header') + height('#receipt'), y: window.scrollY };
  }
  const win = document.documentElement.dataset.theme === 'windows-98';
  const pane = win
    ? document.querySelector<HTMLElement>(
        '#win98-root.home .w98-folder-pane, #win98-root.reader .w98-document-scroll',
      )
    : null;
  const mast = document.querySelector<HTMLElement>('.masthead');
  const mastHeight = mast?.getBoundingClientRect().height ?? 0;
  const top = pane
    ? pane.getBoundingClientRect().top
    : win || !mast || getComputedStyle(mast).position !== 'sticky'
      ? 0
      : mastHeight;
  return { pane, top, y: pane ? pane.scrollTop : window.scrollY };
}
export function scrollToPoint(y: number) {
  const { pane } = viewport();
  (pane || window).scrollTo({ top: y, behavior: 'instant' });
}
function textRects(el: Element, offset?: number, line?: number) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let start = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const length = node.textContent?.length || 0;
    if (!length) continue;
    const range = document.createRange();
    const rect = (i: number) => {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      return range.getBoundingClientRect();
    };
    if (offset !== undefined && offset >= start && offset < start + length)
      return { offset, rect: rect(offset - start) };
    if (line !== undefined && rect(length - 1).bottom > line) {
      let lo = 0,
        hi = length - 1;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (rect(mid).bottom > line) hi = mid;
        else lo = mid + 1;
      }
      const r = rect(lo);
      if (r.height) return { offset: start + lo, rect: r };
    }
    start += length;
  }
}
export function capture() {
  const { y, top } = viewport();
  const line = top + 12;
  const blocks = document.querySelectorAll<HTMLElement>('[data-block]');
  let heading = '';
  for (const el of blocks) {
    const r = el.getBoundingClientRect();
    if (!r.height) continue;
    if (el.matches('h1,h2,h3,summary') && r.top <= line + 10)
      heading = el.id || el.parentElement?.id || heading;
    if (r.bottom < line) continue;
    const point = textRects(el, undefined, line);
    if (!point && r.top < line && el.textContent?.trim()) continue;
    return {
      block: el.dataset.block,
      heading,
      y,
      offset: point?.offset,
      delta: (point?.rect.top ?? r.top) - top,
    };
  }
  return { y, heading };
}
export type Position = ReturnType<typeof capture>;
export function restore(p?: Position, fragment = '') {
  const { top, y } = viewport();
  // A deep landing compacts the title. Account for it synchronously
  // before the browser can paint the destination under the title.
  const align = (goal: number) => {
    scrollToPoint(goal);
    journey()?.updateReceipt();
    const delta = viewport().top - top;
    if (delta) scrollToPoint(goal - delta);
  };
  if (!p && fragment) {
    const el = document.getElementById(fragment);
    if (el) {
      align(
        y +
          el.getBoundingClientRect().top -
          top -
          (document.documentElement.dataset.theme === 'bauhaus' ? 24 : 16),
      );
      return;
    }
  }
  if (!p?.y) {
    scrollToPoint(0);
    journey()?.updateReceipt();
    return;
  }
  if (p.block) {
    const el = document.querySelector<HTMLElement>('[data-block="' + CSS.escape(p.block) + '"]');
    if (el?.getClientRects().length) {
      const rect = textRects(el, p.offset)?.rect || el.getBoundingClientRect();
      align(y + rect.top - top - p.delta);
      return;
    }
    return restore(undefined, p.heading);
  }
  scrollToPoint(p.y);
}
export function focusKey() {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return '';
  if (el.dataset.focus) return el.dataset.focus;
  if (el.closest('.guide-item')) return el.closest<HTMLElement>('.guide-item')?.dataset.block || '';
  return el.getAttribute('href') || el.id || '';
}
export function focusAt(key: string) {
  const k = CSS.escape(key);
  const elements = key
    ? document.querySelectorAll<HTMLElement>(
        '[data-focus="' +
          k +
          '"],[href="' +
          k +
          '"]:not([data-focus]),[id="' +
          k +
          '"],[data-block="' +
          k +
          '"] input',
      )
    : [];
  const el = Array.from(elements).find((e) => e.getClientRects().length && !e.closest('[inert]'));
  (el || viewport().pane || document.querySelector<HTMLElement>('#main-content'))?.focus({
    preventScroll: true,
  });
}
