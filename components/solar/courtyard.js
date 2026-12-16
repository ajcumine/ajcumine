// Adapted from the selected Solarized editor visit 04.
import { reduced as lowMotion } from '../pair/visit';
export function courtyard(root, signal) {
  const on = (target, event, listener, capture = false) =>
    target.addEventListener(event, listener, { signal, capture });

  const width = 216;
  const height = 98;
  const colors = {
    sky: '#002b36',
    distant: '#073b46',
    ridge: '#0b404a',
    shadow: '#163b48',
    mortar: '#254754',
    slate: '#45647a',
    blue: '#6e90a0',
    pearl: '#c4c3a4',
    rust: '#af633c',
    amber: '#d29749',
    lamp: '#ffdb8e',
  };

  function buildCourtyard() {
    const background = document.createElement('canvas');
    background.width = width;
    background.height = height;
    const ctx = background.getContext('2d');
    function rect(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    }
    let seed = 2026;
    function random() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    rect(0, 0, width, height, colors.sky);
    // A distant ridge keeps the upper half of the pane quiet.
    for (let x = 0; x < width; x++) {
      const ridge = Math.floor(65 + 4 * Math.sin(x * 0.053) + 2 * Math.cos(x * 0.21));
      rect(x, ridge, 1, height - ridge, colors.distant);
    }
    for (const [x, y] of [
      [10, 25],
      [73, 21],
      [102, 34],
      [131, 18],
      [165, 35],
      [199, 13],
    ])
      rect(x, y, 1, 1, '#43616a');

    function masonry(x, y, w, h, shade) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      rect(x, y, w, h, colors.mortar);
      const stones = shade
        ? ['#314f62', '#38596a', '#3e5d70', '#344f65']
        : ['#54758a', '#5d798d', '#516d81', '#6c8896'];
      for (let row = 0; row < h / 5; row++) {
        let left = x - (row % 2) * 5;
        while (left < x + w) {
          const size = 7 + Math.floor(random() * 6);
          const top = y + row * 5;
          rect(left, top, size - 1, 4, stones[Math.floor(random() * stones.length)]);
          if (random() < 0.62)
            rect(left + 1, top, Math.max(2, size - 4), 1, shade ? '#4a6375' : '#78919b');
          if (random() < 0.32) rect(left + size - 4, top + 3, 2, 1, shade ? '#284650' : '#435e70');
          left += size;
        }
      }
      ctx.restore();
    }

    // Gatehouse. Both its masonry and roof keep a consistent light from the left.
    masonry(15, 46, 28, 35, false);
    masonry(38, 46, 13, 35, true);
    for (let row = 0; row < 30; row++) {
      const y = 17 + row;
      const radius = Math.floor((row + 2) * 0.77);
      const x = 33 - radius;
      rect(x, y, radius, 1, row % 4 === 3 ? '#314e60' : '#618396');
      rect(33, y, radius + 1, 1, row % 4 === 3 ? '#173c4c' : '#3c6074');
      if (row % 4 === 0) rect(x, y, Math.max(1, (radius / 2) | 0), 1, '#9db9b7');
      if (row % 4 === 2) {
        for (let tile = x + 3 + (row % 3); tile < 33 + radius - 2; tile += 7)
          rect(tile, y, 1, 1, '#355265');
      }
    }
    rect(8, 46, 50, 2, '#243e50');
    rect(11, 48, 44, 2, '#587382');
    rect(32, 11, 1, 8, '#b6a481');
    rect(33, 11, 10, 2, colors.rust);
    rect(33, 13, 7, 2, '#c58150');
    rect(25, 56, 5, 9, colors.shadow);
    rect(26, 55, 3, 1, colors.shadow);
    rect(26, 57, 3, 7, '#cf9459');
    rect(27, 57, 1, 7, colors.lamp);
    rect(25, 60, 5, 1, '#594e48');
    rect(24, 65, 7, 1, '#94a6a5');
    rect(44, 56, 3, 8, colors.shadow);
    rect(45, 57, 1, 5, colors.amber);

    // Build actual arch openings so the water and cliff show through.
    const water = ctx.getImageData(0, 0, width, height);
    const deckY = 73;
    masonry(0, deckY, width, height - deckY, true);
    for (const middle of [4, 67, 130, 193]) {
      const radius = 23;
      for (let dx = -radius - 4; dx <= radius + 4; dx++) {
        const x = middle + dx;
        if (x < 0 || x >= width) continue;
        const outer =
          height + 3 - Math.round(Math.sqrt(Math.max(0, (radius + 4) ** 2 - dx ** 2)) * 0.88);
        const inner = height + 3 - Math.round(Math.sqrt(Math.max(0, radius ** 2 - dx ** 2)) * 0.88);
        const stone = ['#76909b', '#638294', '#728794', '#466576'][Math.floor((dx + 27) / 5) % 4];
        rect(x, outer, 1, inner - outer, stone);
        if (Math.abs(dx) <= radius && inner < height)
          ctx.putImageData(water, 0, 0, x, inner, 1, height - inner);
      }
    }
    rect(0, deckY, width, 1, '#9faca4');
    rect(0, deckY + 1, width, 2, '#53727d');
    rect(0, deckY + 3, width, 1, '#203e4b');
    for (let x = 1; x < width; x += 12) rect(x, deckY, 1, 2, '#385965');
    for (const x of [12, 185]) {
      rect(x, 64, 1, 9, '#5d5549');
      rect(x - 1, 65, 3, 2, '#bc8753');
      rect(x - 1, 67, 3, 5, '#46606c');
      rect(x - 2, 72, 5, 1, '#83949a');
      rect(x - 3, 63, 7, 1, '#ba9364');
      rect(x - 2, 64, 5, 1, '#8d6854');
    }
    return background;
  }

  const fur = {
    o: '#422f32',
    r: '#aa5c39',
    t: '#dd9559',
    c: '#f5d8a6',
    e: '#293b40',
  };
  const cat = [
    '.........o..o.',
    '.........roor.',
    'o.......rtttr.',
    'or...orrtttecc',
    '.rroorttrrtccc',
    '..rtrttrttcc..',
    '...orrtttccc..',
    '....orrrrco...',
    '....oc..occ...',
  ];
  function paintCat(ctx, x, direction, step, hop, called) {
    ctx.save();
    ctx.translate(Math.round(x), 73 - Math.round(hop));
    ctx.scale(direction, 1);
    cat.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const color = fur[row[i]];
        if (!color) continue;
        ctx.fillStyle = color;
        const paw = j === cat.length - 1 && step ? (i < 7 ? 1 : -1) : 0;
        ctx.fillRect(i - 7 + paw, j - cat.length, 1, 1);
      }
    });
    if (called) {
      ctx.fillStyle = '#dc8467';
      ctx.fillRect(4, -15, 2, 1);
      ctx.fillRect(7, -15, 2, 1);
      ctx.fillRect(4, -14, 5, 1);
      ctx.fillRect(5, -13, 3, 1);
      ctx.fillRect(6, -12, 1, 1);
    }
    ctx.restore();
  }

  function start() {
    const canvas = root.querySelector('canvas[data-courtyard]');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const background = buildCourtyard();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    canvas.width = width;
    canvas.height = height;
    canvas.style.imageRendering = 'pixelated';
    if (!canvas.hasAttribute('aria-label'))
      canvas.setAttribute('aria-label', 'A ginger cat on a stone bridge beside a lamplit turret.');
    canvas.setAttribute('role', 'img');
    let x = 99,
      direction = 1,
      calling = 0,
      frame = 0,
      visible = false,
      timer;
    function draw() {
      ctx.drawImage(background, 0, 0);
      // At this resolution the fire needs just two changing pixels.
      for (const bx of [12, 185]) {
        ctx.fillStyle = '#ae563b';
        ctx.fillRect(bx - 2, 60, 5, 3);
        ctx.fillStyle = colors.amber;
        ctx.fillRect(bx - 1, 58 + (frame % 3), 2, 5 - (frame % 3));
        ctx.fillStyle = colors.lamp;
        ctx.fillRect(bx, 60 + (frame % 2), 1, 3 - (frame % 2));
      }
      const hop =
        calling && !lowMotion() ? Math.max(0, 5 * Math.sin((Math.PI * (12 - calling)) / 9)) : 0;
      paintCat(ctx, x, direction, (frame >> 1) % 2, hop, calling > 0);
    }
    function tick() {
      if (lowMotion() || !visible || document.hidden) return;
      frame++;
      if (calling) calling--;
      else if (frame % 56 < 38 && frame % 2 === 0) {
        x += direction;
        if (x < 65 || x > 157) direction = -direction;
      }
      draw();
      timer = setTimeout(tick, 170);
    }
    function resume() {
      clearTimeout(timer);
      draw();
      if (!signal.aborted && visible && !lowMotion() && !document.hidden)
        timer = setTimeout(tick, 170);
    }
    on(root.querySelector('[data-call-cat]'), 'click', () => {
      direction = -direction;
      calling = 12;
      draw();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      resume();
    });
    observer.observe(canvas);
    signal.addEventListener('abort', () => {
      observer.disconnect();
      clearTimeout(timer);
    });
    on(reduced, 'change', () => {
      calling = 0;
      resume();
    });
    on(document, 'visibilitychange', resume);
    const observerMotion = new MutationObserver(resume);
    observerMotion.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-motion'],
    });
    signal.addEventListener('abort', () => observerMotion.disconnect());
    draw();
  }
  start();
}
