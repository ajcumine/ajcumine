// Adapted from the selected Solarized editor visit 04.
import { reduced as lowMotion } from '../pair/visit';

import { attachEditor } from './editor';

const storeKey = 'solarized.editor-visit-04.machine';
const printKey = 'solarized.editor-visit-04.print.';
let memory;
const previews = new Map();
export function readStore() {
  if (memory) return memory;
  try {
    return JSON.parse(localStorage.getItem(storeKey));
  } catch {
    return null;
  }
}
export function readPrint(id) {
  if (previews.has(id)) return previews.get(id);
  try {
    const src = localStorage.getItem(printKey + id);
    if (/^data:image\/(?:png|webp|jpeg);base64,/.test(src)) return src;
  } catch {
    /* An unavailable thumbnail falls back to the original drawing. */
  }
}

export function mountPlot(root) {
  const controller = new AbortController();
  const { signal } = controller;
  attachEditor(root, signal);
  const on = (target, event, listener, capture = false) =>
    target.addEventListener(event, listener, { signal, capture });
  const sketch = root.querySelector('#plot');
  const ctx = sketch.getContext('2d');
  const source = root.querySelector('#source');
  const status = root.querySelector('#status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const presets = {
    bug: [
      '// A route back to the reporter.\n// Try turning 137 degrees.\n\nrepeat 72 [\n  loop 96\n  right 5\n]',
      '// Every loop advances 17 units.\n\nrepeat 45 [\n  loop 96\n  forward 17\n  right 137\n]',
    ],
    elm: [
      '// Draw a ring of pixel specimens.\n// Change 25 to resize each sprite.\n\nrepeat 8 [\n  sprite 25\n  forward 74 right 45\n]',
      '// Twelve specimens share the arc.\n\nrepeat 12 [\n  sprite 25\n  forward 112 right 30\n]',
    ],
  };
  const names = { bug: 'Closed routes', elm: 'A field of sprites' };
  const runButton = root.querySelector('#run');
  const pauseButton = root.querySelector('#pause');
  const reverseButton = root.querySelector('#reverse');
  const penState = root.querySelector('#pen-state');
  let file, drafts, plotted, positions, carets;
  let paths = [],
    bounds,
    progress = 1,
    frame = 0,
    direction = 0;
  let storageAvailable = true;
  const palette = [
    '#eab84f',
    '#d89542',
    '#e07f64',
    '#cd6593',
    '#9d85c0',
    '#78a5b4',
    '#6cb9ae',
    '#d5c687',
  ];
  const sprite = [
    '00100100',
    '01111110',
    '11111111',
    '11011011',
    '11111111',
    '01111110',
    '00100100',
    '01000010',
  ];
  function compile(text) {
    if (text.length > 50000) throw Error('Try a drawing under 50,000 characters.');
    const tokens =
      text
        .replace(/\/\/[^\n]*/g, '')
        .toLowerCase()
        .match(/\[|\]|[^\s[\]]+/g) || [];
    let at = 0;
    function parse(nested, depth = 0) {
      if (depth > 32) throw Error('Try fewer nested repeats.');
      const commands = [];
      while (at < tokens.length) {
        const cmd = tokens[at++];
        if (cmd === ']' && nested) return commands;
        if (!['repeat', 'right', 'forward', 'loop', 'sprite'].includes(cmd))
          throw Error('Unknown instruction “' + cmd + '”.');
        const n = Number(tokens[at++]);
        if (!Number.isFinite(n) || Math.abs(n) > 500)
          throw Error('Give ' + cmd + ' a number between −500 and 500.');
        if (cmd === 'repeat') {
          if (!Number.isInteger(n) || n < 1 || n > 100 || tokens[at++] !== '[')
            throw Error('Use repeat 1–100 followed by [ instructions ].');
          commands.push({ cmd, n, body: parse(true, depth + 1) });
        } else commands.push({ cmd, n });
      }
      if (nested) throw Error('Close the repeat with ].');
      return commands;
    }
    const program = parse(false),
      strokes = [];
    let x = 0,
      y = 0,
      heading = -Math.PI / 2,
      steps = 0,
      minX = 0,
      maxX = 0,
      minY = 0,
      maxY = 0;
    function stroke(local, shade) {
      const pts = local.map(([u, v]) => {
        const px = x + u * Math.cos(heading) - v * Math.sin(heading),
          py = y + u * Math.sin(heading) + v * Math.cos(heading);
        minX = Math.min(minX, px);
        maxX = Math.max(maxX, px);
        minY = Math.min(minY, py);
        maxY = Math.max(maxY, py);
        return [px, py];
      });
      const path = new Path2D();
      path.moveTo(...pts[0]);
      for (const pt of pts.slice(1)) path.lineTo(...pt);
      strokes.push({ pts, path, shade });
      return pts.at(-1);
    }
    function run(commands) {
      for (const { cmd, n, body } of commands) {
        if (++steps > 2400 || strokes.length > 3800)
          throw Error('This drawing is too dense. Try a smaller repeat.');
        if (cmd === 'repeat') {
          for (let i = 0; i < n; i++) run(body);
        }
        if (cmd === 'right') heading += (n * Math.PI) / 180;
        if (cmd === 'forward')
          [x, y] = stroke(
            [
              [0, 0],
              [n, 0],
            ],
            5,
          );
        if (cmd === 'loop') {
          const line = [];
          for (let i = 0; i <= 100; i++) {
            const t = (i * Math.PI) / 50;
            line.push([
              n * (1 - Math.cos(t)) * (0.87 + 0.22 * Math.sin(t)),
              n * (0.43 * Math.sin(t) + 0.19 * Math.sin(2 * t)),
            ]);
          }
          stroke(line, Math.floor(strokes.length / 7) % palette.length);
        }
        if (cmd === 'sprite') {
          sprite.forEach((row, j) => {
            for (let i = 0; i < row.length; i++) {
              if (row[i] === '1') {
                const a = ((i - 3.5) * n) / 6,
                  b = ((j - 3.5) * n) / 6,
                  z = n / 8;
                stroke(
                  [
                    [a, b],
                    [a + z, b],
                    [a + z, b + z],
                    [a, b + z],
                    [a, b],
                  ],
                  (i + j) % palette.length,
                );
              }
            }
          });
        }
      }
    }
    run(program);
    if (!strokes.length) throw Error('Add a loop, sprite or forward instruction to draw.');
    return { strokes, box: [minX, minY, maxX, maxY] };
  }
  function paint() {
    if (!bounds || !sketch.clientWidth || !sketch.clientHeight) return;
    const w = sketch.clientWidth,
      h = sketch.clientHeight,
      dpr = Math.min(devicePixelRatio, 2);
    if (sketch.width !== Math.round(w * dpr) || sketch.height !== Math.round(h * dpr)) {
      sketch.width = Math.round(w * dpr);
      sketch.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#042f39';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#32525a';
    for (let x = 15; x < w; x += 22) for (let y = 12; y < h; y += 22) ctx.fillRect(x, y, 1, 1);
    const [l, t, r, b] = bounds,
      k = Math.min((w - 34) / Math.max(1, r - l), (h - 34) / Math.max(1, b - t), 6);
    ctx.translate(w / 2 - ((r + l) * k) / 2, h / 2 - ((b + t) * k) / 2);
    ctx.scale(k, k);
    const end = progress * paths.length;
    let tip = paths[0].pts[0];
    ctx.lineWidth = (w < 520 ? 1 : 1.25) / k;
    for (let i = 0; i < Math.ceil(end); i++) {
      const { pts, path, shade } = paths[i];
      ctx.strokeStyle = palette[shade];
      if (i + 1 <= end) {
        ctx.stroke(path);
        tip = pts.at(-1);
        continue;
      }
      const n = Math.floor((end - i) * (pts.length - 1));
      ctx.beginPath();
      ctx.moveTo(...pts[0]);
      for (const p of pts.slice(1, n + 1)) ctx.lineTo(...p);
      const a = pts[n],
        b = pts[Math.min(n + 1, pts.length - 1)];
      const fraction = (end - i) * (pts.length - 1) - n;
      tip = [a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction];
      ctx.lineTo(...tip);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(...tip, 3.6 / k, 0, Math.PI * 2);
    ctx.fillStyle = '#fdf6e3';
    ctx.fill();
  }
  function restore() {
    let saved = readStore();
    if (!saved) {
      // Read earlier drawings only on the first visit, leaving the earlier revisions intact.
      try {
        saved =
          JSON.parse(localStorage.getItem('solarized.pen-visit-03.machine')) ||
          JSON.parse(sessionStorage.getItem('solarized-pen-down'));
        for (const id of Object.keys(presets)) {
          const print = localStorage.getItem('solarized.pen-visit-03.print.' + id);
          if (print) localStorage.setItem(printKey + id, print);
        }
      } catch {
        /* Start from the two presets if there is no readable earlier workspace. */
      }
    }
    file = saved?.file === 'elm' ? 'elm' : 'bug';
    autorun.checked = saved?.auto === true;
    drafts = {};
    plotted = {};
    positions = {};
    carets = {};
    for (const [id, variations] of Object.entries(presets)) {
      const draft = saved?.drafts?.[id],
        plot = saved?.plotted?.[id];
      drafts[id] = typeof draft === 'string' ? draft : variations[0];
      plotted[id] = typeof plot === 'string' ? plot : variations[0];
      carets[id] = saved?.carets?.[id] || {};
      const previous = saved?.positions?.[id];
      positions[id] = {
        progress: Number.isFinite(previous?.progress)
          ? Math.max(0, Math.min(1, previous.progress))
          : 1,
        heading: previous?.heading === -1 ? -1 : 1,
      };
    }
  }

  function saveState() {
    drafts[file] = source.value;
    positions[file].progress = progress;
    carets[file] = {
      start: source.selectionStart,
      end: source.selectionEnd,
      direction: source.selectionDirection,
      top: source.scrollTop,
      left: source.scrollLeft,
    };
    const state = { file, drafts, plotted, positions, carets, auto: autorun.checked };
    memory = state;
    try {
      localStorage.setItem(storeKey, JSON.stringify(state));
      memory = undefined;
      storageAvailable = true;
      root.querySelector('#save-note').textContent = '';
    } catch {
      storageAvailable = false;
      root.querySelector('#save-note').textContent =
        'Storage unavailable. Reloading will lose changes.';
    }
  }

  function savePrint() {
    if (!sketch.width || !sketch.height) return;
    const plate = document.createElement('canvas');
    plate.width = Math.min(480, sketch.width);
    plate.height = Math.max(1, Math.round((plate.width * sketch.height) / sketch.width));
    plate.getContext('2d').drawImage(sketch, 0, 0, plate.width, plate.height);
    const url = plate.toDataURL('image/webp', 0.9);
    previews.set(file, url);
    if (storageAvailable)
      try {
        localStorage.setItem(printKey + file, url);
      } catch {
        /* The in-memory print remains available. */
      }
  }

  function updateControls() {
    root.querySelector('#stroke-count').textContent = paths.length + ' strokes';
    const partial = progress > 0 && progress < 1;
    const paused = !direction && partial;
    const unchanged = source.value === plotted[file];
    penState.textContent =
      direction > 0
        ? 'Drawing…'
        : direction < 0
          ? 'Rewinding…'
          : paused
            ? 'Paused · ' + Math.round(progress * 100) + '%'
            : progress >= 1
              ? 'Drawing complete'
              : 'Pen up';
    runButton.textContent = (paused || direction < 0) && unchanged ? '▶ Forward' : '▶ Run';
    pauseButton.textContent = paused ? 'Resume' : 'Pause';
    pauseButton.disabled = !direction && !partial;
    reverseButton.disabled = progress === 0 && direction !== 1;
    window.dispatchEvent(
      new CustomEvent('workbench:plot', { detail: { label: penState.textContent, progress } }),
    );
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    direction = 0;
  }

  function checkpoint(cancelPending = true) {
    if (cancelPending !== false) clearTimeout(autoTimer);
    if (!bounds) return;
    stop();
    updateControls();
    saveState();
    savePrint();
  }

  function move(to) {
    stop();
    const from = progress;
    const duration = lowMotion() ? 0 : Math.abs(to - from) * 2300;
    let started = performance.now();
    direction = to === 1 ? 1 : -1;
    positions[file].heading = direction;
    updateControls();
    function draw(now) {
      const time = duration ? Math.min(1, Math.max(0, (now - started) / duration)) : 1;
      progress = time === 1 ? to : from + (to - from) * time;
      paint();
      if (time < 1) {
        frame = requestAnimationFrame(draw);
      } else {
        // Finishing the preceding stroke must not swallow a newer editor change.
        checkpoint(false);
      }
    }
    draw(started);
  }

  function load(program) {
    const drawing = compile(program);
    paths = drawing.strokes;
    bounds = drawing.box;
  }

  function run() {
    clearTimeout(autoTimer);
    try {
      if (plotted[file] !== source.value || progress === 1) {
        load(source.value);
        plotted[file] = source.value;
        progress = 0;
      }
      status.value = '';
      source.removeAttribute('aria-invalid');
      saveState();
      move(1);
    } catch (error) {
      checkpoint();
      source.setAttribute('aria-invalid', 'true');
      status.value = error.message;
    }
  }

  function select(id) {
    file = id;
    source.value = drafts[id];
    try {
      load(plotted[id]);
    } catch {
      plotted[id] = presets[id][0];
      positions[id] = { progress: 1, heading: 1 };
      load(plotted[id]);
    }
    progress = positions[id].progress;
    const filename = id === 'elm' ? 'index.pen' : 'return.pen';

    root.dataset.file = id;
    root.querySelector('#plate-label').textContent = names[id];
    root.querySelector('#crumb').textContent = filename;
    window.dispatchEvent(new CustomEvent('workbench:active', { detail: id }));
    const caret = carets[id];
    source.setSelectionRange(
      caret.start || 0,
      caret.end || 0,
      ['forward', 'backward'].includes(caret.direction) ? caret.direction : 'none',
    );
    source.scrollTop = caret.top || 0;
    source.scrollLeft = caret.left || 0;
    window.dispatchEvent(new Event('pen:source'));
    root.querySelectorAll('.file').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.file === id));
    });
    source.removeAttribute('aria-invalid');
    status.value = '';
    paint();
    updateControls();
    saveState();
  }

  let autoTimer;
  const autorun = root.querySelector('#autorun');
  function scheduleRun() {
    clearTimeout(autoTimer);
    if (autorun.checked) autoTimer = setTimeout(run, 440);
  }
  on(autorun, 'change', () => {
    scheduleRun();
    saveState();
  });
  on(source, 'input', () => {
    scheduleRun();
    source.removeAttribute('aria-invalid');
    status.value = '';
    saveState();
    updateControls();
  });
  on(source, 'keydown', (event) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      run();
    }
  });
  function openDrawing(id) {
    if (!Object.hasOwn(presets, id) || file === id) return;
    checkpoint();
    select(id);
    // An explicit reader link opens that file once. Subsequent refreshes belong
    // to the tab the visitor actually has open now.
    const url = new URL(location.href);
    if (url.searchParams.has('file')) {
      url.searchParams.set('file', id);
      history.replaceState({ ...history.state, as: url.pathname + url.search + url.hash }, '', url);
    }
  }
  on(window, 'workbench:file', (event) => openDrawing(event.detail));
  root.querySelectorAll('.file').forEach((button) => {
    on(button, 'click', () => openDrawing(button.dataset.file));
  });
  on(runButton, 'click', run);
  on(pauseButton, 'click', () => {
    if (direction) checkpoint();
    else move(positions[file].heading === 1 ? 1 : 0);
  });
  on(reverseButton, 'click', () => move(0));
  on(root.querySelector('#variation'), 'click', () => {
    const [first, other] = presets[file];
    source.value = source.value === other ? first : other;
    source.setSelectionRange(0, 0);
    source.scrollTop = 0;
    source.scrollLeft = 0;
    window.dispatchEvent(new Event('pen:source'));
    run();
  });
  on(
    document,
    'click',
    (event) => {
      if (
        event.target instanceof Element &&
        event.target.closest('.solar-only a, [data-worlds],[data-quick],.mobile-files,.solar-bar a')
      )
        checkpoint();
    },
    true,
  );
  on(document, 'visibilitychange', () => {
    if (document.hidden) checkpoint();
  });
  on(window, 'pagehide', checkpoint);
  on(window, 'pen:checkpoint', checkpoint);
  on(window, 'pageshow', (event) => {
    if (event.persisted) {
      restore();
      select(file);
    }
  });
  on(reduced, 'change', () => {
    if (reduced.matches && direction) move(direction === 1 ? 1 : 0);
  });

  restore();
  const requestedFile = new URL(location.href).searchParams.get('file');
  select(Object.hasOwn(presets, requestedFile) ? requestedFile : file);
  const resize = new ResizeObserver(paint);
  resize.observe(sketch);
  return () => {
    checkpoint();
    controller.abort();
    resize.disconnect();
  };
}
