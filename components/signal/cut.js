// Live glyph and diagram interpolation from Cut the signal, revision 04.
// Measure both layouts once. Interpolate actual type sizes, not a scaled image.
export const featured = '/blog/designing-a-bug-process',
  personal = '/projects/pokelm';
const duration = 1780,
  holdStart = 0.37,
  holdEnd = 0.55;
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (n) => Math.max(0, Math.min(1, n)),
  lerp = (a, b, p) => a + (b - a) * p;
const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const part = (p, a, b) => clamp((p - a) / (b - a));
function keyed(p, a, m, b) {
  if (p <= holdStart) return lerp(a, m, ease(p / holdStart));
  if (p <= holdEnd) return m;
  return lerp(m, b, ease((p - holdEnd) / (1 - holdEnd)));
}
const n = (v) => Number.parseFloat(v) || 0;
function rgb(value) {
  return (value.match(/[\d.]+/g) || ['0', '0', '0']).slice(0, 3).map(Number);
}
function color(a, b, p) {
  const x = rgb(a),
    y = rgb(b);
  return `rgb(${x.map((v, i) => lerp(v, y[i], p)).join(',')})`;
}
function point(x, y) {
  return { x, y };
}
function probe(el) {
  for (const [name, x, y] of [
    ['o', 0, 0],
    ['x', 100, 0],
    ['y', 0, 100],
  ]) {
    const i = document.createElement('i');
    i.className = `geometry-probe probe-${name}`;
    i.style.left = `${x}px`;
    i.style.top = `${y}px`;
    el.append(i);
  }
  return el;
}
function matrixOf(el) {
  const q = (name) => {
    const r = $(`:scope > .probe-${name}`, el).getBoundingClientRect();
    return point(r.x, r.y);
  };
  const o = q('o'),
    x = q('x'),
    y = q('y');
  return {
    a: (x.x - o.x) / 100,
    b: (x.y - o.y) / 100,
    c: (y.x - o.x) / 100,
    d: (y.y - o.y) / 100,
    x: o.x,
    y: o.y,
  };
}
function relativeMatrix(global, parent) {
  const det = parent.a * parent.d - parent.b * parent.c;
  const inv = { a: parent.d / det, b: -parent.b / det, c: -parent.c / det, d: parent.a / det };
  const x = global.x - parent.x,
    y = global.y - parent.y;
  return {
    a: inv.a * global.a + inv.c * global.b,
    b: inv.b * global.a + inv.d * global.b,
    c: inv.a * global.c + inv.c * global.d,
    d: inv.b * global.c + inv.d * global.d,
    x: inv.a * x + inv.c * y,
    y: inv.b * x + inv.d * y,
  };
}
function decompose(m) {
  const sx = Math.hypot(m.a, m.b);
  return {
    x: m.x,
    y: m.y,
    angle: (Math.atan2(m.b, m.a) * 180) / Math.PI,
    sx,
    sy: (m.a * m.d - m.b * m.c) / sx,
    skew: (Math.atan2(m.a * m.c + m.b * m.d, sx * sx) * 180) / Math.PI,
  };
}
function transform(p, a, m, b) {
  const k = (prop) => keyed(p, a[prop], m[prop], b[prop]);
  return `translate(${k('x')}px,${k('y')}px) rotate(${k('angle')}deg) skewX(${k('skew')}deg) scale(${k('sx')},${k('sy')})`;
}
function styleSnapshot(el) {
  const s = getComputedStyle(el);
  return {
    family: s.fontFamily,
    weight: s.fontWeight,
    style: s.fontStyle,
    stretch: s.fontStretch,
    features: s.fontFeatureSettings,
    variation: s.fontVariationSettings,
    kerning: s.fontKerning,
    optical: s.fontOpticalSizing,
    rendering: s.textRendering,
    transform: s.textTransform,
    size: n(s.fontSize),
    ratio: n(s.lineHeight) ? n(s.lineHeight) / n(s.fontSize) : 1.5,
    rawLineHeight: s.lineHeight,
    tracking: n(s.letterSpacing),
    color: s.color,
    marginTop: n(s.marginTop),
    marginBottom: n(s.marginBottom),
    opacity: n(s.opacity),
  };
}
function measure(el) {
  const rootStyle = getComputedStyle(el),
    title = $('.identity-title', el),
    eyebrow = $('.identity-eyebrow', el),
    meta = $('.identity-meta', el),
    loop = $('.signal-mark', el),
    mark = $('.elm-mark', el),
    rootMatrix = matrixOf(el);
  const profile = {
    width: n(rootStyle.width),
    padding: n(rootStyle.paddingTop),
    height: n(rootStyle.height),
    matrix: decompose(rootMatrix),
    title: styleSnapshot(title),
    eyebrow: styleSnapshot(eyebrow),
    meta: {
      ...styleSnapshot(meta),
      height: getComputedStyle(meta).display === 'none' ? 0 : n(getComputedStyle(meta).height),
    },
    lines: $$('.identity-title > span', el).map((line) => {
      const t = getComputedStyle(line).transform;
      const m =
        t === 'none'
          ? [1, 0, 0, 1, 0, 0]
          : t
              .match(/matrix\((.*)\)/)[1]
              .split(',')
              .map(Number);
      return { x: m[4], y: m[5] };
    }),
  };
  if (getComputedStyle(meta).display === 'none') {
    profile.meta.marginTop = 0;
    profile.meta.marginBottom = 0;
    profile.meta.opacity = 0;
  }
  if (loop) {
    const s = getComputedStyle(loop);
    profile.loop = {
      width: n(s.width),
      height: n(s.height),
      marginTop: n(s.marginTop),
      padding: n(s.paddingTop),
      border: n(s.borderTopWidth),
      ...styleSnapshot(loop),
      positions: $$(':scope > span', loop).map((child) => ({
        x: child.offsetLeft,
        y: child.offsetTop,
      })),
    };
  }
  if (mark) {
    const s = getComputedStyle(mark);
    profile.mark = {
      width: n(s.width),
      height: n(s.height),
      opacity: n(s.opacity),
      color: s.color,
      matrix: decompose(relativeMatrix(matrixOf(mark), rootMatrix)),
    };
  }
  return profile;
}
function freezeFont(el, profile) {
  Object.assign(el.style, {
    fontFamily: profile.family,
    fontWeight: profile.weight,
    fontStyle: profile.style,
    fontStretch: profile.stretch,
    fontFeatureSettings: profile.features,
    fontVariationSettings: profile.variation,
    fontKerning: profile.kerning,
    fontOpticalSizing: profile.optical,
    textRendering: profile.rendering,
    textTransform: profile.transform,
  });
}

