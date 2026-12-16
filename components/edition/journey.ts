import type { NextRouter } from 'next/router';

export const feature = '/blog/designing-a-bug-process';
type Box = { x: number; y: number; w: number; h: number };
type Item = { rect: Box; font: number; line: number; letter: number };
type Layout = { box: Box; title: Box; items: (Item & { visible: boolean })[] };
type OnArrival = (fallback?: HTMLElement) => void;
type Journey = ReturnType<typeof createJourney>;
let active: Journey | undefined;
export const journey = () => active;
export function mountJourney(router: NextRouter, release: () => void) {
  const instance = createJourney(router, release);
  active = instance;
  return () => {
    instance.dispose();
    active = undefined;
  };
}

// Iteration 2.1. Measure both physical slots before the first frame. The
// router owns URLs and history, this controller only owns the moving sheet.
function createJourney(router: NextRouter, release: () => void) {
  const $ = (s: string) => document.querySelector<HTMLElement>(s)!,
    home = $('#home'),
    reader = $('#reader'),
    specimen = $('#specimen'),
    homeSlot = $('#home-slot'),
    articleSlot = $('#article-slot'),
    receipt = $('#receipt'),
    paper = $('#travel-paper');
  const words = [...specimen.querySelectorAll<HTMLElement>('.word')],
    parts = [...specimen.querySelectorAll<HTMLElement>('[data-track]')],
    tracked = [...words, ...parts];
  const chapters = $('#reading-chapters') as HTMLDetailsElement;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let progress = 0,
    goal = 0,
    settled = 0,
    frame = 0,
    travelling = false,
    homeScroll = 0,
    readerScroll = 0,
    articleHeight = 0,
    compact = false,
    sectionFrame = 0,
    disclosureAnimation: Animation | null = null;
  let maps: { a: Layout; b: Layout; middle: { box: Box; items: Item[] }; peer: Box };
  let enabled = false,
    story = false;
  let complete: OnArrival | undefined;
  const clamp = (x: number) => Math.max(0, Math.min(1, x)),
    lerp = (a: number, b: number, p: number) => a + (b - a) * p;
  const smooth = (x: number, a = 0, b = 1) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const three = (a: number, m: number, b: number, p: number) =>
    p <= 0.44 ? lerp(a, m, smooth(p, 0, 0.44)) : lerp(m, b, smooth(p, 0.44, 1));
  const rect = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  };
  const headerHeight = () => $('.site-header').getBoundingClientRect().height;
  const motionOff = () => document.documentElement.dataset.motion === 'off' || media.matches;
  const number = (value: string, fallback = 0) =>
    Number.isFinite(parseFloat(value)) ? parseFloat(value) : fallback;
  const margin = () => (innerWidth <= 580 ? 36 : innerWidth <= 800 ? 44 : 56);
  function capture() {
    const box = rect(specimen),
      title = rect($('#specimen-title'));
    return {
      box,
      title,
      items: tracked.map((el) => {
        const r = rect(el),
          c = getComputedStyle(el);
        return {
          rect: r,
          visible: r.w > 0 && r.h > 0,
          font: number(c.fontSize),
          line: number(c.lineHeight, number(c.fontSize) * 1.4),
          letter: number(c.letterSpacing),
        };
      }),
    };
  }
  function fixLayer(el: HTMLElement, scroll: number) {
    el.hidden = false;
    Object.assign(el.style, {
      position: 'fixed',
      top: `${headerHeight() - scroll}px`,
      margin: '0',
      width:
        el === home
          ? `min(var(--page),calc(100% - ${margin()}px))`
          : `min(1040px,calc(100% - ${margin()}px))`,
      left: '50%',
      transform: 'translateX(-50%)',
    });
  }
  function clearLayer(el: HTMLElement) {
    [
      'position',
      'left',
      'top',
      'margin',
      'width',
      'transform',
      'transform-origin',
      'opacity',
      'visibility',
      'pointer-events',
      'clip-path',
    ].forEach((p) => el.style.removeProperty(p));
  }
  function buildMiddle() {
    const phone = innerWidth <= 580,
      w = phone ? innerWidth - 42 : Math.min(790, innerWidth * 0.62),
      h = phone
        ? Math.max(320, Math.min(455, innerHeight * 0.61))
        : Math.max(252 + Math.min(69, innerWidth * 0.054) * 3.1, Math.min(515, innerHeight * 0.69));
    const box = {
      x: phone ? 21 : innerWidth * 0.23,
      y: phone ? headerHeight() + 66 : Math.max(headerHeight() + 38, innerHeight * 0.16),
      w,
      h,
    };
    const inset = phone ? 19 : 34,
      font = phone ? (innerWidth <= 350 ? 33 : 41) : Math.min(69, innerWidth * 0.054),
      titleY = box.y + (phone ? 69 : 76);
    return {
      box,
      items: tracked.map((el, i) => {
        const a = maps.a.items[i]!,
          b = maps.b.items[i]!,
          base = a.visible ? a : b;
        let x = box.x + inset,
          y = box.y + 20,
          width = base.rect.w,
          height = base.rect.h,
          size = base.font,
          line = base.line,
          letter = base.letter;
        if (el.classList.contains('word')) {
          const ratio = font / maps.a.items[0]!.font;
          x = box.x + inset + (a.rect.x - maps.a.title.x) * ratio;
          y = titleY + (a.rect.y - maps.a.title.y) * ratio;
          size = font;
          line = base.line * ratio;
          letter = base.letter * ratio;
        } else if (el.dataset.track === 'rule') {
          x = box.x;
          y = box.y;
          width = phone ? 6 : 8;
          height = h;
        } else if (el.dataset.track === 'index') {
          size = phone ? 11 : 13;
          line = size * 1.5;
        } else if (el.dataset.track === 'date') {
          x = box.x + w - (phone ? 117 : 165);
          size = 11;
          line = 16.5;
        } else if (el.dataset.track === 'note') {
          y = titleY + font * 3.1 + 22;
          width = w - inset * 2;
          size = phone ? 14 : 16;
          line = size * 1.45;
        } else if (el.dataset.track === 'figure') {
          y = box.y + h - (phone ? 57 : 66);
          width = w - inset * 2;
          size = 11;
          line = 15.4;
        }
        return { rect: { x, y, w: width, h: height }, font: size, line, letter };
      }),
    };
  }
  function prepare() {
    if (travelling) return;
    homeScroll = settled === 0 ? window.scrollY : homeScroll;
    readerScroll = settled === 1 ? window.scrollY : 0;
    compact = settled === 1 && specimen.parentElement === receipt;
    const start = capture(),
      oldHeight = specimen.getBoundingClientRect().height;
    if (settled === 0) homeSlot.style.height = `${oldHeight}px`;
    else if (!compact) {
      articleHeight = oldHeight;
      articleSlot.style.height = `${articleHeight}px`;
    }
    fixLayer(home, homeScroll);
    fixLayer(reader, readerScroll);
    const hiddenLayer = settled === 0 ? reader : home;
    hiddenLayer.style.visibility = 'hidden';
    if (settled === 0) {
      receipt.hidden = true;
      articleSlot.append(specimen);
      articleSlot.style.height = 'auto';
      const end = capture();
      articleHeight = end.box.h;
      articleSlot.style.height = `${articleHeight}px`;
      maps = { a: start, b: end } as typeof maps;
    } else {
      homeSlot.append(specimen);
      homeSlot.style.height = 'auto';
      const end = capture();
      homeSlot.style.height = `${end.box.h}px`;
      maps = { a: end, b: start } as typeof maps;
    }
    maps.middle = buildMiddle();
    maps.peer = rect($('.life-room'));
    document.body.append(specimen);
    specimen.classList.add('floating');
    tracked.forEach((el) => {
      if (!el.classList.contains('word')) el.style.display = 'block';
    });
    home.inert = true;
    reader.inert = true;
    paper.hidden = false;
    travelling = true;
    document.body.classList.add('is-travelling');
    hiddenLayer.style.visibility = 'visible';
    apply(progress);
  }
  function apply(p: number) {
    progress = p;
    document.body.dataset.progress = p.toFixed(4);
    const bump = Math.sin(Math.PI * p) ** 2,
      phone = innerWidth <= 580,
      m = maps.middle;
    tracked.forEach((el, i) => {
      const a = maps.a.items[i]!,
        b = maps.b.items[i]!,
        c = m.items[i]!,
        aa = a.visible ? a.rect : c.rect,
        bb = b.visible
          ? b.rect
          : { ...c.rect, x: maps.b.box.x + 14, y: maps.b.box.y + maps.b.box.h - 15 };
      const x = three(aa.x, c.rect.x, bb.x, p),
        y = three(aa.y, c.rect.y, bb.y, p);
      el.style.transform = `translate3d(${x}px,${y}px,0)`;
      if (el.dataset.track === 'rule') {
        el.style.width = `${three(aa.w, c.rect.w, bb.w, p)}px`;
        el.style.height = `${three(aa.h, c.rect.h, bb.h, p)}px`;
      } else {
        const af = a.visible ? a : c,
          bf = b.visible ? b : c;
        el.style.setProperty('font-size', `${three(af.font, c.font, bf.font, p)}px`, 'important');
        el.style.setProperty(
          'line-height',
          String(three(af.line / af.font, c.line / c.font, bf.line / bf.font, p)),
          'important',
        );
        el.style.setProperty(
          'letter-spacing',
          `${three(af.letter, c.letter, bf.letter, p)}px`,
          'important',
        );
        if (!el.classList.contains('word')) {
          el.style.width = `${three(aa.w, c.rect.w, bb.w, p)}px`;
          el.style.height = 'auto';
        }
      }
      el.style.opacity = String(
        (a.visible ? 1 : smooth(p, 0.29, 0.43)) * (b.visible ? 1 : 1 - smooth(p, 0.47, 0.65)),
      );
    });
    const a = maps.a.box,
      b = maps.b.box,
      bx = three(a.x, m.box.x, b.x, p),
      by = three(a.y, m.box.y, b.y, p),
      bw = three(a.w, m.box.w, b.w, p),
      bh = three(a.h, m.box.h, b.h, p),
      turn = `perspective(1600px) rotateY(${(phone ? 4 : 9) * bump}deg) rotateZ(${(phone ? -3 : -5) * bump}deg)`;
    specimen.style.transformOrigin = `${bx + bw / 2}px ${by + bh / 2}px`;
    specimen.style.transform = turn;
    Object.assign(paper.style, {
      left: `${bx}px`,
      top: `${by}px`,
      width: `${bw}px`,
      height: `${bh}px`,
      transform: turn,
      transformOrigin: '50% 50%',
      backgroundColor: `rgb(${lerp(238, 249, bump)},${lerp(233, 245, bump)},${lerp(221, 234, bump)})`,
      boxShadow: `${bump * 11}px ${bump * 16}px 0 rgba(35,36,31,${bump * 0.1})`,
    });
    const parting = smooth(p, 0, 0.72),
      reveal = smooth(p, 0.31, 1);
    home.style.opacity = '1';
    home.style.transform = 'translateX(-50%)';
    const life = $('.life-room'),
      peerScale = phone ? 0.72 : 0.62,
      peerMidX = phone ? (innerWidth - maps.peer.w * peerScale) / 2 : innerWidth - 152,
      peerMidY = phone ? m.box.y + m.box.h + 25 : m.box.y + 48;
    const px = three(0, peerMidX - maps.peer.x, innerWidth + 80, p),
      py = three(0, peerMidY - maps.peer.y, phone ? 80 : -70, p),
      ps = three(1, peerScale, 0.48, p);
    life.style.transformOrigin = '0 0';
    life.style.transform = `perspective(1500px) translate3d(${px}px,${py}px,${-60 * bump}px) rotateY(${(phone ? -5 : -32) * bump}deg) rotateZ(${(phone ? -4 : 5) * bump}deg) scale(${ps})`;
    life.style.opacity = String(1 - smooth(p, 0.74, 0.93));
    const mast = $('.edition-mast');
    mast.style.transform = `translateY(${-innerHeight * 0.32 * smooth(p, 0, 0.48)}px)`;
    mast.style.clipPath = `inset(0 0 ${100 * smooth(p, 0.05, 0.5)}% 0)`;
    // On a scrolled phone the personal sheet crosses the visible index.
    // Move the rows below it by at least the same amount in both directions.
    const clearance = Math.max(innerHeight * 0.3 * parting, phone ? py : 0);
    $('.collection-end').style.transform = `translateY(${clearance}px)`;
    $('.collection-end').style.opacity = String(1 - smooth(p, 0.1, 0.5));
    $('.room-label').style.opacity = String(1 - smooth(p, 0, 0.25));
    reader.style.opacity = '1';
    reader.style.transformOrigin = '100% 0';
    reader.style.transform = `translateX(calc(-50% + ${innerWidth * 0.46 * (1 - reveal)}px)) perspective(1600px) rotateY(${-14 * (1 - reveal)}deg)`;
    reader.style.clipPath = `inset(0 0 0 ${100 * (1 - reveal)}%)`;
    $('.reader-index').style.opacity = String(smooth(p, 0.78, 1));
    $('#article-body').style.opacity = String(smooth(p, 0.64, 0.97));
    receipt.style.opacity = String(compact ? smooth(p, 0.75, 1) : 0);
  }
  function cleanFloating() {
    specimen.classList.remove('floating');
    specimen.style.removeProperty('transform');
    specimen.style.removeProperty('transform-origin');
    tracked.forEach((el) => el.removeAttribute('style'));
    paper.hidden = true;
    paper.removeAttribute('style');
    clearLayer(home);
    clearLayer(reader);
    $('#article-body').removeAttribute('style');
    receipt.style.removeProperty('opacity');
    home
      .querySelectorAll<HTMLElement>('.life-room,.edition-mast,.collection-end,.room-label')
      .forEach((el) => {
        ['opacity', 'transform', 'transform-origin', 'clip-path'].forEach((p) =>
          el.style.removeProperty(p),
        );
      });
    $('.reader-index').style.removeProperty('opacity');
    document.body.classList.remove('is-travelling');
    travelling = false;
    frame = 0;
  }

  function finish(target: number, focus = true) {
    cancelAnimationFrame(frame);
    progress = target;
    goal = target;
    settled = target;
    if (target === 0) {
      homeSlot.append(specimen);
      homeSlot.style.height = '';
      receipt.hidden = true;
      home.hidden = false;
      reader.hidden = true;
      home.inert = false;
      reader.inert = true;
      $('#specimen-title').setAttribute('aria-level', '2');
      closeDisclosure();
    } else {
      if (compact) {
        receipt.append(specimen);
        receipt.hidden = false;
        articleSlot.style.height = `${articleHeight}px`;
      } else {
        articleSlot.append(specimen);
        articleSlot.style.height = '';
        receipt.hidden = true;
      }
      home.hidden = true;
      reader.hidden = false;
      reader.inert = false;
      home.inert = true;
      $('#specimen-title').setAttribute('aria-level', '1');
    }

    cleanFloating();
    document.body.dataset.phase = 'settled';
    document.body.dataset.progress = String(target);
    document.body.dataset.receipt = String(target === 1 && compact);
    if (target && compact) measureReceipt();
    window.scrollTo(0, target ? readerScroll : homeScroll);
    if (!target) release();
    const done = complete;
    complete = undefined;
    if (!focus || $('dialog[open]')) return done?.();
    if (target) return done?.($('#specimen-title'));
    const read = $('.read-link'),
      box = read.getBoundingClientRect();
    const edge =
      innerWidth <= 580 ? $('.edition-controls').getBoundingClientRect().top : innerHeight;
    done?.(
      box.top >= headerHeight() && box.bottom <= edge ? read : $('[data-focus="edition-article"]'),
    );
  }
  function go(target: number) {
    cancelSection();
    goal = target;
    if (motionOff()) {
      if (!travelling) {
        homeScroll = settled === 0 ? scrollY : homeScroll;
        readerScroll = settled === 1 ? scrollY : 0;
        compact = false;
      }
      finish(target);
      return;
    }
    if (!travelling) prepare();
    cancelAnimationFrame(frame);
    document.body.dataset.phase = target ? 'opening' : 'returning';
    const start = progress,
      started = performance.now(),
      duration = Math.max(160, (target ? 1120 : 1040) * Math.abs(target - start));
    const tick = (time: number) => {
      const t = clamp((time - started) / duration);
      apply(lerp(start, target, t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else finish(target);
    };
    frame = requestAnimationFrame(tick);
  }
  function measureReceipt() {
    document.body.style.setProperty(
      '--receipt-height',
      receipt.getBoundingClientRect().height + 'px',
    );
  }
  function updateReceipt() {
    if (!enabled || travelling || reader.hidden) return;
    if (!story) {
      // Posts without a compact title keep Chapters in the phone toolbar
      // once the inline index has passed beneath the header.
      if (chapters.querySelector('a')) {
        const deep =
          innerWidth <= 580 && $('.reader-index').getBoundingClientRect().bottom <= headerHeight();
        chapters.toggleAttribute('data-docked', deep);
        if (!deep) chapters.open = false;
      }
      return;
    }
    if (settled !== 1) return;
    const need = articleSlot.getBoundingClientRect().bottom < headerHeight() + 5;
    if (need && specimen.parentElement !== receipt) {
      articleHeight = specimen.getBoundingClientRect().height;
      articleSlot.style.height = `${articleHeight}px`;
      receipt.hidden = false;
      receipt.append(specimen);
      document.body.dataset.receipt = 'true';
      measureReceipt();
    } else if (!need && specimen.parentElement === receipt) {
      articleSlot.append(specimen);
      articleSlot.style.height = '';
      receipt.hidden = true;
      document.body.dataset.receipt = 'false';
    }
  }
  function compactHeight() {
    if (!receipt.hidden) return receipt.getBoundingClientRect().height;
    const shell = document.createElement('div');
    shell.className = 'receipt';
    shell.style.visibility = 'hidden';
    shell.setAttribute('aria-hidden', 'true');
    shell.inert = true;
    const copy = specimen.cloneNode(true) as HTMLElement;
    copy.removeAttribute('id');
    copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    shell.append(copy);
    document.body.append(shell);
    const height = shell.getBoundingClientRect().height;
    shell.remove();
    return height;
  }
  function closeDisclosure() {
    const details = $('.mobile-contents') as HTMLDetailsElement;
    if (disclosureAnimation) {
      disclosureAnimation.cancel();
      disclosureAnimation = null;
    }
    if (details) {
      details.open = false;
      details.style.removeProperty('height');
      details.style.removeProperty('overflow');
    }
    chapters.open = false;
  }
  function cancelSection() {
    const active = !!sectionFrame || !!disclosureAnimation;
    cancelAnimationFrame(sectionFrame);
    sectionFrame = 0;
    if (document.body.dataset.sectionPhase === 'moving')
      document.body.dataset.sectionPhase = 'interrupted';
    if (active) closeDisclosure();
  }
  function goSection(id: string, savedY?: number) {
    if (!enabled || reader.hidden || travelling || (story && settled !== 1)) return false;
    const target = document.getElementById(id),
      opening = target === articleSlot;
    if (!target || (!opening && !target.closest('#article-body'))) return false;
    const offset = headerHeight() + (story ? compactHeight() : 0) + 24,
      destination = () =>
        opening
          ? 0
          : Math.max(
              0,
              Math.min(
                document.documentElement.scrollHeight - innerHeight,
                target.getBoundingClientRect().top + scrollY - offset,
              ),
            );
    // The final heading may land at the bottom scroll limit, with an
    // earlier paragraph still first in view. Animate that exact landing,
    // but let the reading-position restorer handle a manually chosen line.
    if (savedY && Math.abs(destination() - savedY) > 1) return false;
    const guide = target instanceof HTMLDetailsElement;
    if (guide) target.open = true;
    cancelAnimationFrame(sectionFrame);
    sectionFrame = 0;
    chapters.open = false;
    const details = $('.mobile-contents') as HTMLDetailsElement;
    if (disclosureAnimation) {
      disclosureAnimation.cancel();
      disclosureAnimation = null;
    }
    if (details.open && getComputedStyle(details).display !== 'none') {
      const height = details.getBoundingClientRect().height,
        end = details.querySelector('summary')!.getBoundingClientRect().height;
      if (motionOff()) closeDisclosure();
      else {
        details.style.overflow = 'hidden';
        disclosureAnimation = details.animate([{ height: `${height}px` }, { height: `${end}px` }], {
          duration: 230,
          easing: 'cubic-bezier(.2,.7,.2,1)',
          fill: 'forwards',
        });
        disclosureAnimation.onfinish = closeDisclosure;
      }
    }
    const start = scrollY;
    const duration = Math.min(920, Math.max(480, 430 + Math.abs(destination() - start) * 0.1)),
      began = performance.now();
    document.body.dataset.sectionTarget = id;
    document.body.dataset.sectionPhase = 'moving';
    const done = () => {
      sectionFrame = 0;
      document.body.dataset.sectionPhase = 'settled';
      const focusTarget = opening
        ? $(story ? '#specimen-title' : '#article-body h1')
        : guide
          ? target.querySelector('summary')!
          : target;
      if (!guide) focusTarget.setAttribute('tabindex', '-1');
      focusTarget.focus({ preventScroll: true });
      if (!motionOff() && !opening)
        focusTarget.animate(
          [{ backgroundColor: 'rgba(175,48,39,.11)' }, { backgroundColor: 'rgba(175,48,39,0)' }],
          { duration: 850, easing: 'ease-out' },
        );
    };
    if (motionOff()) {
      closeDisclosure();
      window.scrollTo(0, destination());
      updateReceipt();
      done();
      return true;
    }
    const tick = (time: number) => {
      const t = clamp((time - began) / duration),
        ease = (1 - Math.cos(Math.PI * t)) / 2;
      window.scrollTo(0, lerp(start, destination(), ease));
      updateReceipt();
      if (t < 1) sectionFrame = requestAnimationFrame(tick);
      else done();
    };
    sectionFrame = requestAnimationFrame(tick);
    return true;
  }

  function stop() {
    cancelSection();
    if (travelling) finish(goal, false);
  }
  function reset() {
    cancelAnimationFrame(frame);
    complete = undefined;
    cancelSection();
    closeDisclosure();
    chapters.removeAttribute('data-docked');
    if (travelling) cleanFloating();
    homeSlot.append(specimen);
    homeSlot.style.height = articleSlot.style.height = '';
    receipt.hidden = true;
    home.hidden = reader.hidden = false;
    home.inert = reader.inert = false;
    compact = false;
    story = false;
    settled = progress = goal = 0;
    $('#specimen-title').setAttribute('aria-level', '2');
    for (const attr of ['phase', 'receipt', 'progress', 'sectionTarget', 'sectionPhase'])
      delete document.body.dataset[attr];
    document.body.style.removeProperty('--receipt-height');
  }
  function route(on: boolean, from: string, to: string, animate: boolean, done?: OnArrival) {
    if (!enabled && !on) return false;
    const through =
      enabled &&
      on &&
      animate &&
      ((from === '/' && to === feature) || (to === '/' && from === feature));
    if (through) {
      story = true;
      complete = done;
      go(to === feature ? 1 : 0);
      return true;
    }
    if (enabled) reset();
    enabled = on;
    if (!on) return false;
    story = to === feature;
    home.hidden = to !== '/';
    reader.hidden = to === '/';
    if (story) {
      articleSlot.append(specimen);
      $('#specimen-title').setAttribute('aria-level', '1');
      settled = progress = goal = 1;
    }
    document.body.dataset.phase = 'settled';
    document.body.dataset.progress = String(progress);
    return false;
  }
  function escape(e: KeyboardEvent) {
    if (!enabled || e.key !== 'Escape' || e.defaultPrevented || $('dialog[open]')) return;
    const open = document.querySelector<HTMLDetailsElement>(
      '.reading-chapters[open],.mobile-contents[open]',
    );
    if (open) {
      e.preventDefault();
      closeDisclosure();
      open.querySelector('summary')?.focus();
      return;
    }
    if (story && goal === 1) {
      e.preventDefault();
      void router.push('/', undefined, { scroll: false });
    }
  }
  function resize() {
    if (!enabled) return;
    stop();
    if (!receipt.hidden) measureReceipt();
    updateReceipt();
  }
  function motion() {
    if (enabled && motionOff()) stop();
  }
  window.addEventListener('keydown', escape);
  window.addEventListener('scroll', updateReceipt, { passive: true });
  window.addEventListener('resize', resize);
  media.addEventListener('change', motion);
  function dispose() {
    window.removeEventListener('keydown', escape);
    window.removeEventListener('scroll', updateReceipt);
    window.removeEventListener('resize', resize);
    media.removeEventListener('change', motion);
    if (enabled) reset();
  }
  return { route, stop, cancelSection, goSection, updateReceipt, busy: () => travelling, dispose };
}
