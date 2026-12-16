import { feature, journey } from './journey';

// The front page and the archive are both indexes. A post sits above its
// index, even when we reach it by going Forward or by reversing a return.
function level(path: string) {
  if (path === '/') return 0;
  if (path === '/blog') return 1;
  return path.startsWith('/blog/') ? 2 : -1;
}
export function writingRoute(from: string, to: string) {
  const a = level(from),
    b = level(to);
  if (a < 0 || b < 0 || a === b) return;
  const [index, sheet] = a < b ? [from, to] : [to, from];
  // Iteration 2.1 keeps the original, live specimen on this route.
  if (index === '/' && sheet === feature) return;
  return { index, sheet, opening: a < b };
}
type Route = NonNullable<ReturnType<typeof writingRoute>>;
const rect = (e: Element) => e.getBoundingClientRect();
const px = (n: number) => n + 'px';
function layer(name: string) {
  const el = document.createElement('div');
  el.className = 'writing-' + name;
  return el;
}

// Capture only at the router commit boundary, after the fetch. The live
// document owns reading position, input and focus throughout. The visual
// copies have no IDs, semantic anchors, controls or history of their own.
function imprint(view: HTMLElement) {
  for (const el of view.querySelectorAll<HTMLElement>('[id],[data-block],[data-focus],a')) {
    if (el.id) el.dataset.imprint = el.id;
    for (const attr of ['id', 'data-block', 'data-focus', 'href']) el.removeAttribute(attr);
  }
}
function impression(path: string) {
  const view = layer('impression');
  // If the archive interrupts the featured sheet, retain its exact current
  // composition under the new heading instead of jumping to either endpoint.
  if (journey()?.busy()) {
    for (const node of document.querySelectorAll(
      '#home,#reader,#receipt:not([hidden]),#travel-paper,body > .floating',
    )) {
      view.append(node.cloneNode(true));
    }
    imprint(view);
    return { view, y: scrollY, indexScroll: 0 };
  }
  const source = document.getElementById(path === '/' ? 'home' : 'reader')!;
  const box = rect(source);
  const copy = source.cloneNode(true) as HTMLElement;
  Object.assign(copy.style, {
    position: 'absolute',
    left: px(box.left),
    top: px(box.top),
    width: px(box.width),
    margin: '0',
  });
  const sticky = source.querySelector<HTMLElement>('.reader-index');
  if (sticky) {
    const index = copy.querySelector<HTMLElement>('.reader-index')!;
    index.style.position = 'relative';
    index.style.top = px(
      rect(sticky).top - box.top - parseFloat(getComputedStyle(source).paddingTop),
    );
  }
  view.append(copy);
  if (path === feature) {
    for (const node of document.querySelectorAll(
      '#receipt:not([hidden]),body[data-receipt="true"] #reading-chapters',
    )) {
      view.append(node.cloneNode(true));
    }
  }
  imprint(view);
  return { view, y: scrollY, indexScroll: sticky?.scrollTop || 0 };
}
type Impression = ReturnType<typeof impression>;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function ease(p: number, start: number, end: number) {
  const t = Math.min(1, Math.max(0, (p - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function compose(route: Route, base: Impression, page: Impression, opener: string) {
  const stage = layer('turn'),
    paper = layer('paper'),
    edge = layer('edge');
  stage.setAttribute('aria-hidden', 'true');
  base.view.inert = page.view.inert = true;
  paper.append(page.view, edge);
  stage.append(base.view, paper);
  document.getElementById('win98-root')!.append(stage);
  for (const { view, indexScroll } of [base, page]) {
    const index = view.querySelector('.reader-index');
    if (index) index.scrollTop = indexScroll;
  }
  const width = stage.clientWidth,
    height = stage.clientHeight;
  page.view.style.width = px(width);
  page.view.style.height = px(height);
  const top = rect(document.querySelector('.site-header')!).bottom;
  const bottom = width <= 580 ? rect(document.querySelector('.edition-controls')!).top : height;
  const anchor =
    opener === 'edition-posts' ? null : base.view.querySelector<HTMLElement>('[data-row]');
  const row = anchor && rect(anchor);
  const header = rect(document.querySelector('.posts-link')!);
  const visible = row && row.bottom > top && row.top < bottom;
  const x = visible ? Math.max(1, row.left - 10) : header.left;
  const y = visible ? Math.max(top, row.top) : top;
  const h = visible ? Math.min(bottom, row.bottom) - y : 5;
  // The heading is already set at its final measure. Expose real lines
  // under a moving rule, so abbreviated labels never rewrap into headlines.
  const title = page.view.querySelector<HTMLElement>(
    route.sheet === feature ? '[data-imprint="article-slot"]' : 'h1',
  )!;
  const column = rect(page.view.querySelector('.reading-column')!);
  const heading = rect(title);
  const deep = heading.top < top - 1 || heading.bottom <= top;
  const headTop = deep ? top : Math.max(top, heading.top - (route.sheet === '/blog' ? 30 : 10));
  const headBottom = deep ? bottom : Math.min(bottom, heading.bottom + 12);
  const headH = Math.max(1, headBottom - headTop);
  const scale = Math.max(
    0.1,
    Math.min(1.08, (width - 42) / column.width, (bottom - top - 52) / headH),
  );
  const midW = column.width * scale,
    midH = headH * scale;
  const midX = (width - midW) / 2,
    midY = top + (bottom - top - midH) * 0.41;
  const side = page.view.querySelector<HTMLElement>('.reader-index')!;
  const rows = [...page.view.querySelectorAll<HTMLElement>('.exp-content-link')];
  const prose = page.view.querySelector<HTMLElement>('.prose,.exp-index-description');
  const origin = visible ? anchor : null;

  paper.style.transformOrigin = '0 0';
  page.view.style.transformOrigin = '0 0';
  function paint(p: number) {
    // The rule traces the selected row, the lifted sheet pauses over the
    // collection at 44%, then the column opens and the index follows.
    const raise = ease(p, 0.04, 0.405),
      print = ease(p, 0.155, 0.405),
      lay = ease(p, 0.475, 0.89);
    const unfold = ease(p, 0.49, 0.965),
      fill = ease(p, 0.6, 0.965),
      lift = raise * (1 - lay);
    const angle = (width <= 580 ? -2.6 : -3.8) * lift;
    const s = mix(mix(Math.min(scale, Math.max(0.25, h / headH)), scale, raise), 1, lay);
    const left = mix(mix(x, midX, visible ? ease(p, 0.145, 0.405) : raise), column.left, lay);
    const upper = mix(mix(y, midY, raise), headTop, lay);
    const stroke = (6 * ease(p, 0, 0.065)) / s;
    const across = mix(stroke, column.width, print);
    const spread = column.left * fill,
      above = headTop * fill;
    const w = mix(across, width, fill),
      tall = mix(mix(h / s, headH, ease(p, 0.035, 0.15)), height, unfold);
    paper.style.transform = `translate(${px(left - spread * s)}, ${px(upper - above * s)}) rotate(${angle}deg) scale(${s})`;
    paper.style.backgroundColor = `color-mix(in srgb, var(--paper), #faf6eb ${lift * 100}%)`;
    paper.style.width = px(w);
    paper.style.height = px(tall);
    paper.style.boxShadow = `${px(11 * lift)} ${px(14 * lift)} 0 rgb(35 36 31 / 14%)`;
    page.view.style.transform = `translate(${px(spread - column.left)}, ${px(above - headTop)})`;
    edge.style.opacity = String(1 - ease(p, 0.345, 0.405));
    edge.style.width = px(stroke);
    base.view.style.opacity = String(1 - 0.68 * ease(p, 0.045, 0.32) - 0.32 * ease(p, 0.5, 0.83));
    base.view.style.transform = 'translateY(' + px(22 * lift) + ')';
    if (origin) {
      // Move along the baseline, never over the preceding row. The rule and
      // the selected entry separate as the page lifts out of the index.
      origin.style.transform = `translateX(${px(9 * ease(p, 0, 0.12))})`;
      origin.style.color = `color-mix(in srgb,currentColor, var(--red) ${100 * ease(p, 0.01, 0.14)}%)`;
    }
    side.style.opacity = String(ease(p, 0.71, 0.98));
    if (prose && !deep) prose.style.opacity = String(ease(p, 0.55, 0.89));
    if (!deep)
      rows.forEach((el, i) => {
        const start = 0.54 + 0.055 * Math.min(i, 4),
          enter = ease(p, start, start + 0.21);
        el.style.transform = 'translateX(' + px(32 * (1 - enter)) + ')';
        el.style.opacity = String(enter);
      });
    stage.dataset.progress = p.toFixed(4);
  }
  return { stage, paint, base, page, route };
}

export function mountWriting(enabled: () => boolean) {
  const events = new AbortController();
  const options = { signal: events.signal, capture: true };
  let turn: ReturnType<typeof compose> | undefined;
  let pending: { route: Route; source: Impression; opener: string; id: string } | undefined;
  let carry: ((now: number) => void) | undefined;
  let frame = 0,
    progress = 0;
  // Escape reverses the current navigation. If Back started the motion,
  // the matching action is Forward. Never leave the site on a cold entry.
  const parent = new Map<string, string>();
  let undo: (() => void) | undefined;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  function stop() {
    pending = undefined;
    carry = undefined;
    cancelAnimationFrame(frame);
    turn?.stage.remove();
    turn = undefined;
  }
  function capture(path: string, route: Route) {
    const result = impression(path);
    if (path === route.index && !journey()?.busy()) {
      const links = [
        ...document.querySelectorAll<HTMLAnchorElement>(
          path === '/' ? '#home .more-writing a' : '#reader .exp-content-link',
        ),
      ];
      const rows = result.view.querySelectorAll(
        path === '/' ? '.more-writing a' : '.exp-content-link',
      );
      const index = links.findIndex((a) => a.pathname === route.sheet);
      rows[index]?.setAttribute('data-row', '');
    }
    return result;
  }
  function leave(from: string, to: string, focus: string, id: string) {
    let route = writingRoute(from, to);
    if (!route || !enabled()) return stop();
    // Another choice may arrive before a sheet is laid down. For Back or
    // Forward keep both sheets and change direction at the current frame.
    // For a new heading, let the previous sheet finish underneath it.
    if (turn && turn.route.index === to && turn.route.sheet === from) {
      route = { ...turn.route, opening: false };
    } else if (turn && turn.route.sheet === to && turn.route.index === from) {
      route = { ...turn.route, opening: true };
    } else if (to !== '/' && (turn || journey()?.busy())) {
      route = { index: from, sheet: to, opening: true };
    }
    if (turn && turn.route.index === route.index && turn.route.sheet === route.sheet) {
      cancelAnimationFrame(frame);
    } else if (!turn || !route.opening) stop();
    pending = { route, source: capture(from, route), opener: focus, id };
  }
  function continueUnderneath(source: Impression) {
    if (!turn) return;
    const old = turn,
      start = progress,
      goal = old.stage.dataset.direction === 'opening' ? 1 : 0;
    const began = performance.now(),
      duration = Math.max(160, (goal ? 1120 : 1040) * Math.abs(goal - start));
    const earlier = carry;
    cancelAnimationFrame(frame);
    turn = undefined;
    // Reparent the current composition intact. It has already been measured.
    old.stage.className = 'writing-remnant';
    source.view.append(old.stage);
    const advance = (now: number) => {
      earlier?.(now);
      const t = Math.max(0, Math.min(1, (now - began) / duration));
      old.paint(mix(start, goal, t));
      if (t === 1) {
        old.stage.remove();
        if (carry === advance) carry = undefined;
      }
    };
    carry = advance;
  }
  function arrive(from: string, to: string, focus: string, id: string, historyVisit: boolean) {
    if (!pending || !enabled() || !writingRoute(from, to)) return stop();
    const { route, source, opener, id: previous } = pending;
    if (!historyVisit) parent.set(id, previous);
    undo =
      parent.get(previous) === id
        ? () => history.forward()
        : parent.get(id) === previous
          ? () => history.back()
          : undefined;
    pending = undefined;
    const opening = route.opening;
    if (turn && (route.index !== turn.route.index || route.sheet !== turn.route.sheet)) {
      continueUnderneath(source);
    }
    if (
      turn &&
      (turn.stage.dataset.direction === (opening ? 'opening' : 'returning') ||
        Math.abs((opening ? turn.page : turn.base).y - scrollY) > 1)
    )
      stop();
    if (!turn) {
      const destination = capture(to, route);
      turn = opening
        ? compose(route, source, destination, opener)
        : compose(route, destination, source, focus);
      progress = opening ? 0 : 1;
    }
    const target = opening ? 1 : 0,
      start = progress;
    const duration = Math.max(160, (opening ? 1120 : 1040) * Math.abs(target - start));
    turn.stage.dataset.direction = opening ? 'opening' : 'returning';
    turn.paint(progress);
    const started = performance.now();
    function advance(now: number) {
      if (!turn) return;
      const t = Math.min(1, Math.max(0, (now - started) / duration));
      progress = mix(start, target, t);
      carry?.(now);
      turn.paint(progress);
      if (t === 1) stop();
      else frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
  }
  window.addEventListener(
    'click',
    (e) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a') : null;

      if (
        !a ||
        document.documentElement.dataset.theme !== 'bauhaus' ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey ||
        e.button
      )
        return;
      if (
        !a.matches(
          '.more-writing a,.edition-directory a,#reader .exp-content-link,.site-header .posts-link',
        )
      )
        return;

      a.focus({ preventScroll: true });
    },
    options,
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (!turn || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        if (undo) undo();
        else stop();
      } else if (
        ['Tab', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)
      )
        stop();
    },
    options,
  );
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target instanceof Element && !e.target.closest('.site-header a')) stop();
    },
    options,
  );
  for (const event of ['wheel', 'touchmove', 'resize', 'pagehide', 'beforeprint'])
    window.addEventListener(event, stop, options);
  media.addEventListener('change', stop, options);
  return {
    leave,
    arrive,
    stop,
    dispose() {
      stop();
      events.abort();
    },
  };
}