function featuredFrames(stage, selected) {
  const $ = (s, r = stage) => r.querySelector(s);
  const field = $('.motion-field'),
    flight = $('.flight'),
    environment = $('.environment');
  const reader = $('.signal-reading'),
    atmosphere = $('.reader-atmosphere'),
    edge = $('.paper-edge');
  const destinations = { article: $('.work-destination'), personal: $('.personal-destination') };
  const kind = selected,
    source = $('.identity', destinations[kind]),
    target = $('.reader-slot .identity');
  const roots = { [kind]: source.cloneNode(true) };
  for (const root of [source, target]) {
    probe(root);
    const elm = $('.elm-mark', root);
    if (elm) probe(elm);
  }
  const s = measure(source),
    e = measure(target),
    phone = innerWidth <= 600,
    w = stage.clientWidth;
  source.style.visibility = target.style.visibility = 'hidden';
  flight.append(roots[kind]);
  roots[kind].classList.add('canonical');
  const m = structuredClone(e);
  m.width = phone ? w - 44 : w * 0.75;
  m.padding = 0;
  m.matrix = {
    x: phone ? 22 : w * 0.12,
    y: phone
      ? innerHeight * 0.32
      : innerHeight * 0.29 + (kind === 'article' ? Math.min(80, innerHeight * 0.1) : 0),
    angle: -13,
    sx: 1,
    sy: 1,
    skew: 0,
  };
  m.title.size = phone
    ? kind === 'article'
      ? Math.min(40, (w - 44) / 9.6)
      : Math.min(100, (w - 40) / 2.9)
    : kind === 'article'
      ? Math.min(105, w * 0.084, innerHeight * 0.164)
      : Math.min(195, w * 0.27);
  m.title.ratio = 0.9;
  m.title.tracking = kind === 'article' ? -0.8 : -2;
  m.eyebrow.size = phone ? 8 : 10;
  m.eyebrow.marginBottom = 12;
  m.eyebrow.ratio = 1.3;
  m.meta.height = 0;
  m.meta.marginTop = 0;
  m.meta.marginBottom = 0;
  m.meta.opacity = 0;
  m.lines = s.lines.map(() => ({ x: 0, y: 0 }));
  if (m.loop) {
    m.loop.width = phone ? Math.min(270, m.width - 16) : Math.min(420, m.width);
    m.loop.height = phone ? 29 : 31;
    m.loop.size = 9;
    m.loop.ratio = 1.5;
    m.loop.marginTop = phone ? 12 : 17;
    m.loop.padding = 7;
    m.loop.border = 1;
    m.loop.positions = m.loop.positions.map((q, i) => ({ x: (i * (m.loop.width - 50)) / 3, y: 8 }));
  }
  if (m.mark) {
    m.mark.width = phone ? 140 : 260;
    m.mark.height = m.mark.width;
    m.mark.opacity = 0.25;
    m.mark.matrix = { x: m.width - m.mark.width, y: 10, angle: 0, sx: 1, sy: 1, skew: 0 };
  }

  const path = { start: s, middle: m, end: e };
  function semanticColor(p, s, e) {
    if (p < 0.26) return s;
    if (p <= holdEnd) return '#13162d';
    return color('rgb(19,22,45)', e, ease(part(p, holdEnd, 0.9)));
  }
  function applyIdentity(p) {
    const a = path.start,
      m = path.middle,
      b = path.end,
      el = roots[selected],
      k = (key, aa = a, mm = m, bb = b) => keyed(p, aa[key], mm[key], bb[key]);
    Object.assign(el.style, {
      position: 'relative',
      width: '100%',
      padding: `${k('padding')}px 0`,
      margin: '0',
      color: semanticColor(p, a.title.color, b.title.color),
    });
    flight.style.width = `${k('width')}px`;
    flight.style.transform = transform(p, a.matrix, m.matrix, b.matrix);
    const title = $('.identity-title', el),
      eyebrow = $('.identity-eyebrow', el),
      meta = $('.identity-meta', el);
    freezeFont(title, b.title);
    freezeFont(eyebrow, b.eyebrow);
    freezeFont(meta, b.meta);
    Object.assign(title.style, {
      fontSize: `${k('size', a.title, m.title, b.title)}px`,
      lineHeight: k('ratio', a.title, m.title, b.title),
      letterSpacing: `${k('tracking', a.title, m.title, b.title)}px`,
      margin: '0',
      color: semanticColor(p, a.title.color, b.title.color),
    });
    Object.assign(eyebrow.style, {
      fontSize: `${k('size', a.eyebrow, m.eyebrow, b.eyebrow)}px`,
      lineHeight: k('ratio', a.eyebrow, m.eyebrow, b.eyebrow),
      letterSpacing: `${k('tracking', a.eyebrow, m.eyebrow, b.eyebrow)}px`,
      margin: `0 0 ${k('marginBottom', a.eyebrow, m.eyebrow, b.eyebrow)}px`,
      color: semanticColor(p, a.eyebrow.color, b.eyebrow.color),
    });
    $$('.identity-title > span', el).forEach((line, i) =>
      Object.assign(line.style, {
        display: 'block',
        width: 'max-content',
        maxWidth: 'none',
        whiteSpace: 'nowrap',
        transform: `translate(${keyed(p, a.lines[i].x, m.lines[i].x, b.lines[i].x)}px,${keyed(p, a.lines[i].y, m.lines[i].y, b.lines[i].y)}px)`,
      }),
    );
    Object.assign(meta.style, {
      display: 'block',
      height: `${k('height', a.meta, m.meta, b.meta)}px`,
      overflow: 'hidden',
      fontSize: `${k('size', a.meta, m.meta, b.meta)}px`,
      lineHeight: k('ratio', a.meta, m.meta, b.meta),
      letterSpacing: `${k('tracking', a.meta, m.meta, b.meta)}px`,
      margin: `${k('marginTop', a.meta, m.meta, b.meta)}px 0 ${k('marginBottom', a.meta, m.meta, b.meta)}px`,
      opacity: k('opacity', a.meta, m.meta, b.meta),
      color: semanticColor(p, a.meta.color, b.meta.color),
    });
    const loop = $('.signal-mark', el);
    if (loop) {
      freezeFont(loop, b.loop);
      Object.assign(loop.style, {
        display: 'block',
        position: 'relative',
        width: `${k('width', a.loop, m.loop, b.loop)}px`,
        height: `${k('height', a.loop, m.loop, b.loop)}px`,
        maxWidth: 'none',
        padding: `${k('padding', a.loop, m.loop, b.loop)}px 0`,
        margin: `${k('marginTop', a.loop, m.loop, b.loop)}px 0 0`,
        borderWidth: `${k('border', a.loop, m.loop, b.loop)}px 0`,
        fontSize: `${k('size', a.loop, m.loop, b.loop)}px`,
        lineHeight:
          a.loop.rawLineHeight === 'normal' && b.loop.rawLineHeight === 'normal'
            ? 'normal'
            : k('ratio', a.loop, m.loop, b.loop),
        letterSpacing: `${k('tracking', a.loop, m.loop, b.loop)}px`,
        color: semanticColor(p, a.loop.color, b.loop.color),
      });
      $$(':scope > span', loop).forEach((label, i) =>
        Object.assign(label.style, {
          position: 'absolute',
          left: `${keyed(p, a.loop.positions[i].x, m.loop.positions[i].x, b.loop.positions[i].x)}px`,
          top: `${keyed(p, a.loop.positions[i].y, m.loop.positions[i].y, b.loop.positions[i].y)}px`,
          whiteSpace: 'nowrap',
        }),
      );
    }
    const mark = $('.elm-mark', el);
    if (mark) {
      Object.assign(mark.style, {
        position: 'absolute',
        left: '0',
        top: '0',
        right: 'auto',
        margin: '0',
        float: 'none',
        width: `${k('width', a.mark, m.mark, b.mark)}px`,
        height: `${k('height', a.mark, m.mark, b.mark)}px`,
        transformOrigin: '0 0',
        transform: transform(p, a.mark.matrix, m.mark.matrix, b.mark.matrix),
        opacity: k('opacity', a.mark, m.mark, b.mark),
        color: semanticColor(p, a.mark.color, b.mark.color),
        filter: 'none',
        zIndex: '0',
      });
    }
  }
  function renderLayers(p) {
    const route = selected === 'article' ? -1 : 1;
    const leave = ease(part(p, 0.04, 0.24));
    for (const kind of ['article', 'personal']) {
      destinations[kind].style.opacity = 1 - leave;
      destinations[kind].style.translate =
        `${(kind === 'article' ? -1 : 1) * leave * 115}% ${leave * 35}%`;
    }
    $('.owner').style.transform =
      `translateX(${-leave * 75}%) rotate(-8deg) scale(${1 + leave * 0.4})`;
    $('.owner').style.opacity = 1 - leave;
    $('.street-address').style.opacity = 1 - leave;
    $('.street-foot').style.opacity = 1 - leave;
    $('.shot-nav').style.opacity = 1 - leave;
    $('.shot-nav').style.translate = `${route * leave * 65}% ${leave * 50}%`;
    environment.style.transformOrigin = selected === 'article' ? '20% 70%' : '83% 46%';
    environment.style.transform = `translate(${keyed(p, 0, route * -22, route * 7)}%,${keyed(p, 0, 13, -10)}%) rotate(${keyed(p, 0, -13, -3)}deg) scale(${keyed(p, 1, 1.65, 2.7)})`;
    field.style.backgroundColor = p >= 0.26 && p < 0.85 ? '#f5fb26' : 'transparent';
    $('.shutter-a').style.transform = `translateX(${keyed(p, 0, 79, 205)}%) rotate(-12deg)`;
    $('.shutter-b').style.transform = `translateX(${keyed(p, 0, -79, -205)}%) rotate(-12deg)`;
    $('.shutter-a').style.opacity = '1';
    $('.shutter-b').style.opacity = '1';
    $('.impact-word').style.opacity =
      0.1 * ease(part(p, 0.26, 0.31)) * (1 - ease(part(p, 0.57, 0.65)));
    $('.impact-word').style.transform =
      `translate(${keyed(p, -60, -8, 40)}%,${route * 18}%) rotate(-13deg)`;
    $('.sweep-lines').style.opacity =
      0.24 * ease(part(p, 0.26, 0.3)) * (1 - ease(part(p, 0.6, 0.66)));
    const bg = ease(part(p, 0.65, 0.84)),
      paperReveal = ease(part(p, 0.55, 0.82)),
      support = ease(part(p, 0.85, 0.98)),
      byline = ease(part(p, 0.86, 0.98)),
      body = ease(part(p, 0.87, 0.99));
    atmosphere.style.opacity = bg;
    reader.style.opacity = '1';
    reader.style.transform = 'none';
    const top =
      (innerHeight - document.querySelector('.signal-bar').offsetHeight) * (1 - paperReveal);
    const shape = `polygon(0 ${top}px,100% ${top * 0.87}px,100% 100%,0 100%)`;
    $('.paper').style.clipPath = shape;
    edge.style.clipPath = shape;
    edge.style.opacity = paperReveal;
    $('.reading-toolbar').style.opacity = support;
    $('.reading-toolbar').style.translate = `0 ${12 * (1 - support)}px`;
    $('.reading-aside').style.opacity = support;
    $('.reading-aside').style.translate = `${-12 * (1 - support)}px 0`;
    $('.byline').style.opacity = byline;
    $('.prose').style.opacity = body;
    $('.article-footer').style.opacity = body;
    $('.reader-heading').style.borderColor = `rgba(17,19,43,${byline})`;
  }

  return (progress) => {
    applyIdentity(progress);
    renderLayers(progress);
  };
}

// The router owns the document. Only the short-lived visual layer is
// duplicated. It is inert, has no link targets and never receives focus.
function imprint(route) {
  const live = $(route === '/' ? '.signal-home' : '.signal-page');
  const node = live.cloneNode(true);
  const rail = $('.reading-aside', live);
  const railTop = rail?.getBoundingClientRect().top;
  const contents = $('.contents', live);
  const railScroll = contents?.scrollTop;
  for (const el of $$('[id],[data-block],[data-focus],a,[name]', node)) {
    for (const attr of ['id', 'data-block', 'data-focus', 'href', 'name']) el.removeAttribute(attr);
  }
  node.classList.add('signal-imprint');
  node.style.top = -scrollY + 'px';
  // A copy inside a clipped layer has a different sticky containing block.
  // Carry over the actual visible rail, including a separately scrolled index.
  function alignRail() {
    const copy = $('.reading-aside', node);
    if (!copy) return;
    copy.style.top = railTop - copy.getBoundingClientRect().top + 'px';
    if (railScroll) $('.contents', node).scrollTop = railScroll;
  }
  return { node, y: scrollY, alignRail, railScroll };
}

function layer(className, parent, text = '') {
  const element = document.createElement('div');
  element.className = className;
  element.textContent = text;
  parent.append(element);
  return element;
}

// Additional routes use the same two shutters. The source disappears
// only after the cyan plane is opaque, including on deep history returns.
function channelFrames(stage, a, b, label) {
  const shutter = layer('signal-slice', stage);
  const banner = layer('signal-impact', shutter, label);
  return (p) => {
    a.node.style.visibility = p < 0.46 ? 'visible' : 'hidden';
    b.node.style.visibility = p < 0.46 ? 'hidden' : 'visible';
    const x = keyed(p, -105, 0, 105);
    shutter.style.transform = 'translateX(' + x + '%) skewX(-13deg)';
    banner.style.transform = 'skewX(13deg) rotate(-9deg)';
  };
}

function composition(from, to, a, b, opener) {
  const stage = layer('signal-turn', document.body);
  stage.inert = true;
  stage.setAttribute('aria-hidden', 'true');
  stage.style.setProperty('--bar', $('.signal-bar').offsetHeight + 'px');
  stage.append(a.node, b.node);
  a.alignRail();
  b.alignRail();
  const hero =
    from === '/' &&
    (to === featured || to === personal) &&
    !opener.startsWith('channel-') &&
    (opener.startsWith('shot-') || a.y < $('.home-stage', a.node).offsetHeight - 80);
  if (!hero) {
    const label =
      $('.w98-document-title,.exp-index-title,.guide-title,h1', b.node)?.textContent ||
      'Andy Cumine';
    return { stage, paint: channelFrames(stage, a, b, label), length: 1120 };
  }
  const work = to === featured;
  const field = layer('motion-field', stage);
  layer('shutter shutter-a', field);
  layer('shutter shutter-b', field);
  layer('sweep-lines', field);
  layer('impact-word', field, work ? 'CLOSE THE LOOP' : 'LEARN BY MAKING');
  layer('flight', stage);
  const deep = b.y > 0;
  // Cover a deep position before resetting the visual copy. The live
  // document stays at its true saved location throughout.
  const deepCopy = deep ? b.node.cloneNode(true) : null;
  if (deep) $('.reading-aside', b.node).style.top = '0';
  b.node.style.top = '0';
  const paint = featuredFrames(stage, work ? 'article' : 'personal');
  if (!deep) return { stage, paint, length: duration };
  stage.append(deepCopy);
  if (b.railScroll) $('.contents', deepCopy).scrollTop = b.railScroll;
  const veil = layer('continuity-return-veil', stage);
  return {
    stage,
    length: duration * holdEnd + 260,
    paint: (p) => {
      const time = p * (duration * holdEnd + 260);
      const tail = part(time, duration * holdEnd, duration * holdEnd + 260);
      const covered = time >= duration * holdEnd;
      paint(Math.min(holdEnd, time / duration));
      deepCopy.style.visibility = covered ? 'visible' : 'hidden';
      deepCopy.style.zIndex = '22';
      // Enter the dark cover before the impact hold, in either direction.
      veil.style.opacity = covered
        ? 1 - ease(tail)
        : ease(part(time, duration * holdEnd - 90, duration * holdEnd));
    },
  };
}

export function mountCut(enabled) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const parents = new Map();
  let pending, active, frame, undo;
  function stop() {
    cancelAnimationFrame(frame);
    active?.stage.remove();
    pending = active = undo = undefined;
  }
  function leave(from, to, focus, id) {
    if (!enabled() || from === to) return stop();
    cancelAnimationFrame(frame);
    pending = { from, to, focus, id, source: imprint(from) };
  }
  function arrive(from, to, id, historyVisit, focus) {
    if (!pending || !enabled() || pending.from !== from || pending.to !== to) return stop();
    const prev = pending;
    pending = undefined;
    if (!historyVisit) parents.set(id, prev.id);
    undo =
      parents.get(id) === prev.id
        ? () => history.back()
        : parents.get(prev.id) === id
          ? () => history.forward()
          : undefined;
    if (
      !active ||
      !((from === active.a && to === active.b) || (from === active.b && to === active.a))
    ) {
      active?.stage.remove();
      const back = to === '/' || (from !== '/' && parents.get(prev.id) === id);
      const a = back ? to : from,
        b = back ? from : to,
        target = imprint(to);
      const motion = composition(
        a,
        b,
        back ? target : prev.source,
        back ? prev.source : target,
        back ? focus : prev.focus,
      );
      active = { ...motion, a, b, progress: back ? 1 : 0 };
    }
    const turn = active,
      source = turn.progress,
      goal = to === turn.b ? 1 : 0;
    turn.stage.dataset.direction = goal ? 'opening' : 'returning';
    const start = performance.now(),
      ms = Math.max(120, turn.length * Math.abs(goal - source));
    const tick = (now) => {
      const part = clamp((now - start) / ms);
      turn.progress = lerp(source, goal, part);
      turn.stage.dataset.progress = turn.progress.toFixed(5);
      turn.paint(turn.progress);
      if (part === 1) stop();
      else frame = requestAnimationFrame(tick);
    };
    tick(start);
  }
  function key(event) {
    if (!active || $('dialog[open]')) return;
    if (event.key === 'Escape' && undo) {
      event.preventDefault();
      undo();
    } else if (!['Alt', 'Meta', 'Control', 'Shift'].includes(event.key)) stop();
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', stop, options);
  window.addEventListener('keydown', key, options);
  for (const name of ['resize', 'wheel', 'touchmove', 'pagehide', 'pointerdown'])
    window.addEventListener(name, stop, options);
  return {
    leave,
    arrive,
    stop,
    dispose() {
      controller.abort();
      stop();
    },
  };
}
